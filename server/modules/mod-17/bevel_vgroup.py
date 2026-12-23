"""Bind a native Bevel to an existing, bounded vertex group without editing weights."""


def _exact_name(name):
    if type(name) is not str or not name or len(name) > 63 or "\x00" in name:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def validate_bevel_vgroup(obj, mod, patch, base_patch, limit, *, validate_old, group_state):
    desired = patch.get("limitMethod", mod.limit_method)
    vgroup_switch = patch.get("limitMethod") == "VGROUP"
    binding = "vertexGroup" in patch
    name = patch.get("vertexGroup")
    if vgroup_switch and not binding:
        raise ValueError("切换到顶点组限制时须同时指定顶点组")
    if binding and desired != "VGROUP":
        raise ValueError("仅顶点组限制可绑定倒角顶点组")
    if desired == "VGROUP" and "angleLimit" in patch:
        raise ValueError("顶点组限制不能设置倒角角度")
    if binding and not _exact_name(name):
        raise ValueError("倒角顶点组名称无效")

    # Keep the previous profile/scope/angle chain authoritative for all old keys.
    prior_patch = {k: v for k, v in patch.items()
                   if k != "vertexGroup" and not (k == "limitMethod" and vgroup_switch)}
    fields = validate_old(mod, prior_patch, base_patch)
    if not binding:
        return fields
    # Binding (not ordinary legacy edits) shares exactly MESH-20's bounds/eligibility.
    state = group_state(obj, limit)
    if state["block"] is not None:
        raise ValueError(state["block"])
    if not any(row["name"] == name for row in state["groups"]):
        raise ValueError("找不到指定的倒角顶点组")
    # No lock filtering: group weights are not changed. No membership edits or copy.
    return {**fields, **({"limit_method": "VGROUP"} if vgroup_switch else {}),
            "vertex_group": name}


def configure_bevel_vgroup(obj, data, limit, *, configure_base, validate_old, group_state):
    """Keep MOD-05 as the sole writer after MOD-15 and group preflight."""
    def validate(mod, patch, base_patch):
        return validate_bevel_vgroup(
            obj, mod, patch, base_patch, limit, validate_old=validate_old, group_state=group_state)
    return configure_base(obj, data, validate_extensions=validate)
