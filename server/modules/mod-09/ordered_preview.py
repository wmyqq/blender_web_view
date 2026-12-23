"""Preflight exactly one visible ordinary Array and one Subdivision Surface."""

_KINDS = {"ARRAY", "SUBSURF"}
_ARRAY_OFFSETS = (
    ("useRelativeOffset", "use_relative_offset", "relativeOffset", "relative_offset_displace"),
    ("useConstantOffset", "use_constant_offset", "constantOffset", "constant_offset_displace"),
)
_UNSUPPORTED = "仅支持一个普通阵列与一个细分曲面同时在视口启用"
_OVER_BUDGET = "阵列与细分曲面叠加超过网页网格上限"


def mixed_array_subsurf_preview(obj, limit, *, max_count, max_levels, subdivide,
                                target=None, patch=None, adding_kind=None, modifiers=None):
    """Return None for other stacks, or (output upper bound, blocker).

    Run without requesting native evaluation. This bounds viewport geometry,
    not render settings. The caller preserves the existing single-type guards.
    A proposed modifier sequence may be checked without editing the native stack.
    """
    patch = patch or {}
    visible = []
    for modifier in obj.modifiers if modifiers is None else modifiers:
        edit = patch if modifier == target else {}
        if edit.get("showViewport", modifier.show_viewport):
            visible.append((modifier.type, modifier, edit))
    if adding_kind is not None:
        if adding_kind not in _KINDS:
            raise ValueError("无法预测此修改器的默认设置")
        visible.append((adding_kind, None, {}))
    if not _KINDS.issubset(kind for kind, _, _ in visible):
        return None
    if len(visible) != 2 or obj.mode != "OBJECT":
        return None, _UNSUPPORTED

    mesh = obj.data
    sizes = tuple(map(len, (mesh.vertices, mesh.edges, mesh.polygons, mesh.loops)))

    def over_budget(counts):
        return max(counts[:3]) > limit or counts[3] > 4 * limit

    if over_budget(sizes):
        return None, _OVER_BUDGET
    for kind, modifier, edit in visible:
        if kind == "ARRAY":
            if modifier is not None:
                if (modifier.fit_type != "FIXED_COUNT" or modifier.use_object_offset
                        or modifier.start_cap is not None or modifier.end_cap is not None
                        or modifier.use_merge_vertices or modifier.use_merge_vertices_cap):
                    return None, "阵列与细分曲面混用时，阵列须为固定数量、无合并或对象引用"
                for flag, flag_attr, vector, vector_attr in _ARRAY_OFFSETS:
                    if edit.get(flag, getattr(modifier, flag_attr)):
                        offsets = edit.get(vector, getattr(modifier, vector_attr))
                        if not all(-1000 <= value <= 1000 for value in offsets):
                            return None, "阵列与细分曲面混用时，活动阵列偏移须在 ±1000 内"
            count = edit.get("count", modifier.count if modifier is not None else 2)
            if type(count) is not int or not 1 <= count <= max_count:
                return None, "阵列数量超过预览范围"
            sizes = tuple(n * count for n in sizes)
        else:
            level = edit.get("levels", modifier.levels if modifier is not None else 1)
            algorithm = edit.get("algorithm", modifier.subdivision_type
                                 if modifier is not None else "CATMULL_CLARK")
            if type(level) is not int or not 0 <= level <= max_levels:
                return None, "细分曲面级别超过网页预览范围"
            if algorithm not in ("CATMULL_CLARK", "SIMPLE"):
                return None, "细分曲面算法不支持混合预览"
            sizes = subdivide(sizes, level)
        if over_budget(sizes):
            return None, _OVER_BUDGET
    return sizes, None
