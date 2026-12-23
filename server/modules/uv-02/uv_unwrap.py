"""Native scratch evaluation of selected faces on an existing Blender UV map."""
import math
import struct

import bmesh
import bpy

METHODS = ("ANGLE_BASED", "CONFORMAL")
MAX_SELECTED_FACES = 2_000
MAX_SELECTED_LOOPS = 12_000
MAX_ABS_COORD = 1_000_000.0
_UV_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _shape_limit(mesh, limit):
    return (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
            and len(mesh.loops) <= limit * 4)


def uv_unwrap_block(obj, limit, *, uv_metadata):
    """Cheap reason for a disabled UI write control, not the full edit preflight."""
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    me = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or not obj.is_editable or not me.is_editable
            or obj.library is not None or me.library is not None
            or obj.override_library is not None or me.override_library is not None
            or me.users != 1 or me.shape_keys is not None
            or obj.animation_data is not None or me.animation_data is not None
            or len(obj.modifiers)):
        return "UV 展开仅支持可选、单用户、无修改器、动画和形态键的本地网格"
    # Native view-layer selectability includes restrictions from ancestor collections
    # and still permits objects that have an unrestricted alternative collection path.
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if not _shape_limit(me, limit):
        return "网格超过 UV 展开上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attribute = me.attributes.get(name)
        if attribute is not None and (attribute.data_type != "BOOLEAN" or attribute.domain != domain
                                      or any(value.value for value in attribute.data)):
            return "网格含隐藏元素；请先显示全部再展开 UV"
    try:
        for name in info["maps"]:
            _flag_attributes(me, name)
    except ValueError as error:
        return str(error)
    return None


def _uv_layer(mesh, name):
    layer = mesh.uv_layers.active
    _require(layer is not None and layer.name == name and len(layer.uv) == len(mesh.loops),
             "活动 UV 图层或角点数据已失效")
    return layer


def _writable_uv_attribute(mesh, name):
    attr = mesh.attributes.get(name)
    _require(attr is not None and attr.domain == "CORNER" and attr.data_type == "FLOAT2"
             and len(attr.data) == len(mesh.loops), "现有 UV 图层的角点属性不可写")
    return attr


def _coord_bounded(value):
    return math.isfinite(value) and abs(value) <= MAX_ABS_COORD


def _coordinates(layer):
    coordinates = tuple(tuple(corner.vector) for corner in layer.uv)
    _require(all(_coord_bounded(x) for uv in coordinates for x in uv),
             "UV 坐标含非有限值或超出范围，未写入")
    return coordinates


def _flag_attributes(mesh, name):
    # Blender 4.3.2 stores map flags in ordinary named CORNER BOOLEAN attributes.
    # Iterating layer.pin/.vertex_selection/.edge_selection lazily creates absent
    # attributes, so those RNA accessors must not be used to read source flags.
    _require(not name.startswith(_UV_FLAG_PREFIXES) and len(name.encode("utf-8")) <= 63,
             "活动 UV 图层名称与内置标记命名空间冲突或过长")
    flags = []
    for prefix in _UV_FLAG_PREFIXES:
        key = prefix + name
        flag = mesh.attributes.get(key)
        _require(flag is None or (flag.name == key and flag.domain == "CORNER"
                                 and flag.data_type == "BOOLEAN" and len(flag.data) == len(mesh.loops)),
                 "原生 UV 标记属性名称冲突、类型或域无效，未写入")
        flags.append(flag)
    return tuple(flags)


def _pins(mesh, name):
    pin, _, _ = _flag_attributes(mesh, name)
    return tuple(bool(p.value) for p in pin.data) if pin is not None else (False,) * len(mesh.loops)


def _attribute_schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def _signature(mesh):
    # Validate the scratch loop-to-original correspondence, not evaluated triangles.
    return (tuple(tuple(v.co) for v in mesh.vertices),
            tuple((tuple(e.vertices), bool(e.use_seam)) for e in mesh.edges),
            tuple((tuple(p.vertices), p.loop_start, p.loop_total, p.material_index, p.use_smooth)
                  for p in mesh.polygons),
            tuple((l.vertex_index, l.edge_index) for l in mesh.loops),
            tuple((u.name, u.active, u.active_render, u.active_clone) for u in mesh.uv_layers))


def _select_ids(mesh, raw):
    _require(isinstance(raw, list) and 1 <= len(raw) <= MAX_SELECTED_FACES
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
             and len(set(raw)) == len(raw),
             "请选择 1 至 2000 个不同的有效面")
    faces = tuple(sorted(raw))
    loops_by_face = []
    for i in faces:
        p = mesh.polygons[i]
        _require(len(set(p.vertices)) == len(p.vertices) >= 3
                 and math.isfinite(p.area) and p.area > 0,
                 "选区包含退化面，未展开")
        corners = tuple(p.loop_indices)
        _require(len(corners) == len(p.vertices)
                 and all(0 <= j < len(mesh.loops) for j in corners),
                 "原始网格的面角索引无效")
        loops_by_face.append(corners)
    selected = {j for corners in loops_by_face for j in corners}
    _require(len(selected) == sum(map(len, loops_by_face)), "原始网格的面角索引重叠")
    _require(len(selected) <= MAX_SELECTED_LOOPS, "每次最多展开 12000 个 UV 角点")
    return faces, selected, loops_by_face


def _selected_islands(mesh, faces, loops_by_face):
    """Geometric islands of selected faces, across non-seam manifold edges only."""
    owners = {}
    for face, corners in zip(faces, loops_by_face):
        for corner in corners:
            edge = mesh.loops[corner].edge_index
            _require(0 <= edge < len(mesh.edges), "原始网格的面角边索引无效")
            if not mesh.edges[edge].use_seam:
                owners.setdefault(edge, set()).add(face)

    # A third incident *unselected* face still makes an edge non-manifold.
    bridges = {edge: tuple(fs) for edge, fs in owners.items() if len(fs) == 2}
    occurrences = dict.fromkeys(bridges, 0)
    if occurrences:
        for corner in mesh.loops:
            edge = corner.edge_index
            if edge in occurrences:
                occurrences[edge] += 1

    parents = {face: face for face in faces}

    def root(face):
        while parents[face] != face:
            parents[face] = parents[parents[face]]
            face = parents[face]
        return face

    for edge, (a, b) in bridges.items():
        if occurrences[edge] == 2:
            parents[root(b)] = root(a)
    islands = {}
    for face, corners in zip(faces, loops_by_face):
        islands.setdefault(root(face), set()).update(corners)
    return tuple(islands.values())


def _native_solve(context, scene, probe, faces, method):
    mesh = probe.data
    layer = scene.view_layers[0]
    with context.temp_override(scene=scene, view_layer=layer, active_object=probe, object=probe):
        try:
            _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                     "Blender 无法进入临时 UV 网格编辑模式")
            bm = bmesh.from_edit_mesh(mesh)
            for seq in (bm.faces, bm.edges, bm.verts):
                for element in seq:
                    element.select = False
            bm.faces.ensure_lookup_table()
            for i in faces:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            _require(tuple(sorted(f.index for f in bm.faces if f.select and not f.hide)) == faces,
                     "Blender 临时面选区与请求不一致")
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe):
                _require(bpy.ops.uv.unwrap.poll(), "当前 Blender 无法执行原生 UV 展开")
                result = bpy.ops.uv.unwrap(
                    method=method, correct_aspect=False, use_subsurf_data=False,
                    use_weights=False, fill_holes=True, margin_method="SCALED", margin=.001)
            _require(result == {"FINISHED"}, "Blender 未完成原生 UV 展开")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "Blender 无法退出临时 UV 网格编辑模式")


def _solve_on_copy(mesh, name, faces, method, signature, pins, solve):
    context = bpy.context
    scene = temp_mesh = probe = None
    try:
        scene = bpy.data.scenes.new("Web UV Unwrap Scratch")
        temp_mesh = mesh.copy()
        probe = bpy.data.objects.new("Web UV Unwrap Scratch", temp_mesh)
        scene.collection.objects.link(probe)
        layer = scene.view_layers[0]
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        scene.tool_settings.mesh_select_mode = (False, False, True)
        scene.tool_settings.use_uv_select_sync = True
        # Mesh.copy() may implicitly share UV storage across distinct mesh IDs.
        # The generic writable attribute accessor detaches; uv_layers[...] UV RNA
        # setters in Blender 4.3.2 can otherwise write through to the source mesh.
        temp_attr = _writable_uv_attribute(temp_mesh, name)
        if len(temp_attr.data):
            old_first = tuple(_uv_layer(temp_mesh, name).uv[0].vector)
            temp_attr.data[0].vector = old_first
        _require(_pins(temp_mesh, name) == pins,
                 "临时网格未保留原 UV 固定点，未写入")
        solve(context, scene, probe, faces, method)
        _require(probe.mode == "OBJECT" and _signature(temp_mesh) == signature,
                 "临时展开改变了原始网格或图层标记，未写入")
        uv_layer = _uv_layer(temp_mesh, name)
        return _coordinates(uv_layer)
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if temp_mesh is not None:
            bpy.data.meshes.remove(temp_mesh)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def _usable_uv_polygon(coordinates, indices):
    x0, y0 = coordinates[indices[0]]
    relative = [(coordinates[i][0] - x0, coordinates[i][1] - y0) for i in indices]
    scale = max(abs(value) for point in relative for value in point)
    if scale == 0:
        return False
    area = math.fsum(x * ny - y * nx for (x, y), (nx, ny)
                     in zip(relative, relative[1:] + relative[:1]))
    return abs(area) > 1e-12 * scale * scale


def _ordinal_float32(value):
    bits = struct.unpack("!I", struct.pack("!f", value))[0]
    magnitude = bits & 0x7fffffff
    # IEEE754 magnitudes are monotone on each side; +0 and -0 both map to 0.
    return -magnitude if bits & 0x80000000 else magnitude


def _plan_copyback(before, after, selected, pins):
    _require(len(after) == len(before), "临时展开改变了 UV 角点数，未写入")
    changes = []
    output = list(before)
    for i, (old, new) in enumerate(zip(before, after)):
        if old == new:
            continue
        _require(i in selected, "临时展开改变了未选角点，未写入")
        if pins[i]:
            # Native CONFORMAL can round a fixed nonzero corner by one float32 ULP.
            # Permit that scratch-only rounding, preserving the source value exactly.
            _require(all(abs(_ordinal_float32(a) - _ordinal_float32(b)) <= 1
                         for a, b in zip(old, new)), "临时展开移动了固定角点，未写入")
            continue
        output[i] = new
        changes.append((i, old, new))
    return output, changes


def _write_coordinates(mesh, attribute, changes):
    written = []
    try:
        for i, before, after in changes:
            # Readback from the isolated mesh is already RNA FLOAT2 precision.
            attribute.data[i].vector = after
            written.append((i, before))
        mesh.update()
    except Exception:
        for i, value in written:
            attribute.data[i].vector = value
        if written:
            mesh.update()
        raise


def unwrap_selected_faces(obj, data, limit, *, uv_metadata, solve=None):
    """Only change selected corners of an existing map after native scratch checks."""
    _require(isinstance(data, dict) and set(data) == {"method", "mode", "ids", "uvMap"}
             and data["method"] in METHODS and data["mode"] == "f",
             "UV 展开参数无效，仅支持按角度或保形展开面")
    block = uv_unwrap_block(obj, limit, uv_metadata=uv_metadata)
    _require(block is None, block)
    me = obj.data
    uv_name = data["uvMap"]
    _require(type(uv_name) is str and 1 <= len(uv_name) <= 63, "活动 UV 图层名称无效")
    layer = _uv_layer(me, uv_name)
    _require(not any(e.hide for seq in (me.vertices, me.edges, me.polygons) for e in seq),
             "网格含隐藏元素；请先显示全部再展开 UV")
    faces, selected, loops_by_face = _select_ids(me, data["ids"])
    islands = _selected_islands(me, faces, loops_by_face)
    signature = _signature(me)
    _require(all(_coord_bounded(x) for coordinate in signature[0] for x in coordinate),
             "原始网格含非有限值或坐标超出范围")
    before = _coordinates(layer)
    original_schema = _attribute_schema(me)
    pins = _pins(me, uv_name)
    after = _solve_on_copy(me, uv_name, faces, data["method"], signature, pins,
                           _native_solve if solve is None else solve)
    output, changed = _plan_copyback(before, after, selected, pins)
    _require(bool(changed), "UV 坐标未变化，未写入")
    changed_ids = {i for i, _, _ in changed}
    _require(all(not island.isdisjoint(changed_ids) for island in islands),
             "部分所选 UV 岛没有变化，未写入；请分开选择后重试")
    _require(all(_usable_uv_polygon(output, indices) for indices in loops_by_face),
             "展开结果包含退化 UV 面，未写入")
    _require(obj.data == me and _signature(me) == signature and _attribute_schema(me) == original_schema,
             "原始网格或 UV 图层在解算中已变化，未写入")
    layer = _uv_layer(me, uv_name)
    _require(_coordinates(layer) == before and _pins(me, uv_name) == pins,
             "原始 UV 坐标或固定点在解算中已变化，未写入")
    attribute = _writable_uv_attribute(me, uv_name)
    _require(all(not attribute.data[i].is_property_readonly("vector") for i, _, _ in changed),
             "活动 UV 图层不可写")
    _write_coordinates(me, attribute, changed)
    return {"uvMap": uv_name, "method": data["method"], "selectedFaces": len(faces),
            "changedLoops": len(changed)}
