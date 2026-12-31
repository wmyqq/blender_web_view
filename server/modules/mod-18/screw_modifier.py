"""Strict native Screw modifier settings for one viewport-active modifier."""
import math

FIELDS = {
    "angle": "angle",
    "screwOffset": "screw_offset",
    "steps": "steps",
    "renderSteps": "render_steps",
    "axis": "axis",
    "showViewport": "show_viewport",
}
AXES = ("X", "Y", "Z")
MAX_STEPS = 256


def screw_preview_block(obj, limit, *, target=None, patch=None, adding=False):
    patch = patch or {}
    active = [
        m.type
        for m in obj.modifiers
        if (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)
    ]
    if adding:
        active.append("SCREW")
    if "SCREW" not in active:
        return None
    if active != ["SCREW"]:
        return "暂不支持预览混合或多项螺旋修改器"
    mesh = obj.data
    if max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)) > limit:
        return "螺旋网格超过网页编辑上限"
    return None


def _number(value, *, low, high, label):
    if type(value) not in (int, float) or not math.isfinite(value) or not low <= value <= high:
        raise ValueError(label)
    return float(value)


def configure_screw(obj, data, *, evaluate_limit=None):
    if not isinstance(data, dict):
        raise ValueError("螺旋参数无效")
    if data == {"method": "add"}:
        if any(m.type == "SCREW" for m in obj.modifiers):
            raise ValueError("已存在螺旋修改器")
        if evaluate_limit is not None:
            reason = screw_preview_block(obj, evaluate_limit, adding=True)
            if reason:
                raise ValueError(reason)
        return obj.modifiers.new("Web Screw", "SCREW")

    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("螺旋参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "SCREW":
        raise ValueError("找不到指定的螺旋修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= FIELDS.keys():
        raise ValueError("螺旋属性无效")

    for key, value in patch.items():
        if key == "angle":
            _number(value, low=-2 * math.pi, high=2 * math.pi, label="螺旋角度必须在 -360 到 360 度之间")
        elif key == "screwOffset":
            _number(value, low=-1000, high=1000, label="螺旋偏移必须在 -1000 到 1000 之间")
        elif key in {"steps", "renderSteps"}:
            if type(value) is not int or not 1 <= value <= MAX_STEPS:
                raise ValueError("螺旋步数必须在 1 到 256 之间")
        elif key == "axis" and value not in AXES:
            raise ValueError("螺旋轴无效")
        elif key == "showViewport" and type(value) is not bool:
            raise ValueError("视口开关须为布尔值")

    changed = {}
    for key, value in patch.items():
        field = FIELDS[key]
        normalized = math.radians(value) if key == "angle" else value
        existing = getattr(mod, field)
        if key in {"angle", "screwOffset"}:
            if math.isclose(existing, normalized, rel_tol=5e-8, abs_tol=1e-12):
                continue
        elif existing == normalized:
            continue
        changed[field] = normalized

    if not changed:
        raise ValueError("螺旋属性未变化")
    if evaluate_limit is not None:
        reason = screw_preview_block(obj, evaluate_limit, target=mod, patch=patch)
        if reason:
            raise ValueError(reason)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
