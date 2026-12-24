"""Native: run Blender's Pin/Unpin on the active map's explicitly selected face corners."""
from array import array
from math import isfinite

import bmesh
import bpy

MAX_SELECTED_FACES = 2_000
MAX_SELECTED_LOOPS = 12_000
_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")
_FIELDS = {"uvMap", "ids", "pin"}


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


def _flags(mesh, name):
    _require(_exact_name(name) and not name.startswith(_FLAG_PREFIXES),
             "UV 图层名称使用了保留的标记前缀或过长")
    flags = []
    for prefix in _FLAG_PREFIXES:
        key = prefix + name
        a = mesh.attributes.get(key)
        # Do not read UV RNA pin/selection accessors: they may materialize
        # absent CustomData layers even when called as apparent getters.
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
        return "UV 固定点仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个可见的面才能设置 UV 固定点"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过设置 UV 固定点的编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        flag = mesh.attributes.get(name)
        if flag is not None and (flag.domain != domain or flag.data_type != "BOOLEAN"
                                 or any(item.value for item in flag.data)):
            return "网格含隐藏元素；请先显示全部再设置 UV 固定点"
    try:
        for name in info["maps"]:
            _flags(mesh, name)
    except ValueError as error:
        return str(error)
    return None


def uv_pin_block(obj, limit, *, uv_metadata):
    """General eligibility, independent of UV coordinates and explicit selection."""
    return _block(obj, limit, uv_metadata(obj, limit * 4))


def _selected_corners(mesh, face_ids):
    polygons = mesh.polygons
    loops = len(mesh.loops)
    _require(all(0 <= i < len(polygons) for i in face_ids),
             "UV 固定点选区包含无效原始面")
    chosen = set()
    for i in face_ids:
        face = polygons[i]
        corners = tuple(face.loop_indices)
        _require(not face.hide and face.index == i and len(corners) >= 3
                 and all(0 <= j < loops and j not in chosen for j in corners)
                 and len(set(corners)) == len(corners),
                 "UV 固定点选区包含隐藏面或无效原始角点")
        chosen.update(corners)
        _require(len(chosen) <= MAX_SELECTED_LOOPS, "UV 固定点最多支持 12000 个选中角点")
    return chosen


def _coord_data(mesh, name):
    layer = mesh.uv_layers.active
    uv = mesh.attributes.get(name)
    _require(layer is not None and layer.name == name and uv is not None and uv.name == name
             and uv.domain == "CORNER" and uv.data_type == "FLOAT2"
             and len(uv.data) == len(mesh.loops) and len(layer.uv) == len(mesh.loops),
             "活动 UV 图层或角点数据已失效")
    values = array("f")
    for item in layer.uv:
        at = tuple(item.vector)
        _require(all(isfinite(x) for x in at), "活动 UV 图层存在非有限坐标，未设置固定点")
        values.extend(at)
    return values.tobytes()


def _roles(mesh):
    return (mesh.uv_layers.active_index,
            tuple((u.name, bool(u.active), bool(u.active_render), bool(u.active_clone)) for u in mesh.uv_layers))


def _topology(mesh):
    # Scratch FACE Sync may only vary temporary selection. The original corner
    # mapping must still be exactly the same including ordered faces and edges.
    positions = tuple(tuple(v.co) for v in mesh.vertices)
    _require(all(isfinite(x) for pos in positions for x in pos),
             "源网格顶点存在非有限坐标，未设置固定点")
    return (positions,
            tuple((tuple(e.vertices), bool(e.use_seam)) for e in mesh.edges),
            tuple((tuple(f.vertices), f.loop_start, f.loop_total, f.material_index, bool(f.use_smooth))
                  for f in mesh.polygons),
            tuple((loop.vertex_index, loop.edge_index) for loop in mesh.loops),
            _roles(mesh))


def _pin_attr(mesh, name):
    return _flags(mesh, name)[0]


def _pin_bytes(mesh, name):
    attr = _pin_attr(mesh, name)
    return bytes(item.value for item in attr.data) if attr is not None else None


def _attribute_focus(mesh):
    attributes = mesh.attributes
    item = attributes.active
    return item.name if item is not None else None


def _color_focus(mesh):
    colors = mesh.color_attributes
    active = colors.active_color
    return (active.name if active is not None else None,
            colors.active_color_index, colors.render_color_index, colors.default_color_name)


def _focus(mesh, name):
    if _attribute_focus(mesh) != name:
        attr = mesh.attributes.get(name) if name is not None else None
        _require(name is None or (attr is not None and attr.name == name), "无法恢复原活动网格属性，未保存")
        mesh.attributes.active = attr
    _require(_attribute_focus(mesh) == name, "Blender 未恢复原活动网格属性，未保存")


def _schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def _native_pin(context, scene, probe, face_ids, pin):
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
            for i in face_ids:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            _require({i for i, face in enumerate(bm.faces) if face.select} == face_ids
                     and all(not bm.faces[i].hide for i in face_ids), "Blender 临时面选区不一致")
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe):
                _require(bpy.ops.uv.pin.poll(), "当前 Blender 无法执行原生 UV 固定点操作")
                _require(bpy.ops.uv.pin(clear=not pin, invert=False) == {"FINISHED"},
                         "Blender 未完成原生 UV 固定点操作")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "Blender 无法退出临时 UV 网格编辑模式")


def _on_copy(mesh, name, face_ids, pin, topology, coordinates, solve):
    context = bpy.context
    scene = probe = copy = None
    try:
        scene = bpy.data.scenes.new("Web UV Pin Scratch")
        copy = mesh.copy()
        probe = bpy.data.objects.new("Web UV Pin Scratch", copy)
        scene.collection.objects.link(probe)
        view = scene.view_layers[0]
        view.objects.active = probe
        probe.select_set(True, view_layer=view)
        scene.tool_settings.mesh_select_mode = (False, False, True)
        scene.tool_settings.use_uv_select_sync = True
        # Blender 5's UV sync respects sticky selection across mesh faces.
        # Our command selects original 3D face corners, not shared UV locations.
        # Disable expansion only in the disposable scene; keep exact copy-back validation.
        if bpy.app.version >= (5, 0, 0):
            scene.tool_settings.uv_sticky_select_mode = "DISABLED"
        # Distinct Mesh IDs may initially share typed data. Use the ordinary
        # RNA attribute API to detach the one intended mutable Boolean layer.
        before = _pin_attr(copy, name)
        if before is not None:
            before.data[0].value = before.data[0].value
        solve(context, scene, probe, face_ids, pin)
        _require(probe.mode == "OBJECT" and _topology(copy) == topology
                 and _coord_data(copy, name) == coordinates,
                 "Blender 临时操作改变了原始拓扑、UV 编辑角色或坐标，未写入")
        # BMesh can prune any empty flag on exit. Only active pin values
        # participate in paste-back. Do not copy a scratch schema or UVs.
        return _pin_bytes(copy, name)
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if copy is not None:
            bpy.data.meshes.remove(copy)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def _restore_pins(mesh, name, before, created):
    key = ".pn." + name
    attr = _pin_attr(mesh, name)
    if before is None:
        if attr is not None:
            mesh.attributes.remove(attr)
        elif created is not None and mesh.attributes.get(created) is not None:
            mesh.attributes.remove(mesh.attributes[created])
        return
    if attr is None:
        attr = mesh.attributes.new(name=key, type="BOOLEAN", domain="CORNER")
        _require(attr is not None and attr.name == key, "无法恢复原 UV 固定点属性，未保存")
    for i, value in enumerate(before):
        if bool(value) != attr.data[i].value:
            attr.data[i].value = bool(value)


def _write(mesh, name, before, after, changed, schema, focus, color):
    key = ".pn." + name
    created = None
    try:
        attr = _pin_attr(mesh, name)
        if after is None:
            _require(attr is not None, "原固定点属性已失效，未保存")
            mesh.attributes.remove(attr)
        else:
            if attr is None:
                allocated = mesh.attributes.new(name=key, type="BOOLEAN", domain="CORNER")
                _require(allocated is not None, "Blender 未创建固定点属性，未保存")
                created = allocated.name
                _require(created == key, "Blender 未使用原生固定点属性的精确名称，未保存")
                attr = _pin_attr(mesh, name)
                _require(attr is not None and not any(item.value for item in attr.data),
                         "初始固定点属性内容无效，未保存")
            for i in changed:
                attr.data[i].value = bool(after[i])
        _focus(mesh, focus)
        actual = _schema(mesh)
        expected = tuple(row for row in schema if row[0] != key) if after is None else schema
        if before is None:
            _require(tuple(row for row in actual if row[0] != key) == expected
                     and (key, "CORNER", "BOOLEAN") in actual, "源网格的其他属性结构改变，未保存")
        else:
            _require(actual == expected, "源网格的其他属性结构改变，未保存")
        _require(_pin_bytes(mesh, name) == after and _color_focus(mesh) == color,
                 "Blender 未按预期写入固定点或保留颜色焦点，未保存")
    except Exception:
        _restore_pins(mesh, name, before, created)
        _focus(mesh, focus)
        _require(_schema(mesh) == schema and _pin_bytes(mesh, name) == before and _color_focus(mesh) == color,
                 "UV 固定点回滚未能恢复原有数据，未保存")
        raise


def pin_uv_corners(obj, data, limit, *, uv_metadata, solve=None):
    """Set/clear only native pin flags for the explicit raw selected face IDs."""
    _require(isinstance(data, dict) and set(data) == _FIELDS and _exact_name(data["uvMap"])
             and type(data["pin"]) is bool, "UV 固定点参数无效")
    face_ids = data["ids"]
    _require(type(face_ids) is list and 0 < len(face_ids) <= MAX_SELECTED_FACES
             and all(type(i) is int for i in face_ids) and len(set(face_ids)) == len(face_ids),
             "UV 固定点要求 1 至 2000 个不重复的原始面")
    face_ids = frozenset(face_ids)
    info = uv_metadata(obj, limit * 4)
    block = _block(obj, limit, info)
    _require(block is None, block)
    name, pin = data["uvMap"], data["pin"]
    _require(name == info["active"], "只能设置当前活动 UV 图层的固定点")
    mesh = obj.data
    chosen = _selected_corners(mesh, face_ids)
    before = _pin_bytes(mesh, name)
    start = before if before is not None else bytes(len(mesh.loops))
    changed = tuple(sorted(i for i in chosen if start[i] != pin))
    _require(changed, "选中角点的 UV 固定状态没有变化")
    expected = bytearray(start)
    for i in changed:
        expected[i] = pin
    schema, focus, color = _schema(mesh), _attribute_focus(mesh), _color_focus(mesh)
    _require(any(expected) or focus != ".pn." + name,
             "活动通用属性为当前固定点属性，不能安全移除，未设置固定点")
    coordinates = _coord_data(mesh, name)
    topology = _topology(mesh)
    result = _on_copy(mesh, name, face_ids, pin, topology, coordinates, solve or _native_pin)
    _require((result if result is not None else bytes(len(mesh.loops))) == expected,
             "Blender 原生固定点未匹配所选面角点，未写入")
    _require(_schema(mesh) == schema and _pin_bytes(mesh, name) == before
             and _attribute_focus(mesh) == focus and _color_focus(mesh) == color
             and _roles(mesh) == topology[-1] and _coord_data(mesh, name) == coordinates,
             "临时 UV 操作影响了原始网格，未保存")
    # As in native BMesh, clearing the last actual pin leaves the active map
    # without a pin layer. Repeated no-ops never clean up pre-existing layers.
    _write(mesh, name, before, bytes(expected) if any(expected) else None, changed, schema, focus, color)
    return {"uvMap": name, "pin": pin, "faces": len(face_ids), "changedLoops": len(changed)}
