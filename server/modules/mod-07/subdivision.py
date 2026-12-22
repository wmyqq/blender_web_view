"""Configure one native object-mode Subdivision Surface modifier."""
MAX_LEVELS = 3
_FIELDS = {"algorithm": "subdivision_type", "levels": "levels", "showViewport": "show_viewport"}


def configure_subdivision(obj, data):
    if not isinstance(data, dict):
        raise ValueError("细分曲面参数无效")
    if data == {"method": "add"}:
        if sum(m.type == "SUBSURF" for m in obj.modifiers) >= 2:
            raise ValueError("最多添加两个细分曲面修改器")
        return obj.modifiers.new("Web Subdivision", "SUBSURF")
    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("细分曲面参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "SUBSURF":
        raise ValueError("找不到指定的细分曲面修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= _FIELDS.keys():
        raise ValueError("细分曲面属性无效")
    for key, value in patch.items():
        if key == "algorithm" and value not in ("CATMULL_CLARK", "SIMPLE"):
            raise ValueError("细分曲面算法无效")
        if key == "levels" and (type(value) is not int or not 0 <= value <= MAX_LEVELS):
            raise ValueError("视口级别须为 0 至 3 的整数")
        if key == "showViewport" and type(value) is not bool:
            raise ValueError("视口开关须为布尔值")
    changed = {field: patch[key] for key, field in _FIELDS.items()
               if key in patch and getattr(mod, field) != patch[key]}
    if not changed:
        raise ValueError("细分曲面属性未变化")
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod


def subdivided_upper_bound(sizes, levels):
    """Upper bound topology growth before native Catmull-Clark or Simple."""
    v, e, f, loops = sizes
    for _ in range(levels):
        v, e, f, loops = v + e + f, 2*e + loops, loops, 4*loops
    return v, e, f, loops
