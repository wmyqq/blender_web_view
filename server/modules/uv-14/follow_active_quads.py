"""UV-14: transactional Blender Follow Active Quads on one existing UV map."""
import bmesh
import bpy

EDGE_LENGTH_MODES = ("EVEN", "LENGTH", "LENGTH_AVERAGE")
_FIELDS = {"mode", "ids", "uvMap", "activeFace", "edgeLengthMode"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def follow_active_quads_block(obj, limit, *, uv_metadata, uv_tools):
    """Return the non-selection reason to disable an existing-map write."""
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    mesh = obj.data
    if (not obj.is_editable or not mesh.is_editable or mesh.users != 1
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or obj.hide_select or obj not in bpy.context.selectable_objects):
        return "当前网格不可写或为共享数据"
    if not uv_tools._shape_limit(mesh, limit):
        return "网格超过当前编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.data_type != "BOOLEAN" or attr.domain != domain):
            return "原生隐藏属性的类型或域无效"
    try:
        for name in info["maps"]:
            uv_tools._flag_attributes(mesh, name)
    except ValueError as error:
        return str(error)
    return None


def _selection(mesh, raw, active, limit):
    _require(isinstance(raw, list) and 1 <= len(raw) <= limit
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
             and len(set(raw)) == len(raw), "请选择不同的有效面")
    _require(type(active) is int and active in raw, "请明确选择活动四边面，且将其保留在所选面中")
    _require(len(mesh.polygons[active].vertices) == 4, "活动面须为四边面")
    ids = tuple(sorted(raw))
    selected = set()
    writable = set()
    for i in ids:
        face = mesh.polygons[i]
        _require(not face.hide, "选区包含隐藏面")
        ids_of_loops = tuple(face.loop_indices)
        _require(len(set(face.vertices)) == len(ids_of_loops) == len(face.vertices) >= 3
                 and all(0 <= j < len(mesh.loops) and j not in selected for j in ids_of_loops),
                 "原始网格的面或面角索引无效")
        selected.update(ids_of_loops)
        # Blender's step starts beyond the seed and only visits selected quads.
        if i != active and len(ids_of_loops) == 4:
            writable.update(ids_of_loops)
    return ids, selected, writable


def _native(context, scene, probe, faces, active_id, method, source):
    if probe.data.shape_keys is not None:
        probe.active_shape_key_index = source.active_shape_key_index
    layer = scene.view_layers[0]
    with context.temp_override(scene=scene, view_layer=layer, active_object=probe,
                               object=probe, area=None, region=None):
        try:
            # The native operator in a 3D View ignores UV selection flags. In a
            # background context it uses is_face_uv_selected; UV sync on the
            # disposable scene makes that query consult only face selection.
            _require(context.tool_settings.use_uv_select_sync,
                     "临时场景未按原生面选区同步，未写入")
            _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                     "无法进入临时编辑模式")
            bm = bmesh.from_edit_mesh(probe.data)
            bm.select_history.clear()
            for seq in (bm.faces, bm.edges, bm.verts):
                for element in seq:
                    element.select = False
            bm.faces.ensure_lookup_table()
            for i in faces:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            seed = bm.faces[active_id]
            bm.faces.active = seed
            bm.select_history.add(seed)
            _require(bm.faces.active == seed and bm.select_history.active == seed
                     and seed.select and not seed.hide and len(seed.verts) == 4
                     and tuple(sorted(f.index for f in bm.faces if f.select)) == faces,
                     "原生临时面选区或活动面不一致")
            bmesh.update_edit_mesh(probe.data, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe, objects_in_mode_unique_data=[probe],
                                       objects_in_mode=[probe], selected_objects=[probe]):
                operator = bpy.ops.uv.follow_active_quads
                _require(operator.poll(), "当前 Blender 无法执行原生沿活动四边面展开")
                _require(operator(mode=method) == {"FINISHED"}, "原生沿活动四边面展开未完成")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "无法退出临时编辑模式")


def follow_active_quads(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    """Propagate the explicit seed face's UVs through Blender's native operator."""
    _require(isinstance(data, dict) and set(data) == _FIELDS and data["mode"] == "f",
             "沿活动四边面参数无效，仅支持面选择模式")
    _require(type(limit) is int and limit > 0 and type(preview) is bool, "预览或网格上限无效")
    method = data["edgeLengthMode"]
    _require(type(method) is str and method in EDGE_LENGTH_MODES, "边长模式无效")
    block = follow_active_quads_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    _require(block is None, block or "当前网格不可写")
    mesh = obj.data
    name = data["uvMap"]
    _require(type(name) is str and mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    active = data["activeFace"]
    faces, selected, writable = _selection(mesh, data["ids"], active, limit)
    signature = uv_tools._signature(mesh)
    _require(all(uv_tools._coord_bounded(x) for co in signature[0] for x in co),
             "原始网格坐标含非有限值或超出范围")
    schema = uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    after = uv_tools._solve_on_copy(mesh, name, faces, method, signature, pins,
        lambda c, s, o, f, m: _native(c, s, o, f, active, m, obj))
    _require(len(after) == len(before), "原生 UV 角点数量变化，未写入")
    _require(all(a == b for i, (a, b) in enumerate(zip(before, after)) if i not in writable),
             "原生展开改变了种子面、未选面或非四边面，未写入")
    changes = [(i, before[i], after[i]) for i in sorted(writable) if before[i] != after[i]]
    _require(obj.data == mesh and uv_tools._signature(mesh) == signature
             and uv_tools._attribute_schema(mesh) == schema
             and uv_tools._coordinates(uv_tools._uv_layer(mesh, name)) == before
             and uv_tools._pins(mesh, name) == pins, "源网格或活动 UV 在原生计算期间变化，未写入")
    if changes and not preview:
        attr = uv_tools._writable_uv_attribute(mesh, name)
        _require(all(not attr.data[i].is_property_readonly("vector") for i, _, _ in changes),
                 "活动 UV 图层不可写")
        uv_tools._write_coordinates(mesh, attr, changes)
    return {"uvMap": name, "activeFace": active, "edgeLengthMode": method,
            "selectedFaces": len(faces), "changedLoops": len(changes),
            "coordinates": [{"id": i, "uv": list(after[i])} for i in sorted(selected)],
            "preview": preview}
