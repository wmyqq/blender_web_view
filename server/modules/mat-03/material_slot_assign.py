"""Draft: assign an already-active native material slot to exact original faces."""
import bpy

MAX_SELECTED_FACES = 2_000
_FIELDS = {"mode", "ids", "index"}
_MATERIAL_ATTR = "material_index"


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _material_layer(mesh):
    attr = mesh.attributes.get(_MATERIAL_ATTR)
    _require(attr is None or (attr.name == _MATERIAL_ATTR and attr.domain == "FACE"
                             and attr.data_type == "INT" and len(attr.data) == len(mesh.polygons)),
             "原生面材质索引属性类型、域或长度无效，未分配")
    return attr


def _scope(obj, limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可分配面材质的原始网格对象"
    mesh = obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可分配面材质的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能分配面材质"
    if (not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "分配面材质仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能分配面材质"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "网格没有可分配材质的原始面"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过分配面材质的编辑上限"
    try:
        _material_layer(mesh)
        # Allow hidden data outside the request. Inspect these existing layers
        # for schema here; only relevant face/edge/vertex flags are read below.
        for key, domain, length in ((".hide_vert","POINT",len(mesh.vertices)),
                                    (".hide_edge","EDGE",len(mesh.edges)),
                                    (".hide_poly","FACE",len(mesh.polygons))):
            attr = mesh.attributes.get(key)
            _require(attr is None or (attr.domain == domain and attr.data_type == "BOOLEAN"
                                     and len(attr.data) == length),
                     "原始网格隐藏标记异常，未分配面材质")
    except ValueError as error:
        return str(error)
    return None


def _slot_block(info):
    if info["block"] is not None:
        return info["block"]
    if not info["slots"]:
        return "对象没有已有的材质槽"
    active = info["activeIndex"]
    if type(active) is not int or not 0 <= active < len(info["slots"]):
        return "原生活动材质槽索引无效，未分配"
    return None


def material_slot_assign_block(obj, limit, *, material_slot_state, state=None):
    """General write eligibility; per-face visibility and exact IDs are checked at submit."""
    scope = _scope(obj, limit)
    if scope is not None:
        return scope
    return _slot_block(material_slot_state(obj) if state is None else state)


def _selected(mesh, ids):
    _require(type(ids) is list and 1 <= len(ids) <= MAX_SELECTED_FACES
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in ids)
             and len(set(ids)) == len(ids), "分配面材质要求 1 至 2000 个不同的有效原始面")
    selected = tuple(sorted(ids))
    for i in selected:
        p = mesh.polygons[i]
        vs = tuple(p.vertices)
        cs = tuple(p.loop_indices)
        _require(p.index == i and len(vs) == len(cs) == len(set(vs)) == len(set(cs)) >= 3
                 and all(0 <= v < len(mesh.vertices) for v in vs)
                 and all(0 <= c < len(mesh.loops) for c in cs),
                 "选区包含无效原始面环，未分配材质")
        edges = tuple(mesh.loops[c].edge_index for c in cs)
        _require(all(mesh.loops[c].vertex_index == v for c,v in zip(cs,vs))
                 and all(0 <= e < len(mesh.edges) and set(mesh.edges[e].vertices) == {a,b}
                         for e,a,b in zip(edges,vs,vs[1:]+vs[:1])),
                 "选区包含无效原始面角或边索引，未分配材质")
        _require(not p.hide and all(not mesh.vertices[v].hide for v in vs)
                 and all(not mesh.edges[e].hide for e in edges),
                 "选区包含隐藏面或关联隐藏点、边，未分配材质")
    return selected


def _schema(mesh):
    return tuple((a.name,a.domain,a.data_type) for a in mesh.attributes)


def _attribute_focus(mesh):
    active = mesh.attributes.active
    return None if active is None else active.name


def _color_focus(mesh):
    colors = mesh.color_attributes
    active = colors.active_color
    return (None if active is None else active.name, colors.active_color_index,
            colors.render_color_index, colors.default_color_name)


def _restore_focus(mesh, name):
    if _attribute_focus(mesh) != name:
        attr = mesh.attributes.get(name) if name is not None else None
        _require(name is None or (attr is not None and attr.name == name),
                 "无法恢复原有活动网格属性，未保存")
        mesh.attributes.active = attr
    _require(_attribute_focus(mesh) == name, "Blender 未恢复原有活动网格属性，未保存")


def _stored_indices(mesh):
    attr = _material_layer(mesh)
    return ((0,) * len(mesh.polygons)) if attr is None else tuple(x.value for x in attr.data)


def _set_face_slot(mesh, face, index):
    # Native RNA's setter writes the Mesh FACE INT builtin. Native edit-mode
    # Assign sets the same slot index in BMFace.mat_nr; direct RNA avoids any
    # BMesh round-trip rewriting unrelated wide integers or UV/selection flags.
    mesh.polygons[face].material_index = index


def _write(obj, mesh, index, changed, before, old_slots, *, material_slot_state):
    had_layer = _material_layer(mesh) is not None
    schema, focus, color = _schema(mesh), _attribute_focus(mesh), _color_focus(mesh)
    expected = list(before)
    for i in changed:
        expected[i] = index
    expected = tuple(expected)
    attempted = []
    try:
        for i in changed:
            attempted.append(i)
            _set_face_slot(mesh, i, index)
        _restore_focus(mesh, focus)
        actual = _schema(mesh)
        if had_layer:
            _require(actual == schema, "分配面材质改变了其他属性结构，未保存")
        else:
            _require((_MATERIAL_ATTR,"FACE","INT") in actual
                     and tuple(row for row in actual if row[0] != _MATERIAL_ATTR) == schema,
                     "首次分配产生了非预期属性，未保存")
        _require(obj.data == mesh and _stored_indices(mesh) == expected and _color_focus(mesh) == color
                 and material_slot_state(obj) == old_slots,
                 "分配未仅改变所选面的原生材质索引，未保存")
    except Exception:
        layer = _material_layer(mesh)
        if not had_layer:
            if layer is not None:
                mesh.attributes.remove(layer)
        elif layer is not None:
            # The polygon setter clamps negative values. Restore exact signed
            # archived ints using the typed native existing FACE INT attribute.
            for i in attempted:
                layer.data[i].value = before[i]
        _restore_focus(mesh, focus)
        _require(obj.data == mesh and _schema(mesh) == schema
                 and _stored_indices(mesh) == before and _color_focus(mesh) == color
                 and material_slot_state(obj) == old_slots,
                 "分配面材质回滚未恢复原始状态，未保存")
        raise


def assign_material_slot(obj, data, limit, *, material_slot_state):
    """Assign the current exact native slot to explicit visible raw FACE selection."""
    _require(isinstance(data,dict) and set(data) == _FIELDS and data["mode"] == "f"
             and type(data["index"]) is int, "材质分配参数无效，仅支持原始面选择与整数槽号")
    scope = _scope(obj, limit)
    _require(scope is None, scope)
    info = material_slot_state(obj)
    block = _slot_block(info)
    _require(block is None, block)
    index = data["index"]
    _require(0 <= index < len(info["slots"]), "材质槽号超出原始槽位范围")
    _require(index == info["activeIndex"] == obj.active_material_index,
             "只能分配当前原生活动材质槽，未分配")
    mesh = obj.data
    selected = _selected(mesh, data["ids"])
    before = _stored_indices(mesh)
    changed = tuple(i for i in selected if before[i] != index)
    _require(changed, "所有所选面的材质槽已经是当前活动槽，没有变化")
    _require(all(not mesh.polygons[i].is_property_readonly("material_index") for i in changed),
             "所选面的原生材质索引不可写")
    _write(obj, mesh, index, changed, before, info, material_slot_state=material_slot_state)
    return {"index":index,"selectedFaces":len(selected),"changedFaces":len(changed)}
