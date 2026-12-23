"""Configure one native object-mode Bevel modifier without baking its mesh."""
import math
import struct

_FIELDS = {
    "width": "width",
    "segments": "segments",
    "clampOverlap": "use_clamp_overlap",
    "showViewport": "show_viewport",
}


def configure_bevel(obj, data, *, validate_extensions=None):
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
    base_patch = {key: value for key, value in patch.items() if key in _FIELDS}
    extension_patch = {key: value for key, value in patch.items() if key not in _FIELDS}
    if extension_patch and validate_extensions is None:
        raise ValueError("倒角修改器属性无效")
    extensions = validate_extensions(mod, extension_patch, base_patch) if extension_patch else {}
    percent = extensions.get("offset_type", mod.offset_type) == "PERCENT"
    fields = {**_FIELDS, "width": "width_pct" if percent else "width"}
    native_patch = {}
    changed = False
    for key, value in base_patch.items():
        if key == "width":
            # Native PERCENT mode uses percentage points, not object units.
            cap = 100 if percent else 1000
            if type(value) not in (int, float) or not 0 <= value <= cap:
                raise ValueError("倒角宽度超出范围")
        elif key == "segments":
            if type(value) is not int or not 1 <= value <= 12:
                raise ValueError("倒角段数须为 1 至 12 的整数")
        elif type(value) is not bool:
            raise ValueError("倒角修改器开关须为布尔值")
        field = fields[key]
        old = getattr(mod, field)
        if key == "width":
            # An amount that rounds to the same RNA float is not a new revision.
            canonical = struct.unpack("f", struct.pack("f", value))[0]
            changed |= old != canonical and not math.isclose(old, value, rel_tol=1e-7)
        else:
            changed |= old != value
        native_patch[field] = value
    changed_extensions = {field: value for field, value in extensions.items()
                          if getattr(mod, field) != value}
    if not changed and not changed_extensions:
        raise ValueError("倒角修改器属性未变化")
    # Affect and amount type are established before setting dependent fields.
    # No Blender property is touched until the entire patch is validated.
    for field, value in {**changed_extensions, **native_patch}.items():
        setattr(mod, field, value)
    return mod
