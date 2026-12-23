"""Draft: change only an editable original Object's native active material slot."""
import bpy

_FIELDS = {"index", "fromIndex"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _scope(obj):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可切换材质槽的原始网格对象"
    mesh = obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可切换材质槽的原始网格对象"
    # Blender's setter mutates BMEditMesh.mat_nr when the shared Mesh is
    # in native Edit Mode, even if this target object itself reports OBJECT.
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或其共享网格处于 Blender 原生编辑模式，不能切换材质槽"
    if (not obj.is_editable or obj.library is not None or obj.override_library is not None
            or obj.is_property_readonly("active_material_index")):
        return "只有可编辑的本地对象才能切换活动材质槽"
    # A linked Mesh or linked Material is allowed for a local object: the
    # write changes Object.actcol only. No Mesh/Material is made editable.
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能切换活动材质槽"
    return None


def _state_block(info):
    if info["block"] is not None:
        return info["block"]
    if not info["slots"]:
        return "对象没有已有的材质槽"
    active = info["activeIndex"]
    if type(active) is not int or not 0 <= active < len(info["slots"]):
        return "原生活动材质槽索引无效，未切换"
    return None


def material_slot_activate_block(obj, *, material_slot_state, state=None):
    """General snapshot eligibility; the caller may reuse its MAT-01 state."""
    scope = _scope(obj)
    if scope is not None:
        return scope
    return _state_block(material_slot_state(obj) if state is None else state)


def _set_native_index(obj, index):
    obj.active_material_index = index


def activate_material_slot(obj, data, *, material_slot_state):
    """Switch original object-local active slot with an expected old index."""
    _require(isinstance(data, dict) and set(data) == _FIELDS
             and all(type(data[name]) is int for name in _FIELDS),
             "活动材质槽参数无效，槽号必须为整数")
    scope = _scope(obj)
    _require(scope is None, scope)
    before = material_slot_state(obj)
    block = _state_block(before)
    _require(block is None, block)
    index, old = data["index"], data["fromIndex"]
    count = len(before["slots"])
    _require(0 <= index < count and 0 <= old < count, "材质槽号超出原始槽位范围")
    _require(old == before["activeIndex"] and old == obj.active_material_index,
             "原生活动材质槽已变化，未切换")
    _require(old != index, "该材质槽已经是活动槽，未切换")
    mesh = obj.data
    try:
        _set_native_index(obj, index)
        after = material_slot_state(obj)
        _require(obj.data == mesh and obj.active_material_index == index
                 and after == {**before, "activeIndex": index},
                 "Blender 未只切换指定活动材质槽，未保存")
    except Exception:
        # Only reverse a safe Object Mode write. The command transaction must
        # reload the authoritative archive instead of guessing at other edits.
        if (obj.data == mesh and obj.mode == "OBJECT" and not mesh.is_editmode
                and len(obj.material_slots) == len(mesh.materials) == count
                and obj.active_material_index != old):
            obj.active_material_index = old
        _require(obj.data == mesh and material_slot_state(obj) == before,
                 "活动材质槽回滚未恢复原始状态，未保存")
        raise
    return {"index": index, "fromIndex": old}
