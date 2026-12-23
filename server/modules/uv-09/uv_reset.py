"""Native: run Blender's UV Reset on the existing active map's selected face corners."""
import math

import bmesh
import bpy

MAX_SELECTED_FACES = 2_000
MAX_SELECTED_LOOPS = 12_000
MAX_ABS_COORD = 1_000_000.0
_FIELDS = {"uvMap", "ids"}
_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")
_TRI = ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0))
_QUAD = _TRI + ((0.0, 1.0),)


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _exact_name(name):
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _flag_attributes(mesh, name):
    _require(_exact_name(name) and not name.startswith(_FLAG_PREFIXES),
             "UV 图层名称使用了保留的标记前缀或过长")
    flags = []
    for prefix in _FLAG_PREFIXES:
        key = prefix + name
        a = mesh.attributes.get(key)
        # Specialized UV RNA getters can materialize absent flag attributes.
        _require(a is None or (a.name == key and a.domain == "CORNER"
                               and a.data_type == "BOOLEAN" and len(a.data) == len(mesh.loops)),
                 "原生 UV 固定或选择标记名称冲突、类型或域无效，未写入")
        flags.append(a)
    return tuple(flags)


def _block(obj, limit, info):
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "重置 UV 仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个可见的面才能重置 UV"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过重置 UV 的编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        flag = mesh.attributes.get(name)
        if flag is not None and (flag.domain != domain or flag.data_type != "BOOLEAN"
                                 or any(item.value for item in flag.data)):
            return "网格含隐藏元素；请先显示全部再重置 UV"
    try:
        for name in info["maps"]:
            _flag_attributes(mesh, name)
    except ValueError as error:
        return str(error)
    return None


def uv_reset_block(obj, limit, *, uv_metadata):
    """General eligibility, independent of UV coordinates and face selection."""
    return _block(obj, limit, uv_metadata(obj, limit * 4))


def _bounded(value):
    return math.isfinite(value) and abs(value) <= MAX_ABS_COORD


def _layer(mesh, name):
    layer = mesh.uv_layers.active
    _require(layer is not None and layer.name == name and len(layer.uv) == len(mesh.loops),
             "活动 UV 图层或角点数据已失效")
    return layer


def _attribute(mesh, name):
    a = mesh.attributes.get(name)
    _require(a is not None and a.name == name and a.domain == "CORNER"
             and a.data_type == "FLOAT2" and len(a.data) == len(mesh.loops),
             "活动 UV 图层角点属性不可写")
    return a


def _coordinates(mesh, name):
    coords = tuple(tuple(item.vector) for item in _layer(mesh, name).uv)
    _require(all(_bounded(x) for uv in coords for x in uv), "活动 UV 图层含非有限或超出范围坐标，未重置")
    return coords


def _original_topology(mesh):
    vertices = tuple(tuple(v.co) for v in mesh.vertices)
    _require(all(_bounded(x) for co in vertices for x in co), "原始网格含非有限值或坐标超出范围，未重置")
    return (vertices,
            tuple((tuple(e.vertices), bool(e.use_seam)) for e in mesh.edges),
            tuple((tuple(f.vertices), f.loop_start, f.loop_total, f.material_index, bool(f.use_smooth))
                  for f in mesh.polygons),
            tuple((loop.vertex_index, loop.edge_index) for loop in mesh.loops),
            mesh.uv_layers.active_index,
            tuple((u.name, bool(u.active), bool(u.active_render), bool(u.active_clone)) for u in mesh.uv_layers))


def _selected(mesh, raw, positions):
    _require(type(raw) is list and 1 <= len(raw) <= MAX_SELECTED_FACES
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
             and len(set(raw)) == len(raw), "重置 UV 要求 1 至 2000 个不同的有效原始面")
    faces = frozenset(raw)
    selected = set()
    groups = []
    for i in sorted(faces):
        face = mesh.polygons[i]
        verts = tuple(face.vertices)
        corners = tuple(face.loop_indices)
        _require(face.index == i and not face.hide and len(corners) == len(verts)
                 and len(set(corners)) == len(corners)
                 and all(0 <= j < len(mesh.loops) and j not in selected for j in corners),
                 "UV 重置选区包含隐藏面或无效原始角点")
        # Reset uses corner order, not the polygon's metric shape. A
        # collinear or coincident-position face with a valid ring is eligible.
        _require(len(set(verts)) == len(verts) >= 3
                 and all(0 <= j < len(positions) for j in verts),
                 "选区包含无效面环，未重置 UV")
        edge_indices = tuple(mesh.loops[c].edge_index for c in corners)
        _require(all(mesh.loops[c].vertex_index == v for c, v in zip(corners, verts))
                 and all(0 <= e < len(mesh.edges)
                         and set(mesh.edges[e].vertices) == {a, b}
                         for e, a, b in zip(edge_indices, verts, verts[1:] + verts[:1])),
                 "原始面和 UV 角点映射无效")
        selected.update(corners)
        _require(len(selected) <= MAX_SELECTED_LOOPS, "重置 UV 最多支持 12000 个选中角点")
        groups.append(corners)
    return faces, selected, groups


def _pins(mesh, name):
    a, _, _ = _flag_attributes(mesh, name)
    return bytes(item.value for item in a.data) if a is not None else bytes(len(mesh.loops))


def _schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def _focus(mesh):
    active = mesh.attributes.active
    colors = mesh.color_attributes
    color = colors.active_color
    return (active.name if active is not None else None, mesh.attributes.active_index,
            color.name if color is not None else None, colors.active_color_index,
            colors.render_color_index, colors.default_color_name)


def _native_reset(context, scene, probe, faces):
    view = scene.view_layers[0]
    mesh = probe.data
    with context.temp_override(scene=scene, view_layer=view, active_object=probe, object=probe):
        try:
            _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                     "Blender 无法进入临时 UV 网格编辑模式")
            bm = bmesh.from_edit_mesh(mesh)
            bm.faces.ensure_lookup_table()
            _require(bm.select_mode == {"FACE"} and len(bm.faces) == len(mesh.polygons),
                     "Blender 临时网格未进入预期的面选择模式")
            for seq in (bm.faces, bm.edges, bm.verts):
                for elem in seq:
                    elem.select = False
            for i in faces:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            _require({i for i, face in enumerate(bm.faces) if face.select} == faces
                     and all(not bm.faces[i].hide for i in faces), "Blender 临时面选区不一致")
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe):
                _require(bpy.ops.uv.reset.poll(), "当前 Blender 无法执行原生 UV 重置")
                _require(bpy.ops.uv.reset() == {"FINISHED"}, "Blender 未完成原生 UV 重置")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "Blender 无法退出临时 UV 网格编辑模式")


def _on_copy(mesh, name, faces, topology, pins, solve):
    context = bpy.context
    scene = probe = copy = None
    try:
        scene = bpy.data.scenes.new("Web UV Reset Scratch")
        copy = mesh.copy()
        probe = bpy.data.objects.new("Web UV Reset Scratch", copy)
        scene.collection.objects.link(probe)
        view = scene.view_layers[0]
        view.objects.active = probe
        probe.select_set(True, view_layer=view)
        scene.tool_settings.mesh_select_mode = (False, False, True)
        scene.tool_settings.use_uv_select_sync = True
        # Existing active map is required. Native Reset could otherwise
        # implicitly allocate a map; do not permit that path.
        uv = _layer(copy, name)
        writable = _attribute(copy, name)
        writable.data[0].vector = tuple(uv.uv[0].vector)
        _require(_pins(copy, name) == pins, "临时网格未保留原 UV 固定点，未重置")
        solve(context, scene, probe, faces)
        _require(probe.mode == "OBJECT" and _original_topology(copy) == topology
                 and _pins(copy, name) == pins, "临时 UV 重置改变了原始网格、图层或固定点，未写入")
        # Only coordinates from the existing active map participate in
        # copy-back. BMesh can discard empty flags on its temporary mesh.
        return _coordinates(copy, name)
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if copy is not None:
            bpy.data.meshes.remove(copy)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def _is_default(coordinates, corners):
    # Validate the native result without replacing/normalizing its values.
    # Reset is not an iterative solver: every selected face should be in its
    # standard template even if some of the faces were already reset.
    result = tuple(coordinates[i] for i in corners)
    count = len(result)
    if count <= 4:
        return result == (_TRI if count == 3 else _QUAD)
    if result[0] != (.5, 1.0):
        return False
    step = math.tau / count
    for i, (u, v) in enumerate(result[1:], 1):
        if not (0.0 <= u <= 1.0 and 0.0 <= v <= 1.0
                and abs(math.hypot(u - .5, v - .5) - .5) <= 1e-6):
            return False
        theta = math.atan2(u - .5, v - .5)
        # Blender accumulates the angle in float32; its rounding bound grows
        # with the corner index. This only accepts/checks native values.
        if abs(math.remainder(theta - step*i, math.tau)) > 2e-6 + 2.7e-7*i:
            return False
    return True


def _plan(before, after, selected, groups):
    _require(len(before) == len(after), "临时重置改变了原始 UV 角点数，未写入")
    _require(all(i in selected or a == b for i, (a, b) in enumerate(zip(before, after))),
             "临时重置改变了未选角点，未写入")
    _require(all(_is_default(after, corners) for corners in groups),
             "临时重置未为每个所选面生成 Blender 默认 UV，未写入")
    changes = tuple((i, before[i], after[i]) for i in sorted(selected) if before[i] != after[i])
    _require(changes, "所选面的 UV 坐标已经是默认布局，没有变化")
    return changes


def _write(mesh, name, before, after, changes, schema, focus, topology, pins):
    attribute = _attribute(mesh, name)
    _require(all(not attribute.data[i].is_property_readonly("vector") for i, _, _ in changes),
             "活动 UV 图层不可写")
    written = []
    try:
        for i, a, b in changes:
            attribute.data[i].vector = b
            written.append((i, a))
        mesh.update()
        _require(_coordinates(mesh, name) == after and _schema(mesh) == schema and _focus(mesh) == focus
                 and _original_topology(mesh) == topology and _pins(mesh, name) == pins,
                 "UV 重置未按预期写入或改变原网格属性，未保存")
    except Exception:
        for i, a in reversed(written):
            attribute.data[i].vector = a
        if written:
            mesh.update()
        _require(_coordinates(mesh, name) == before and _schema(mesh) == schema and _focus(mesh) == focus
                 and _original_topology(mesh) == topology and _pins(mesh, name) == pins,
                 "UV 重置回滚未能恢复原有数据，未保存")
        raise


def reset_uv_faces(obj, data, limit, *, uv_metadata, solve=None):
    """Reset only the selected corners on the existing exact active UV map."""
    _require(isinstance(data, dict) and set(data) == _FIELDS and _exact_name(data["uvMap"]),
             "UV 重置参数无效")
    info = uv_metadata(obj, limit * 4)
    block = _block(obj, limit, info)
    _require(block is None, block)
    name = data["uvMap"]
    _require(name == info["active"], "只能重置当前活动 UV 图层")
    mesh = obj.data
    topology = _original_topology(mesh)
    faces, selected, groups = _selected(mesh, data["ids"], topology[0])
    before = _coordinates(mesh, name)
    pins = _pins(mesh, name)
    _require(not any(pins[i] for i in selected), "所选面有已固定的 UV 角点，未重置或解除固定")
    schema, focus = _schema(mesh), _focus(mesh)
    after = _on_copy(mesh, name, faces, topology, pins, solve or _native_reset)
    changes = _plan(before, after, selected, groups)
    _require(obj.data == mesh and _schema(mesh) == schema and _focus(mesh) == focus
             and _original_topology(mesh) == topology and _coordinates(mesh, name) == before
             and _pins(mesh, name) == pins, "临时重置影响了原始网格，未保存")
    _write(mesh, name, before, after, changes, schema, focus, topology, pins)
    return {"uvMap": name, "selectedFaces": len(faces), "changedLoops": len(changes)}
