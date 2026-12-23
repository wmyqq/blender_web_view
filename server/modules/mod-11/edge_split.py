"""Validated native Edge Split settings and conservative viewport limits."""
import math
import struct

FIELDS = {
    "angleDegrees": "split_angle",
    "useAngle": "use_edge_angle",
    "useSharp": "use_edge_sharp",
    "showViewport": "show_viewport",
}


def edge_split_preview_block(obj, limit, *, target=None, patch=None, adding=False):
    patch = patch or {}
    active = [m for m in obj.modifiers
              if (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)]
    kinds = [m.type for m in active] + (["EDGE_SPLIT"] if adding else [])
    if "EDGE_SPLIT" not in kinds:
        return None
    if kinds != ["EDGE_SPLIT"]:
        return "暂不支持预览混合或多项拆边修改器"
    mesh = obj.data
    v, e, p, loops = map(len, (mesh.vertices, mesh.edges, mesh.polygons, mesh.loops))
    active_split = adding or any((patch.get("useAngle", m.use_edge_angle) or
                                   patch.get("useSharp", m.use_edge_sharp))
                                  if m == target else (m.use_edge_angle or m.use_edge_sharp)
                                  for m in active)
    # Each face corner may need its own vertex/edge. Allow an extra
    # vertex per loose-edge endpoint as well (bound by all edges). The worker
    # must also recheck final evaluated counts.
    loose_upper = e if active_split else 0
    added = loops if active_split else 0
    if max(v + added + 2 * loose_upper, e + added, p) > limit or loops > limit * 4:
        return "拆边可能超过网页网格上限"
    return None


def configure_edge_split(obj, data, *, evaluate_limit=None):
    if not isinstance(data, dict):
        raise ValueError("拆边参数无效")
    if data == {"method": "add"}:
        if any(m.type == "EDGE_SPLIT" for m in obj.modifiers):
            raise ValueError("已存在拆边修改器")
        if evaluate_limit is not None:
            reason = edge_split_preview_block(obj, evaluate_limit, adding=True)
            if reason:
                raise ValueError(reason)
        return obj.modifiers.new("Web Edge Split", "EDGE_SPLIT")

    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("拆边参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "EDGE_SPLIT":
        raise ValueError("找不到指定的拆边修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= FIELDS.keys():
        raise ValueError("拆边属性无效")
    changed = {}
    for key, value in patch.items():
        if key == "angleDegrees":
            if type(value) not in (int, float) or not 0 <= value <= 180 or not math.isfinite(value):
                raise ValueError("拆边角度必须在 0 到 180 度之间")
            value = struct.unpack("f", struct.pack("f", math.radians(value)))[0]
        elif type(value) is not bool:
            raise ValueError("拆边开关须为布尔值")
        field = FIELDS[key]
        if getattr(mod, field) != value:
            changed[field] = value
    if not changed:
        raise ValueError("拆边属性未变化")
    if evaluate_limit is not None:
        reason = edge_split_preview_block(obj, evaluate_limit, target=mod, patch=patch)
        if reason:
            raise ValueError(reason)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
