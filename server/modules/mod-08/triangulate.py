"""Native object-mode Triangulate configuration and bounded preview."""
MIN_VERTICES_MAX = 1000
QUAD_METHODS = ("BEAUTY", "FIXED", "FIXED_ALTERNATE", "SHORTEST_DIAGONAL", "LONGEST_DIAGONAL")
NGON_METHODS = ("BEAUTY", "CLIP")
FIELDS = {
    "quadMethod": "quad_method",
    "ngonMethod": "ngon_method",
    "minVertices": "min_vertices",
    "showViewport": "show_viewport",
}


def triangulate_preview_block(obj, limit, *, target=None, patch=None, adding=False):
    """Bound fully triangulated topology, including arbitrary native thresholds."""
    patch = patch or {}
    active_types = [m.type for m in obj.modifiers if (
        patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport
    )]
    if adding:
        active_types.append("TRIANGULATE")
    if "TRIANGULATE" not in active_types:
        return None
    if any(kind != "TRIANGULATE" for kind in active_types):
        return "暂不支持预览带其他活动修改器的三角化栈"
    mesh = obj.data
    vertices, edges, faces, loops = map(len, (mesh.vertices, mesh.edges, mesh.polygons, mesh.loops))
    if max(vertices, edges, faces) > limit or loops > 4 * limit:
        return "三角化超过网页网格上限"
    # Every original n-gon contributes at most n-3 additional edges/faces.
    delta = sum(max(0, face.loop_total - 3) for face in mesh.polygons)
    if max(edges + delta, faces + delta) > limit or loops + 2 * delta > 4 * limit:
        return "三角化超过网页网格上限"
    return None


def configure_triangulate(obj, data, *, evaluate_limit=None):
    if not isinstance(data, dict):
        raise ValueError("三角化参数无效")
    if data == {"method": "add"}:
        if any(m.type == "TRIANGULATE" for m in obj.modifiers):
            raise ValueError("已存在三角化修改器")
        if evaluate_limit is not None:
            reason = triangulate_preview_block(obj, evaluate_limit, adding=True)
            if reason:
                raise ValueError(reason)
        return obj.modifiers.new("Web Triangulate", "TRIANGULATE")
    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("三角化参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "TRIANGULATE":
        raise ValueError("找不到指定的三角化修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= FIELDS.keys():
        raise ValueError("三角化属性无效")
    for key, value in patch.items():
        if key == "quadMethod" and value not in QUAD_METHODS:
            raise ValueError("四边面算法无效")
        if key == "ngonMethod" and value not in NGON_METHODS:
            raise ValueError("多边面算法无效")
        if key == "minVertices" and (type(value) is not int or not 4 <= value <= MIN_VERTICES_MAX):
            raise ValueError("最少顶点须为 4 至 1000 的整数")
        if key == "showViewport" and type(value) is not bool:
            raise ValueError("视口开关须为布尔值")
    changed = {field: patch[key] for key, field in FIELDS.items()
               if key in patch and getattr(mod, field) != patch[key]}
    if not changed:
        raise ValueError("三角化属性未变化")
    if evaluate_limit is not None:
        reason = triangulate_preview_block(obj, evaluate_limit, target=mod, patch=patch)
        if reason:
            raise ValueError(reason)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
