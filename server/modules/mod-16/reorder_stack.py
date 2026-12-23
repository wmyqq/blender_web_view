"""Move one modifier in a preflighted native Array + Subdivision stack."""
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "mod-09"))
try:
    from ordered_preview import mixed_array_subsurf_preview
finally:
    sys.path.pop(0)

_KINDS = {"ARRAY", "SUBSURF"}
_INVALID_TARGET = "只支持可见、可选、单用户且无动画、约束或父对象的本地物体模式网格"
_PAIR_ONLY = "此操作仅支持恰好一个阵列与一个细分曲面，且两者均在视口启用"
_REFERENCES = "阵列含外部对象或封盖"
_PINNED = "请先在 Blender 中解除修改器的固定末尾设置"


def _block_for(obj, slots, limit, *, max_count, max_levels, subdivide):
    layer = bpy.context.view_layer
    if (obj is None or obj.type != "MESH" or obj.mode != "OBJECT"
            or not obj.is_editable or obj.library or obj.override_library
            or not obj.data.is_editable or obj.data.library or obj.data.override_library
            or obj.data.users != 1 or obj.data.shape_keys
            or obj.animation_data or obj.data.animation_data
            or obj.constraints or obj.parent
            or obj.hide_select or layer.objects.get(obj.name) != obj
            or not obj.visible_get(view_layer=layer)):
        return _INVALID_TARGET
    if (len(slots) != 2 or {m.type for m in slots} != _KINDS
            or not all(m.show_viewport for m in slots)):
        return _PAIR_ONLY
    if any(getattr(m, "use_pin_to_last", False) for m in slots):
        return _PINNED
    array = next(m for m in slots if m.type == "ARRAY")
    if any((array.offset_object, array.curve, array.start_cap, array.end_cap)):
        return _REFERENCES

    # Both the live and proposed orders must fit before calling the native
    # move operator. The guard reads only mesh counts and native properties.
    for order in (slots, slots[::-1]):
        bound = mixed_array_subsurf_preview(
            obj, limit, max_count=max_count, max_levels=max_levels,
            subdivide=subdivide, modifiers=order,
        )
        if bound is None:
            return _PAIR_ONLY
        if bound[1]:
            return bound[1]
    return None


def modifier_reorder_block(obj, limit, *, max_count, max_levels, subdivide):
    """Read-only reason the pair cannot be moved, or None if both orders fit."""
    slots = tuple(obj.modifiers) if obj is not None else ()
    return _block_for(obj, slots, limit, max_count=max_count,
                      max_levels=max_levels, subdivide=subdivide)


def _native_settings(mod):
    """Snapshot every writable RNA scalar, scalar array, or pointer setting."""
    return tuple(
        (prop.identifier, tuple(value) if getattr(prop, "is_array", False) else value)
        for prop in mod.bl_rna.properties
        if not prop.is_readonly and prop.type != "COLLECTION"
        for value in (getattr(mod, prop.identifier),)
    )


def reorder_modifier(obj, data, limit, *, max_count, max_levels, subdivide):
    """Validate the exact revision's slot names and move one adjacent modifier."""
    if (not isinstance(data, dict) or set(data) != {"modifier", "order", "direction"}
            or type(data["modifier"]) is not str or type(data["order"]) is not list
            or data["direction"] not in ("UP", "DOWN")):
        raise ValueError("修改器移动参数无效")
    slots = tuple(obj.modifiers) if obj is not None else ()
    error = _block_for(obj, slots, limit, max_count=max_count,
                       max_levels=max_levels, subdivide=subdivide)
    if error:
        raise ValueError(error)
    names = [m.name for m in slots]
    if data["order"] != names:
        raise ValueError("修改器顺序已变化，请重新选择")
    if data["modifier"] not in names:
        raise ValueError("找不到所选修改器")
    source = names.index(data["modifier"])
    destination = source + (-1 if data["direction"] == "UP" else 1)
    if not 0 <= destination < len(slots):
        raise ValueError("所选修改器已位于该边界")

    layer = bpy.context.view_layer
    before = obj.data, obj.matrix_world.copy(), layer.objects.active
    selected = tuple(x.name for x in layer.objects if x.select_get(view_layer=layer))
    expected = tuple((m.as_pointer(), _native_settings(m)) for m in slots[::-1])
    next_names = names[::-1]
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj],
                                   selected_editable_objects=[obj]):
        move = bpy.ops.object.modifier_move_to_index
        if not move.poll() or move(modifier=data["modifier"], index=destination) != {"FINISHED"}:
            raise ValueError("Blender 未能移动所选修改器")
    if (tuple((m.as_pointer(), _native_settings(m)) for m in obj.modifiers) != expected
            or [m.name for m in obj.modifiers] != next_names
            or (obj.data, obj.matrix_world, layer.objects.active) != before
            or tuple(x.name for x in layer.objects if x.select_get(view_layer=layer)) != selected):
        raise ValueError("修改器顺序以外的状态发生变化，未保存")
    return next_names
