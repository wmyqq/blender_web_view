"""Validate native Bevel modifier limit modes and the angle threshold."""
import math
from pathlib import Path
import struct
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "mod-05"))
try:
    from bevel import configure_bevel
finally:
    sys.path.pop(0)


def validate_bevel_limits(mod, patch, _base_patch=None, *, affect=None):
    if not patch.keys() <= {"limitMethod", "angleLimit"}:
        raise ValueError("倒角修改器属性无效")
    fields = {}
    method = mod.limit_method
    if "limitMethod" in patch:
        method = patch["limitMethod"]
        if not isinstance(method, str) or method not in {"NONE", "ANGLE", "WEIGHT"}:
            raise ValueError("只可设置无限制、角度或权重倒角")
        fields["limit_method"] = method
    if "angleLimit" in patch:
        value = patch["angleLimit"]
        if method != "ANGLE" or (affect if affect is not None else mod.affect) != "EDGES":
            raise ValueError("仅边倒角的角度限制方式可设置倒角角度")
        if type(value) not in (int, float) or not 0 <= value <= 180:
            raise ValueError("倒角角度必须在 0 到 180 度之间")
        # Blender stores this RNA property as a single-precision float in radians.
        # Canonicalize before comparing with the native value to reject no-op writes.
        fields["angle_limit"] = struct.unpack("f", struct.pack("f", math.radians(value)))[0]
    return fields


def configure_bevel_limit(obj, data):
    return configure_bevel(obj, data, validate_extensions=validate_bevel_limits)
