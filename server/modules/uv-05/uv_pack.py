"""Pack every face of the existing active UV map using Blender's native packer."""
import math

import bmesh
import bpy

MAX_FACES = 2_000
MAX_LOOPS = 12_000
MAX_ABS_INPUT = 1_000_000.0
MIN_MARGIN = 0.001
MAX_MARGIN = 0.05
TILE_EPSILON = 1e-6
NO_CHANGE_EPSILON = 1e-6
_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")
_FIELDS = {"uvMap", "margin"}
NATIVE_OPTIONS = {
    "udim_source": "ACTIVE_UDIM", "rotate": True, "rotate_method": "CARDINAL",
    "scale": True, "merge_overlap": False, "margin_method": "FRACTION",
    "pin": False, "pin_method": "LOCKED", "shape_method": "AABB",
}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _valid_name(name):
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _flag_attributes(mesh, name):
    _require(_valid_name(name) and not name.startswith(_FLAG_PREFIXES),
             "UV 图层名称与 Blender 内置 UV 标记命名空间冲突或过长")
    found = []
    for prefix in _FLAG_PREFIXES:
        key = prefix + name
        attr = mesh.attributes.get(key)
        _require(attr is None or (attr.name == key and attr.domain == "CORNER"
                                 and attr.data_type == "BOOLEAN" and len(attr.data) == len(mesh.loops)),
                 "原生 UV 标记属性名称冲突、类型或域无效，未打包")
        found.append(attr)
    return tuple(found)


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
        return "打包 UV 仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个可见的面才能打包 UV"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过 UV 打包的编辑上限"
    if len(mesh.polygons) > MAX_FACES or len(mesh.loops) > MAX_LOOPS:
        return "原生 UV 打包限整图 2000 面且不超过 12000 个角点"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        flag = mesh.attributes.get(name)
        if flag is not None and (flag.domain != domain or flag.data_type != "BOOLEAN"
                                 or any(item.value for item in flag.data)):
            return "网格含隐藏元素；请先显示全部再打包 UV"
    try:
        for name in info["maps"]:
            pin, _, _ = _flag_attributes(mesh, name)
            # MeshUVLoopLayer.pin/vertex_selection/edge_selection can lazily
            # create attributes. Read only the existing exact boolean attribute.
            if name == info["active"] and pin is not None and any(item.value for item in pin.data):
                return "含固定点的活动 UV 图层暂不支持整图打包，未修改任何固定点"
    except ValueError as error:
        return str(error)
    return None


def uv_pack_block(obj, limit, *, uv_metadata):
    """Cheap role/eligibility/pin check; does not read any UV coordinates."""
    return _block(obj, limit, uv_metadata(obj, limit * 4))


def _active_layer(mesh, name):
    layer = mesh.uv_layers.active
    _require(layer is not None and layer.name == name and len(layer.uv) == len(mesh.loops),
             "活动 UV 图层或角点数据已失效")
    return layer


def _attribute(mesh, name):
    attr = mesh.attributes.get(name)
    _require(attr is not None and attr.domain == "CORNER" and attr.data_type == "FLOAT2"
             and len(attr.data) == len(mesh.loops), "现有 UV 图层的角点属性不可写")
    return attr


def _coordinates(layer):
    return tuple(tuple(point.vector) for point in layer.uv)


def _schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def _topology(mesh):
    return (tuple(tuple(v.co) for v in mesh.vertices),
            tuple((tuple(e.vertices), bool(e.use_seam)) for e in mesh.edges),
            tuple((tuple(f.vertices), f.loop_start, f.loop_total, f.material_index, f.use_smooth)
                  for f in mesh.polygons),
            tuple((l.vertex_index, l.edge_index) for l in mesh.loops),
            tuple((u.name, u.active, u.active_render, u.active_clone) for u in mesh.uv_layers))


def _mesh_focus(mesh):
    generic = mesh.attributes.active
    colors = mesh.color_attributes
    active_color = colors.active_color
    return (generic.name if generic is not None else None, mesh.attributes.active_index,
            active_color.name if active_color is not None else None, colors.active_color_index,
            colors.render_color_index, colors.default_color_name)


def _corners(mesh):
    groups = [tuple(f.loop_indices) for f in mesh.polygons]
    n = len(mesh.loops)
    _require(sum(map(len, groups)) == n
             and len({i for corners in groups for i in corners}) == n
             and all(len(corners) >= 3 and all(0 <= i < n for i in corners) for corners in groups),
             "原始网格的面角索引无效")
    return groups


def _usable_face(coordinates, ids):
    ax, ay = coordinates[ids[0]]
    local = [(coordinates[i][0] - ax, coordinates[i][1] - ay) for i in ids]
    extent = max(abs(c) for uv in local for c in uv)
    if extent == 0:
        return False
    area = math.fsum(x * ny - y * nx for (x, y), (nx, ny) in zip(local, local[1:] + local[:1]))
    return abs(area) > 1e-12 * extent * extent


def _native_pack(context, scene, probe, margin):
    layer = scene.view_layers[0]
    mesh = probe.data
    with context.temp_override(scene=scene, view_layer=layer, active_object=probe, object=probe):
        try:
            _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                     "Blender 无法进入临时 UV 网格编辑模式")
            bm = bmesh.from_edit_mesh(mesh)
            for seq in (bm.faces, bm.edges, bm.verts):
                for element in seq:
                    element.select = False
            for face in bm.faces:
                face.select_set(True)
            bm.select_flush_mode()
            _require(all(face.select and not face.hide for face in bm.faces), "Blender 临时面选区不完整")
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe):
                _require(bpy.ops.uv.pack_islands.poll(), "当前 Blender 无法执行原生 UV 打包")
                result = bpy.ops.uv.pack_islands(margin=margin, **NATIVE_OPTIONS)
            _require(result == {"FINISHED"}, "Blender 未完成原生 UV 打包")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "Blender 无法退出临时 UV 网格编辑模式")


def _pack_on_copy(obj, name, margin, topology, solve):
    context = bpy.context
    mesh = obj.data
    scene = temp_mesh = probe = None
    try:
        scene = bpy.data.scenes.new("Web UV Pack Scratch")
        temp_mesh = mesh.copy()
        probe = bpy.data.objects.new("Web UV Pack Scratch", temp_mesh)
        scene.collection.objects.link(probe)
        view = scene.view_layers[0]
        view.objects.active = probe
        probe.select_set(True, view_layer=view)
        scene.tool_settings.mesh_select_mode = (False, False, True)
        scene.tool_settings.use_uv_select_sync = True
        # Retain the source object's effective material selection for any
        # native image-aspect behavior; do not rewrite its mesh materials.
        for i, slot in enumerate(obj.material_slots):
            if slot.link == "OBJECT":
                target = probe.material_slots[i]
                target.link = "OBJECT"
                target.material = slot.material
        probe.active_material_index = obj.active_material_index
        # Separate Mesh IDs can share UV storage. Detach via the generic
        # typed attribute API before the scratch solver can write anything.
        temp_uv = _active_layer(temp_mesh, name)
        _attribute(temp_mesh, name).data[0].vector = tuple(temp_uv.uv[0].vector)
        solve(context, scene, probe, margin)
        _require(probe.mode == "OBJECT" and _topology(temp_mesh) == topology,
                 "临时打包改变了原始网格或 UV 图层标记，未写入")
        return _coordinates(_active_layer(temp_mesh, name))
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if temp_mesh is not None:
            bpy.data.meshes.remove(temp_mesh)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def _write(mesh, attr, before, after):
    written = []
    try:
        for i, value in enumerate(after):
            # Preserve the whole native result (including small differences)
            # once the layout materially changes, never clamp or snap.
            if value != before[i]:
                attr.data[i].vector = value
                written.append(i)
        mesh.update()
    except Exception:
        for i in written:
            attr.data[i].vector = before[i]
        if written:
            mesh.update()
        raise
    return len(written)


def pack_uv_islands(obj, data, limit, *, uv_metadata, solve=None):
    """Validate, native-pack an isolated copy, and copy back only its verified active UVs."""
    _require(isinstance(data, dict) and set(data) == _FIELDS
             and _valid_name(data["uvMap"]) and type(data["margin"]) in (float, int)
             and MIN_MARGIN <= data["margin"] <= MAX_MARGIN,
             "打包参数无效；边距须为 0.001 至 0.05 的数字")
    info = uv_metadata(obj, limit * 4)
    block = _block(obj, limit, info)
    _require(block is None, block)
    mesh = obj.data
    _require(not any(e.hide for seq in (mesh.vertices, mesh.edges, mesh.polygons) for e in seq),
             "网格含隐藏元素；请先显示全部再打包 UV")
    name, margin = data["uvMap"], float(data["margin"])
    _require(info["active"] == name, "原生活动 UV 图层已变化，未写入")
    layer = _active_layer(mesh, name)
    before = _coordinates(layer)
    _require(all(math.isfinite(c) and abs(c) <= MAX_ABS_INPUT for uv in before for c in uv),
             "原始 UV 坐标含非有限值或绝对值超过 100 万，未打包")
    corners = _corners(mesh)
    _require(all(_usable_face(before, indices) for indices in corners),
             "活动 UV 图层有退化或未展开的面，请先展开，未打包")
    topology, schema, focus = _topology(mesh), _schema(mesh), _mesh_focus(mesh)
    _require(all(math.isfinite(c) for point in topology[0] for c in point),
             "原始网格含非有限坐标，未打包")
    after = _pack_on_copy(obj, name, margin, topology, _native_pack if solve is None else solve)
    _require(len(after) == len(before)
             and all(math.isfinite(c) and -TILE_EPSILON <= c <= 1 + TILE_EPSILON
                     for uv in after for c in uv),
             "原生打包未能放入 0–1 区域；请减小边距，未写入")
    _require(all(_usable_face(after, indices) for indices in corners),
             "打包结果包含退化 UV 面，未写入")
    _require(any(abs(a - b) > NO_CHANGE_EPSILON for i, uv in enumerate(after)
                 for a, b in zip(uv, before[i])),
             "打包没有实质坐标变化，未写入")
    _require(obj.data == mesh and _topology(mesh) == topology
             and _schema(mesh) == schema and _mesh_focus(mesh) == focus
             and _coordinates(_active_layer(mesh, name)) == before,
             "原始网格或活动 UV 在打包中已变化，未写入")
    attr = _attribute(mesh, name)
    _require(all(not attr.data[i].is_property_readonly("vector")
                 for i, uv in enumerate(after) if uv != before[i]),
             "活动 UV 图层不可写")
    count = _write(mesh, attr, before, after)
    return {"uvMap": name, "margin": margin, "changedLoops": count,
            "faces": len(mesh.polygons), "loops": len(mesh.loops)}
