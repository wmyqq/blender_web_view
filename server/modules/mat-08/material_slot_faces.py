"""Readonly original polygon indices for the current active material slot (MAT-08)."""

from array import array
import bpy

MAX_MESH_ELEMENTS = 30_000
MAX_SLOTS = 128


def _require(condition, reason):
    if not condition:
        raise ValueError(reason)


def _scope(obj, limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可读取的原始网格对象"
    mesh = obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可读取的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "原始网格正在 Blender 原生编辑，暂不能按活动槽读取原始面"
    # This is a read, but reflect this browser version's face editing scope
    # rather than implying the user can select linked/shared/unsupported cages.
    if (not obj.is_editable or not mesh.is_editable or obj.library is not None
        or mesh.library is not None or obj.override_library is not None
        or mesh.override_library is not None or mesh.users != 1
        or mesh.shape_keys is not None):
        return "按活动材质槽选面仅支持本地独立、无形态键的原始网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能按材质槽选面"
    if type(limit) is not int or limit < 1:
        return "按材质槽选面的网格读取上限无效"
    limit = min(limit, MAX_MESH_ELEMENTS)
    if max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit or len(mesh.loops) > limit * 4:
        return "原始网格超过按材质槽选面的读取上限"
    return _hidden_block(mesh)


def _hidden_block(mesh):
    # A present malformed hide attribute must not silently make a face
    # selectable. Check dimensions only, without scanning any values.
    for key,domain,length in ((".hide_vert","POINT",len(mesh.vertices)),
                              (".hide_edge","EDGE",len(mesh.edges)),
                              (".hide_poly","FACE",len(mesh.polygons))):
        attr=mesh.attributes.get(key)
        if attr is not None and (attr.domain!=domain or attr.data_type!="BOOLEAN" or len(attr.data)!=length):
            return "原始网格隐藏属性类型、域或长度无效，未读取"
    return None


def _slot_block(obj):
    # No per-slot read. Empty existing slots are valid, and this operation
    # never looks up or compares Material IDs, links, names or colours.
    count = len(obj.material_slots)
    if count != len(obj.data.materials):
        return "对象与网格的原始材质槽数量不一致，未读取"
    if count > MAX_SLOTS:
        return "原始材质槽数量超过 128 个读取上限"
    if count == 0:
        return "对象没有已有的材质槽"
    index = obj.active_material_index
    if type(index) is not int or not 0 <= index < count:
        return "原生活动材质槽索引无效，未读取"
    return None


def material_slot_faces_block(obj, *, limit=MAX_MESH_ELEMENTS, preview=False):
    """Optional O(1)-in-mesh-elements UI block; never scan polygon arrays."""
    if preview:
        return "预览帧不可按活动材质槽选面"
    block = _scope(obj, limit)
    return block if block else _slot_block(obj)


def _matches(mesh, count, index):
    attr = mesh.attributes.get("material_index")
    if attr is None:
        return range(count) if index == 0 else ()
    _require(attr.domain == "FACE" and attr.data_type == "INT" and len(attr.data) == count,
             "原始面材质索引属性无效，未读取")
    raw = array("i", [0]) * count
    attr.data.foreach_get("value", raw)
    # Not Workbench's clamp and not the native EDIT conversion's short
    # narrowing. Invalid raw indices never coincidentally match a legal slot.
    return (i for i,value in enumerate(raw) if value == index)


def _visible_ids(mesh, matches):
    h_face = mesh.attributes.get(".hide_poly") is not None
    h_vert = mesh.attributes.get(".hide_vert") is not None
    h_edge = mesh.attributes.get(".hide_edge") is not None
    if not (h_face or h_vert or h_edge):
        return list(matches)
    ids = []
    for i in matches:
        face = mesh.polygons[i]
        if h_face and face.hide:
            continue
        if h_vert and any(mesh.vertices[v].hide for v in face.vertices):
            continue
        if h_edge and any(mesh.edges[mesh.loops[l].edge_index].hide for l in face.loop_indices):
            continue
        ids.append(i)
    return ids


def material_slot_face_ids(obj, index, *, limit=MAX_MESH_ELEMENTS, preview=False):
    """Current legal slot -> ascending original visible face IDs, no selection write."""
    _require(type(index) is int and index >= 0, "活动材质槽号必须为非负整数")
    block = material_slot_faces_block(obj, limit=limit, preview=preview)
    _require(block is None, block)
    _require(index == obj.active_material_index, "原生活动材质槽已变化，请重新读取")
    mesh = obj.data
    count = len(mesh.polygons)
    try:
        visible_ids = _visible_ids(mesh, _matches(mesh, count, index))
    except (AttributeError, IndexError, OverflowError, TypeError, ReferenceError, RuntimeError) as error:
        raise ValueError("无法安全读取原始材质槽对应的面") from error
    return {"index": index, "faceCount": count, "ids": visible_ids}
