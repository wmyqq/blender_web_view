"""Configure a Bevel's native profile and shading without baking it."""
from pathlib import Path
import struct
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "mod-14"))
try:
    from bevel_scope import configure_bevel, validate_bevel_scope
finally:
    sys.path.pop(0)

_SHADING = {
    "hardenNormals": "harden_normals",
    "markSeam": "mark_seam",
    "markSharp": "mark_sharp",
}
_FIELDS = {"profile", *_SHADING}


def validate_bevel_profile(mod, patch, base_patch):
    scope_patch = {key: value for key, value in patch.items() if key not in _FIELDS}
    fields = validate_bevel_scope(mod, scope_patch, base_patch)
    if "profile" in patch:
        value = patch["profile"]
        if mod.profile_type != "SUPERELLIPSE":
            raise ValueError("仅超椭圆倒角可设置轮廓，已导入的自定义曲线保持不变")
        if type(value) not in (int, float) or not 0 <= value <= 1:
            raise ValueError("倒角轮廓须在 0 至 1 之间")
        # Compare and write using the native RNA float precision.
        fields["profile"] = struct.unpack("f", struct.pack("f", value))[0]
    affect = fields.get("affect", mod.affect)
    for key, field in _SHADING.items():
        if key not in patch:
            continue
        if key != "hardenNormals" and affect != "EDGES":
            raise ValueError("仅边倒角可设置接缝与锐边标记")
        if type(patch[key]) is not bool:
            raise ValueError("倒角着色开关须为布尔值")
        fields[field] = patch[key]
    return fields


def configure_bevel_profile(obj, data):
    return configure_bevel(obj, data, validate_extensions=validate_bevel_profile)
