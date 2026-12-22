"""Edit an individual Blender Array modifier without applying it."""
import math

MAX_COUNT = 32
_FIELDS = dict(count="count", useRelativeOffset="use_relative_offset",
               relativeOffset="relative_offset_displace",
               useConstantOffset="use_constant_offset",
               constantOffset="constant_offset_displace", showViewport="show_viewport")
_VECTORS = {"relativeOffset", "constantOffset"}


def configure_array(obj, data):
    if not isinstance(data, dict):
        raise ValueError("阵列参数无效")
    if data == {"method": "add"}:
        if sum(m.type == "ARRAY" for m in obj.modifiers) >= 2:
            raise ValueError("最多添加两个阵列修改器")
        return obj.modifiers.new("Web Array", "ARRAY")
    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("阵列参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "ARRAY":
        raise ValueError("找不到指定的阵列修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= _FIELDS.keys():
        raise ValueError("阵列属性无效")
    if mod.fit_type != "FIXED_COUNT" and set(patch) != {"showViewport"}:
        raise ValueError("仅固定数量阵列支持编辑复制参数")
    changed = {}
    for key, value in patch.items():
        field = _FIELDS[key]
        old = getattr(mod, field)
        if key == "count":
            if type(value) is not int or not 1 <= value <= MAX_COUNT:
                raise ValueError("阵列数量须为 1 至 32 的整数")
        elif key in _VECTORS:
            if not isinstance(value, (list, tuple)) or len(value) != 3 or not all(
                type(x) in (float, int) and -1000 <= x <= 1000 for x in value
            ):
                raise ValueError("阵列偏移须为范围内的三个有限数")
            if all(math.isclose(a, b, rel_tol=1e-7, abs_tol=1e-9) for a,b in zip(value, old)):
                continue
        elif type(value) is not bool:
            raise ValueError("阵列开关须为布尔值")
        if key in _VECTORS or value != old:
            changed[field] = value
    if not changed:
        raise ValueError("阵列属性未变化")
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
