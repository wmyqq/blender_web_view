"""Set native Bevel modifier scope and amount interpretation without baking."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "mod-13"))
try:
    from bevel_limit import configure_bevel, validate_bevel_limits
finally:
    sys.path.pop(0)

_AFFECT = {"EDGES", "VERTICES"}
_OFFSETS = {"OFFSET", "WIDTH", "DEPTH", "PERCENT", "ABSOLUTE"}


def validate_bevel_scope(mod, patch, base_patch):
    fields = {}
    affect = mod.affect
    if "affect" in patch:
        affect = patch["affect"]
        if not isinstance(affect, str) or affect not in _AFFECT:
            raise ValueError("倒角范围仅支持边或顶点")
        fields["affect"] = affect
    if "offsetType" in patch:
        offset = patch["offsetType"]
        if not isinstance(offset, str) or offset not in _OFFSETS:
            raise ValueError("倒角测量方式无效")
        if (offset == "PERCENT") != (mod.offset_type == "PERCENT") and "width" not in base_patch:
            raise ValueError("在百分比和距离之间切换倒角测量方式时须同时填写新幅度")
        fields["offset_type"] = offset
    limit_patch = {key: value for key, value in patch.items() if key not in {"affect", "offsetType"}}
    fields.update(validate_bevel_limits(mod, limit_patch, affect=affect))
    return fields


def configure_bevel_scope(obj, data):
    return configure_bevel(obj, data, validate_extensions=validate_bevel_scope)
