"""Explicit native UV layer creation without editing pre-existing coordinates."""
import math

import bpy

MAX_UV_LAYERS = 8
_FLAG_PREFIXES = (".pn.", ".vs.", ".es.")
_METHODS = ("EMPTY", "COPY_ACTIVE")
_FIELDS = {"name", "method", "sourceMap"}
# ECMAScript String.trim edge characters, including BOM/FEFF.
_EDGE_SPACE = ("\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680"
               + "".join(map(chr, range(0x2000, 0x200B)))
               + "\u2028\u2029\u202f\u205f\u3000\ufeff")


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _exact_name(name):
    if (type(name) is not str or not name or len(name) > 63 or name != name.strip(_EDGE_SPACE)
            or name.startswith(_FLAG_PREFIXES)
            or any(ord(c) < 32 or 127 <= ord(c) <= 159 for c in name)):
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def uv_create_block(obj, limit, *, uv_metadata):
    """Cheap reason to block the create command; missing maps are not a blocker."""
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可新建 UV 图层的原始网格"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "新建 UV 图层仅支持可见、可选、单用户、无修改器、动画和形态键的本地网格"
    # Native view-layer selectability includes restrictions from ancestor collections
    # and still permits objects that have an unrestricted alternative collection path.
    if obj not in bpy.context.selectable_objects:
        return "当前视图层中的网格不可选；请解除对象或集合的禁选限制"
    if not mesh.polygons or len(mesh.loops) < 3:
        return "至少要有一个包含角点的面才能新建 UV 图层"
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过新建 UV 图层的编辑上限"
    if len(mesh.uv_layers) >= MAX_UV_LAYERS:
        return "每个网格最多可原生新建 8 个 UV 图层"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.domain != domain or attr.data_type != "BOOLEAN"
                                 or any(item.value for item in attr.data)):
            return "网格含隐藏元素；请先显示全部再新建 UV 图层"
    if mesh.uv_layers:
        info = uv_metadata(obj, limit * 4)
        if info["block"] is not None:
            return info["block"]
        for name in info["maps"]:
            if name.startswith(_FLAG_PREFIXES):
                return "现有 UV 图层占用了 Blender 内置 UV 标记名称"
            for prefix in _FLAG_PREFIXES:
                key = prefix + name
                attr = mesh.attributes.get(key)
                if attr is not None and (attr.name != key or attr.domain != "CORNER"
                                         or attr.data_type != "BOOLEAN"
                                         or len(attr.data) != len(mesh.loops)):
                    return "现有 UV 图层的原生标记属性冲突或无效"
    return None


def _schema(mesh):
    return tuple((item.name, item.domain, item.data_type) for item in mesh.attributes)


def _markers(mesh):
    return tuple((u.name, bool(u.active), bool(u.active_render), bool(u.active_clone))
                 for u in mesh.uv_layers)


def _attribute_focus(mesh):
    active = mesh.attributes.active
    return active.name if active is not None else None


def _restore_attribute_focus(mesh, name):
    # Native UV creation can insert a FLOAT2 array before the old generic
    # active attribute. The native index then points at a different name.
    if _attribute_focus(mesh) == name:
        return
    active = mesh.attributes.get(name) if name is not None else None
    _require(name is None or (active is not None and active.name == name),
             "无法恢复原有活动网格属性，未保存")
    mesh.attributes.active = active
    _require(_attribute_focus(mesh) == name, "Blender 未恢复原有活动网格属性，未保存")


def _coordinates(layer, count):
    _require(len(layer.uv) == count, "UV 图层的角点数据与网格不一致，未保存")
    return tuple(tuple(item.vector) for item in layer.uv)


def _allocate_layer(mesh, name, do_init):
    return mesh.uv_layers.new(name=name, do_init=do_init)


def _protecting_flag_owners(mesh, added_name, originals):
    stashed = []
    try:
        for prefix in _FLAG_PREFIXES:
            key = prefix + added_name
            if key not in originals:
                continue
            attr = mesh.attributes.get(key)
            _require(attr is not None, "回滚前已无法找到原有 UV 标记属性")
            i = len(stashed)
            while mesh.attributes.get(f".web_uv_rollback_{i}") is not None:
                i += 1
            temp = f".web_uv_rollback_{i}"
            attr.name = temp
            stashed.append((key, attr.name))
            _require(attr.name == temp, "无法隔离原有 UV 标记属性进行回滚")
        return stashed
    except Exception:
        _restore_flag_owners(mesh, stashed)
        raise


def _restore_flag_owners(mesh, stashed):
    for old, temp in reversed(stashed):
        if old != temp:
            attr = mesh.attributes.get(temp)
            _require(attr is not None and mesh.attributes.get(old) is None,
                     "无法恢复原有 UV 标记属性")
            attr.name = old
            _require(attr.name == old, "Blender 未恢复原有 UV 标记属性名称")


def _rollback(mesh, old_schema, old_markers, old_focus):
    old_names = {name for name, *_ in old_markers}
    originals = {name for name, *_ in old_schema}
    added = [layer.name for layer in mesh.uv_layers if layer.name not in old_names]
    for name in reversed(added):
        # Blender removes the associated flags when deleting a UV layer.
        # A surprising allocated name may collide with pre-existing dormant flags.
        stashed = _protecting_flag_owners(mesh, name, originals)
        try:
            mesh.uv_layers.remove(mesh.uv_layers[name])
        finally:
            _restore_flag_owners(mesh, stashed)
    for extra in [item.name for item in mesh.attributes if item.name not in originals]:
        attr = mesh.attributes.get(extra)
        if attr is not None:
            mesh.attributes.remove(attr)
    for index, (name, active, render, clone) in enumerate(old_markers):
        layer = mesh.uv_layers.get(name)
        _require(layer is not None, "无法恢复原有 UV 图层")
        if active:
            mesh.uv_layers.active_index = index
        if render and not layer.active_render:
            layer.active_render = True
        if clone and not layer.active_clone:
            layer.active_clone = True
    _restore_attribute_focus(mesh, old_focus)
    _require(_schema(mesh) == old_schema and _markers(mesh) == old_markers,
             "UV 图层回滚未能恢复原有结构，未保存")


def _apply_layer(mesh, name, copying, expected, *, recover):
    old_schema, old_markers, old_focus = _schema(mesh), _markers(mesh), _attribute_focus(mesh)
    loops = len(mesh.loops)
    try:
        actual = _allocate_layer(mesh, name, copying)
        _require(actual is not None and actual.name == name, "Blender 未使用指定 UV 图层名称，未保存")
        new = mesh.uv_layers.get(name)
        _require(new is not None and _coordinates(new, loops) == expected,
                 "Blender 未按指定方式初始化新 UV 图层，未保存")
        _require(_markers(mesh)[:-1] == old_markers
                 and tuple(item for item in _schema(mesh) if item[0] != name) == old_schema,
                 "新建后原有 UV 图层或属性结构改变，未保存")
        new_attr = mesh.attributes.get(name)
        _require(new_attr is not None and new_attr.domain == "CORNER" and new_attr.data_type == "FLOAT2"
                 and all(mesh.attributes.get(prefix + name) is None for prefix in _FLAG_PREFIXES),
                 "Blender 创建了非预期的 UV 属性，未保存")
        mesh.uv_layers.active_index = len(old_markers)
        _restore_attribute_focus(mesh, old_focus)
        new = mesh.uv_layers.get(name)
        _require(new is not None and new.active
                 and all(not row[1] and row[2:] == old[2:]
                         for row, old in zip(_markers(mesh)[:-1], old_markers))
                 and (new.active_render, new.active_clone) == ((False, False) if old_markers else (True, True)),
                 "活动或渲染 UV 图层标记未保持预期，未保存")
    except Exception:
        if recover:
            _rollback(mesh, old_schema, old_markers, old_focus)
        raise


def create_uv_layer(obj, data, limit, *, uv_metadata):
    """Create/activate an exact-name map, without changing old map coordinates or render flags."""
    _require(isinstance(data, dict) and set(data) == _FIELDS and data["method"] in _METHODS,
             "新建 UV 图层参数无效")
    name, method, source_name = data["name"], data["method"], data["sourceMap"]
    _require(_exact_name(name), "UV 图层名称无效（1 至 63 UTF-8 字节，不可使用保留前缀）")
    block = uv_create_block(obj, limit, uv_metadata=uv_metadata)
    _require(block is None, block)
    mesh = obj.data
    _require(not any(e.hide for seq in (mesh.vertices, mesh.edges, mesh.polygons) for e in seq),
             "网格含隐藏元素；请先显示全部再新建 UV 图层")
    _require(mesh.attributes.get(name) is None
             and all(mesh.attributes.get(prefix + name) is None for prefix in _FLAG_PREFIXES),
             "UV 图层名或内置标记名称已被占用，未新建")

    copying = method == "COPY_ACTIVE"
    loops = len(mesh.loops)
    if copying:
        active = mesh.uv_layers.active
        _require(type(source_name) is str and active is not None and source_name == active.name,
                 "复制时必须指定当前活动 UV 图层的原名")
        expected = _coordinates(active, loops)
        _require(all(math.isfinite(coord) for uv in expected for coord in uv),
                 "当前活动 UV 图层含非有限坐标，未复制")
    else:
        _require(source_name is None, "零初始化不能指定 UV 来源图层")
        expected = ((0.0, 0.0),) * loops

    # Isolate native allocation/metadata validation before touching the source.
    # COPY's scratch data can be implicitly shared, but native New never writes
    # pre-existing UV coordinates and this operation does not use UV RNA setters.
    scratch = mesh.copy()
    try:
        _apply_layer(scratch, name, copying, expected, recover=False)
    finally:
        bpy.data.meshes.remove(scratch)
    _apply_layer(mesh, name, copying, expected, recover=True)
    return {"uvMap": name, "method": method, "sourceMap": source_name}
