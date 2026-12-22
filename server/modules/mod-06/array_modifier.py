"""Edit an individual Blender Array modifier without applying it."""
import math

MAX_COUNT = 32
_FIELDS = dict(count="count", useRelativeOffset="use_relative_offset",
               relativeOffset="relative_offset_displace",
               useConstantOffset="use_constant_offset",
               constantOffset="constant_offset_displace", showViewport="show_viewport")
_VECTORS = {"relativeOffset", "constantOffset"}


def configure_array(obj, data, *, evaluate_limit=None, preview_guard=None):
    guard = preview_guard if preview_guard is not None else array_preview_block
    if not isinstance(data, dict):
        raise ValueError("阵列参数无效")
    if data == {"method": "add"}:
        if sum(m.type == "ARRAY" for m in obj.modifiers) >= 2:
            raise ValueError("最多添加两个阵列修改器")
        if evaluate_limit is not None:
            block = guard(obj, evaluate_limit, adding=True)
            if block:
                raise ValueError(block)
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
    if evaluate_limit is not None:
        block = guard(obj, evaluate_limit, target=mod, patch=patch)
        if block:
            raise ValueError(block)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod


def array_preview_block(obj, limit=30000, *, target=None, patch=None, adding=False):
    """Bound copying before requesting geometry; do not traverse linked operands."""
    patch = patch or {}
    limits = (limit, limit, limit, limit * 4)
    mesh = obj.data
    sizes = tuple(map(len, (mesh.vertices, mesh.edges, mesh.polygons, mesh.loops)))
    copies = 2 if adding else 1
    active_array = adding or any(m.type == "ARRAY" and
        (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)
        for m in obj.modifiers)
    if not active_array:
        return None
    for m in obj.modifiers:
        edit = patch if m == target else {}
        if not edit.get("showViewport", m.show_viewport):
            continue
        if (m.type != "ARRAY" or m.fit_type != "FIXED_COUNT" or m.use_object_offset
                or m.start_cap or m.end_cap):
            return "暂不支持预览混合或带引用的阵列栈"
        n = edit.get("count", m.count)
        if type(n) is not int or not 1 <= n <= MAX_COUNT:
            return "阵列数量超过预览范围"
        copies *= n
        if any(size * copies > bound for size, bound in zip(sizes, limits)):
            return "叠加阵列超过网页网格上限"
    return "叠加阵列超过网页网格上限" if any(
        size * copies > bound for size, bound in zip(sizes, limits)) else None
