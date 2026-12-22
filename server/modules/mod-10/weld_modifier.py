"""Native Weld settings for one viewport-active modifier."""
import math

FIELDS = {"mode": "mode", "mergeThreshold": "merge_threshold", "showViewport": "show_viewport"}
MODES = ("ALL", "CONNECTED")


def weld_preview_block(obj, limit, *, target=None, patch=None, adding=False):
    patch = patch or {}
    active = [
        m.type for m in obj.modifiers
        if (patch.get("showViewport", m.show_viewport) if m == target else m.show_viewport)
    ]
    if adding:
        active.append("WELD")
    if "WELD" not in active:
        return None
    if active != ["WELD"]:
        return "暂不支持预览混合或多项焊接修改器"
    mesh = obj.data
    # The worker must also enforce the normal limits on the evaluated mesh.
    # Cap input loops independently to limit the native face-split work.
    if max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)) > limit:
        return "焊接网格超过网页编辑上限"
    return None


def configure_weld(obj, data, *, evaluate_limit=None):
    if not isinstance(data, dict):
        raise ValueError("焊接参数无效")
    if data == {"method": "add"}:
        if any(m.type == "WELD" for m in obj.modifiers):
            raise ValueError("已存在焊接修改器")
        if evaluate_limit is not None:
            reason = weld_preview_block(obj, evaluate_limit, adding=True)
            if reason:
                raise ValueError(reason)
        return obj.modifiers.new("Web Weld", "WELD")

    if set(data) != {"method", "modifier", "settings"} or data["method"] != "update":
        raise ValueError("焊接参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "WELD":
        raise ValueError("找不到指定的焊接修改器")
    if not isinstance(patch, dict) or not patch or not patch.keys() <= FIELDS.keys():
        raise ValueError("焊接属性无效")
    for key, value in patch.items():
        if key == "mode" and value not in MODES:
            raise ValueError("焊接模式无效")
        if key == "mergeThreshold" and (type(value) not in (int, float) or
                                         not 0 <= value <= 100 or not math.isfinite(value)):
            raise ValueError("焊接距离必须在 0 到 100 之间")
        if key == "showViewport" and type(value) is not bool:
            raise ValueError("视口开关须为布尔值")
    changed = {}
    for key, value in patch.items():
        field = FIELDS[key]
        existing = getattr(mod, field)
        if key == "mergeThreshold":
            if math.isclose(existing, value, rel_tol=5e-8, abs_tol=1e-12):
                continue
        elif existing == value:
            continue
        changed[field] = value
    if not changed:
        raise ValueError("焊接属性未变化")
    if evaluate_limit is not None:
        reason = weld_preview_block(obj, evaluate_limit, target=mod, patch=patch)
        if reason:
            raise ValueError(reason)
    for field, value in changed.items():
        setattr(mod, field, value)
    return mod
