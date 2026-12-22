"""Configure one native object-mode Subdivision Surface modifier."""
MAX_LEVELS = 3
_FIELDS = {"algorithm": "subdivision_type", "levels": "levels", "showViewport": "show_viewport"}


def configure_subdivision(obj, data, *, evaluate_limit=None, preview_guard=None):
    guard = preview_guard if preview_guard is not None else subdivision_preview_block
    if not isinstance(data, dict):
        raise ValueError("细分曲面参数无效")
    if data == {"method": "add"}:
        if sum(m.type == "SUBSURF" for m in obj.modifiers) >= 2:
            raise ValueError("最多添加两个细分曲面修改器")
        if evaluate_limit is not None:
            block = guard(obj, evaluate_limit, adding=True)
            if block:
                raise ValueError(block)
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
    if evaluate_limit is not None:
        block = guard(obj, evaluate_limit, target=mod, patch=patch)
        if block:
            raise ValueError(block)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod


def subdivided_upper_bound(sizes, levels):
    """Upper bound topology growth before native Catmull-Clark or Simple."""
    v, e, f, loops = sizes
    for _ in range(levels):
        v, e, f, loops = v + e + f, 2*e + loops, loops, 4*loops
    return v, e, f, loops


def subdivision_preview_block(obj, limit=30000, *, target=None, patch=None, adding=False):
    """Check the proposed visible stack without requesting a depsgraph."""
    patch = patch or {}
    mesh = obj.data
    size = tuple(map(len, (mesh.vertices, mesh.edges, mesh.polygons, mesh.loops)))
    if not adding and not any(m.type == "SUBSURF" and
        (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)
        for m in obj.modifiers):
        return None
    levels = [1] if adding else []
    for m in obj.modifiers:
        edit = patch if m == target else {}
        if not edit.get("showViewport", m.show_viewport):
            continue
        if m.type != "SUBSURF":
            return "暂不支持预览带其他活动修改器的细分曲面栈"
        level = edit.get("levels", m.levels)
        if type(level) is not int or not 0 <= level <= MAX_LEVELS:
            return "细分曲面级别超过网页预览范围"
        levels.append(level)
    for level in levels:
        size = subdivided_upper_bound(size, level)
        if max(size[:3]) > limit or size[3] > limit * 4:
            return "叠加细分曲面超过网页网格上限"
    return None
