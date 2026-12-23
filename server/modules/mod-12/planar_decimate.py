"""Native planar Decimate configuration; never applies the modifier."""
import math
import struct

FIELDS = {
    "angleDegrees": "angle_limit",
    "allBoundaries": "use_dissolve_boundaries",
    "showViewport": "show_viewport",
}


def planar_decimate_preview_block(obj, limit, *, target=None, patch=None, adding=False):
    patch = patch or {}
    active = [
        m for m in obj.modifiers
        if (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)
    ]
    planar = [m for m in active if m.type == "DECIMATE" and m.decimate_type == "DISSOLVE"]
    if not (planar or adding):
        return None
    if len(active) != (0 if adding else 1):
        return "暂不支持在混合修改器栈中预览平面简化"
    if len(obj.data.polygons) < 4:
        return "Blender 平面简化至少需要 4 个输入面"
    v, e, f, loops = map(len, (obj.data.vertices, obj.data.edges, obj.data.polygons, obj.data.loops))
    if max(v, e, f) > limit or loops > limit * 4:
        return "平面简化的输入超过网页网格上限"
    return None


def configure_planar_decimate(obj, data, *, evaluate_limit=None):
    if not isinstance(data, dict):
        raise ValueError("平面简化参数无效")
    if data == {"method": "add"}:
        if any(m.type == "DECIMATE" for m in obj.modifiers):
            raise ValueError("已存在简化修改器")
        if evaluate_limit is not None:
            reason = planar_decimate_preview_block(obj, evaluate_limit, adding=True)
            if reason:
                raise ValueError(reason)
        mod = obj.modifiers.new("Web Planar Decimate", "DECIMATE")
        mod.decimate_type = "DISSOLVE"
        return mod

    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("平面简化参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "DECIMATE" or mod.decimate_type != "DISSOLVE":
        raise ValueError("找不到指定的平面简化修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= FIELDS.keys():
        raise ValueError("平面简化属性无效")
    changed = {}
    for key, value in patch.items():
        if key == "angleDegrees":
            if type(value) not in (int, float) or not 0 <= value <= 180 or not math.isfinite(value):
                raise ValueError("平面简化角度必须在 0 到 180 度之间")
            value = struct.unpack("f", struct.pack("f", math.radians(value)))[0]
        elif type(value) is not bool:
            raise ValueError("平面简化开关须为布尔值")
        field = FIELDS[key]
        if getattr(mod, field) != value:
            changed[field] = value
    if not changed:
        raise ValueError("平面简化属性未变化")
    if evaluate_limit is not None:
        reason = planar_decimate_preview_block(obj, evaluate_limit, target=mod, patch=patch)
        if reason:
            raise ValueError(reason)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
