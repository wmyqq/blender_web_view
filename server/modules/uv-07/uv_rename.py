"""Native: exact-name, native rename of an existing editable UV map."""
from array import array

import bpy


_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")
_FIELDS = {"uvMap", "newName"}
# Match UV-03 and ECMAScript String.trim. Nothing is silently trimmed.
_EDGE_SPACE = ("\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680"
               + "".join(map(chr, range(0x2000, 0x200B)))
               + "\u2028\u2029\u202f\u205f\u3000\ufeff")


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _existing_name(name):
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _new_name(name):
    return (_existing_name(name) and name == name.strip(_EDGE_SPACE)
            and not name.startswith(_FLAG_PREFIXES)
            and all(ord(c) >= 32 and not 127 <= ord(c) <= 159 for c in name))


def _block(obj, limit, info):
    if info["block"] is not None:
        return info["block"]
    if not info["maps"]:
        return "网格没有已有的 UV 图层可重命名"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "重命名 UV 仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if any(mat is not None for mat in mesh.materials) or any(slot.material is not None for slot in obj.material_slots):
        return "有已绑定材质的网格暂不支持重命名 UV 图层，避免使材质引用失效"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个包含角点的面才能重命名 UV 图层"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过重命名 UV 图层的编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        flag = mesh.attributes.get(name)
        if flag is not None and (flag.domain != domain or flag.data_type != "BOOLEAN"
                                 or any(item.value for item in flag.data)):
            return "网格含隐藏元素；请先显示全部再重命名 UV 图层"
    return None


def uv_rename_block(obj, limit, *, uv_metadata):
    """General eligibility; no UV coordinates, flag getters or project reference scan."""
    return _block(obj, limit, uv_metadata(obj, limit * 4))


def _check_direct_users(obj, mesh):
    # The native setter does not update string references. A Data Transfer
    # modifier or a geometry-node Object Info can point at this object.
    # Direct references are observable here; do not claim a global dependency
    # proof (e.g. indirect Collection Info and external tools are not scanned).
    users = bpy.data.user_map(subset={obj, mesh})
    _require(mesh in users and obj in users
             and users[mesh] == {obj}
             and all(isinstance(owner, (bpy.types.Collection, bpy.types.Scene)) for owner in users[obj]),
             "网格或对象被其他数据直接引用；本操作不会迁移 UV 名称引用，未重命名")


def _data(mesh, name, *, uv_map):
    attr = mesh.attributes.get(name)
    if attr is None and not uv_map:
        return None
    _require(attr is not None and attr.name == name and attr.domain == "CORNER"
             and attr.data_type == ("FLOAT2" if uv_map else "BOOLEAN")
             and len(attr.data) == len(mesh.loops),
             "原生 UV 角点属性或固定/选择标记的名称、类型或域无效，未重命名")
    return attr.data


def _values(mesh, name):
    # Ordinary typed properties are read-only here. Do not evaluate the
    # MeshUVLoopLayer.pin/vertex_selection/edge_selection lazy flag getters.
    values = array("f")
    for item in _data(mesh, name, uv_map=True):
        values.extend(item.vector)
    flags = []
    for prefix in _FLAG_PREFIXES:
        items = _data(mesh, prefix + name, uv_map=False)
        flags.append(bytes(item.value for item in items) if items is not None else None)
    return values.tobytes(), tuple(flags)


def _meta(mesh):
    attrs = mesh.attributes
    colors = mesh.color_attributes
    generic = attrs.active
    active_color = colors.active_color
    return (
        tuple((item.name, item.domain, item.data_type) for item in attrs),
        tuple((u.name, bool(u.active), bool(u.active_render), bool(u.active_clone)) for u in mesh.uv_layers),
        mesh.uv_layers.active_index,
        (generic.name if generic is not None else None, attrs.active_index),
        (active_color.name if active_color is not None else None,
         colors.active_color_index, colors.render_color_index, colors.default_color_name),
    )


def _expected(meta, old, new):
    schema, roles, edit_index, (generic, generic_index), color = meta
    names = {old: new, **{prefix+old: prefix+new for prefix in _FLAG_PREFIXES}}
    return (
        tuple((names.get(name, name), domain, typ) for name, domain, typ in schema),
        tuple((new if name == old else name, active, render, clone) for name, active, render, clone in roles),
        edit_index, (names.get(generic, generic), generic_index), color,
    )


def _set_native_name(mesh, old, new):
    layer = mesh.uv_layers.get(old)
    _require(layer is not None and layer.name == old, "指定的原始 UV 图层已不存在")
    layer.name = new


def _verify(mesh, name, meta, values):
    _require(_meta(mesh) == meta and _values(mesh, name) == values,
             "原生重命名改变了其他属性、UV 标记或坐标，未保存")


def rename_uv_layer(obj, data, limit, *, uv_metadata):
    """Rename one existing exact layer, keeping native edit/render/clone identities."""
    _require(isinstance(data, dict) and set(data) == _FIELDS and _existing_name(data["uvMap"]),
             "重命名 UV 图层参数无效")
    old, new = data["uvMap"], data["newName"]
    _require(_new_name(new), "UV 图层新名称无效（1 至 63 UTF-8 字节，不可使用保留前缀）")
    _require(old != new, "UV 新名称与原名称相同，未重命名")
    info = uv_metadata(obj, limit * 4)
    block = _block(obj, limit, info)
    _require(block is None, block)
    mesh = obj.data
    _require(old in info["maps"] and old in mesh.uv_layers, "指定的原始 UV 图层已不存在")
    _require(not old.startswith(_FLAG_PREFIXES), "原 UV 图层使用了保留的 Blender UV 标记前缀")
    _require(mesh.attributes.get(new) is None and
             all(mesh.attributes.get(prefix + new) is None for prefix in _FLAG_PREFIXES),
             "UV 新名称或其内置标记名称已被占用，未重命名")
    _check_direct_users(obj, mesh)
    # Validate only exact source and destination companions. The native rename
    # touches those names and no other map, but doesn't check old flag type.
    meta, values = _meta(mesh), _values(mesh, old)
    expected = _expected(meta, old, new)

    # Let Blender try its native rename on independent CustomData headers.
    # Only names are written, not implicitly shared attribute value buffers.
    scratch = mesh.copy()
    try:
        _set_native_name(scratch, old, new)
        _verify(scratch, new, expected, values)
    finally:
        bpy.data.meshes.remove(scratch)
    _verify(mesh, old, meta, values)

    try:
        _set_native_name(mesh, old, new)
        _verify(mesh, new, expected, values)
    except Exception:
        # Reverse only a known, complete rename. For an unknown abnormal
        # result the caller must not save and must reload its authoritative
        # archive; never try to repair arbitrary attributes by guessing.
        if _meta(mesh) == expected:
            mesh.uv_layers[new].name = old
        _verify(mesh, old, meta, values)
        raise
    return {"uvMap": old, "newName": new}
