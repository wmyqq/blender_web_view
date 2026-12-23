"""Configure one native object-mode Bevel modifier without baking its mesh."""
import math

_FIELDS = {
    "width": "width",
    "segments": "segments",
    "clampOverlap": "use_clamp_overlap",
    "showViewport": "show_viewport",
}


def configure_bevel(obj, data, *, validate_limits=None):
    if not isinstance(data, dict):
        raise ValueError("倒角修改器参数无效")
    if data.get("method") == "add":
        if set(data) != {"method"}:
            raise ValueError("添加倒角修改器时使用原生默认值")
        if sum(m.type == "BEVEL" for m in obj.modifiers) >= 2:
            raise ValueError("最多添加两个倒角修改器")
        return obj.modifiers.new("Web Bevel", "BEVEL")
    if data.get("method") != "update" or set(data) != {"method", "modifier", "settings"}:
        raise ValueError("倒角修改器参数无效")
    name, patch = data["modifier"], data["settings"]
    mod = obj.modifiers.get(name) if isinstance(name, str) else None
    if mod is None or mod.type != "BEVEL":
        raise ValueError("找不到指定的倒角修改器")
    if not isinstance(patch, dict) or not patch:
        raise ValueError("倒角修改器属性无效")
    limit_patch = {key: value for key, value in patch.items() if key not in _FIELDS}
    if limit_patch and validate_limits is None:
        raise ValueError("倒角修改器属性无效")
    native_limits = validate_limits(mod, limit_patch) if limit_patch else {}
    fields={**_FIELDS,"width":"width_pct" if mod.offset_type=="PERCENT" else "width"}
    native_patch = {}
    changed = False
    for key, value in patch.items():
        if key in limit_patch:
            continue
        if key == "width":
            # Native PERCENT mode uses percentage points, not object units.
            cap = 100 if mod.offset_type == "PERCENT" else 1000
            if type(value) not in (int, float) or not 0 <= value <= cap:
                raise ValueError("倒角宽度超出范围")
        elif key == "segments":
            if type(value) is not int or not 1 <= value <= 12:
                raise ValueError("倒角段数须为 1 至 12 的整数")
        elif type(value) is not bool:
            raise ValueError("倒角修改器开关须为布尔值")
        field = fields[key]
        old = getattr(mod, field)
        changed |= (not math.isclose(old, value, rel_tol=1e-7) if key == "width" else old != value)
        native_patch[field] = value
    changed_limits = {field: value for field, value in native_limits.items()
                      if getattr(mod, field) != value}
    if not changed and not changed_limits:
        raise ValueError("倒角修改器属性未变化")
    native_patch.update(changed_limits)
    for field, value in native_patch.items():
        setattr(mod, field, value)
    return mod
