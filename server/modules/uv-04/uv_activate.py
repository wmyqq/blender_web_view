"""Switch only the native active edit UV map, never edit UV data."""
import bpy

_FIELDS = {"uvMap", "fromMap"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _exact_name(name):
    # Existing names are compared as stored, including boundary whitespace.
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _edit_block(obj, limit, info):
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "没有原生活动 UV 图层可切换"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or obj not in bpy.context.selectable_objects
            or not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "切换活动 UV 仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个包含角点的面才能切换活动 UV 图层"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过切换活动 UV 图层的编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.domain != domain or attr.data_type != "BOOLEAN"
                                 or any(item.value for item in attr.data)):
            return "网格含隐藏元素；请先显示全部再切换活动 UV"
    return None


def uv_activate_block(obj, limit, *, uv_metadata):
    """Only metadata eligibility, no UV coordinate or private UV flag access."""
    info = uv_metadata(obj, limit * 4)
    return _edit_block(obj, limit, info)


def uv_layer_roles(obj, limit, *, uv_metadata):
    """Read native render and clone names separately from the edit-map metadata."""
    unavailable = {"render": None, "clone": None}
    info = uv_metadata(obj, limit * 4)
    maps = info["maps"]
    if info["block"] is not None or not isinstance(maps, (list, tuple)) or not maps:
        return unavailable
    names = tuple(maps)
    if not all(_exact_name(name) for name in names) or len(set(names)) != len(names):
        return unavailable
    layers = obj.data.uv_layers
    if len(layers) != len(names):
        return unavailable
    render = []
    clone = []
    for expected, layer in zip(names, layers):
        if layer.name != expected:
            return unavailable
        if layer.active_render:
            render.append(expected)
        if layer.active_clone:
            clone.append(expected)
    if len(render) > 1 or len(clone) > 1:
        return unavailable
    return {"render": render[0] if render else None, "clone": clone[0] if clone else None}


def _layer_roles(mesh):
    return tuple((u.name, bool(u.active), bool(u.active_render), bool(u.active_clone))
                 for u in mesh.uv_layers)


def _other_focus(mesh):
    attributes = mesh.attributes
    active = attributes.active
    colors = mesh.color_attributes
    active_color = colors.active_color
    return (active.name if active is not None else None,
            attributes.active_index,
            active_color.name if active_color is not None else None,
            colors.active_color_index, colors.render_color_index, colors.default_color_name)


def _schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def _set_active_index(mesh, index):
    mesh.uv_layers.active_index = index


def activate_uv_layer(obj, data, limit, *, uv_metadata):
    """Change only native UV edit focus with a stale-name guard."""
    _require(isinstance(data, dict) and set(data) == _FIELDS
             and _exact_name(data["uvMap"]) and _exact_name(data["fromMap"]),
             "切换活动 UV 参数无效")
    info = uv_metadata(obj, limit * 4)
    block = _edit_block(obj, limit, info)
    _require(block is None, block)
    mesh = obj.data
    _require(not any(e.hide for seq in (mesh.vertices, mesh.edges, mesh.polygons) for e in seq),
             "网格含隐藏元素；请先显示全部再切换活动 UV")
    uv_map, from_map = data["uvMap"], data["fromMap"]
    old_roles = _layer_roles(mesh)
    old_index = mesh.uv_layers.active_index
    names = tuple(row[0] for row in old_roles)
    active = mesh.uv_layers.active
    _require(active is not None and active.name == from_map == info["active"]
             and names == tuple(info["maps"]) and 0 <= old_index < len(names)
             and names[old_index] == from_map,
             "原生活动 UV 图层已变化，未写入")
    _require(uv_map in names, "找不到指定 UV 图层")
    _require(uv_map != from_map, "该 UV 图层已是原生活动图层，未写入")
    index = names.index(uv_map)
    new_roles = tuple((name, i == index, render, clone)
                      for i, (name, _, render, clone) in enumerate(old_roles))
    old_focus, old_schema = _other_focus(mesh), _schema(mesh)
    try:
        # No native operators, no mode or selection changes, no UV flag access.
        _set_active_index(mesh, index)
        _require(mesh.uv_layers.active_index == index and _layer_roles(mesh) == new_roles
                 and _other_focus(mesh) == old_focus and _schema(mesh) == old_schema,
                 "Blender 未能仅切换活动 UV 图层，未保存")
    except Exception:
        if mesh.uv_layers.active_index != old_index:
            mesh.uv_layers.active_index = old_index
        _require(mesh.uv_layers.active_index == old_index and _layer_roles(mesh) == old_roles
                 and _other_focus(mesh) == old_focus and _schema(mesh) == old_schema,
                 "活动 UV 图层回滚未能恢复原有状态，未保存")
        raise
    return {"uvMap": uv_map, "fromMap": from_map}
