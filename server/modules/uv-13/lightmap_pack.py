"""UV-13: Blender 4.3.2 Lightmap Pack in an isolated native edit scene.

PREF_NEW_UVLAYER is not a destination selector: on an existing active
layer Blender adds an inactive copy of its input UVs, then packs the original.
"""
import bpy
import bmesh

CONTEXTS = ("SEL_FACES", "ALL_FACES")
MAX_NATIVE_UV_MAPS = 8
_FLAGS = (".pn.", ".vs.", ".es.")
_FIELDS = {"mode", "ids", "uvMap", "context", "packInOne", "newUvMap", "quality", "margin"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _options(data):
    _require(isinstance(data, dict) and set(data) == _FIELDS and data["mode"] == "f",
             "光照贴图打包参数无效，仅支持面选择模式")
    scope, share, create = data["context"], data["packInOne"], data["newUvMap"]
    quality, margin = data["quality"], data["margin"]
    _require(type(scope) is str and scope in CONTEXTS and type(share) is bool and type(create) is bool,
             "光照贴图打包选项无效")
    _require(type(quality) is int and 1 <= quality <= 48
             and type(margin) in (int, float) and 0.001 <= margin <= 1.0,
             "打包质量或边距超出 Blender 原生范围")
    return dict(PREF_CONTEXT=scope, PREF_PACK_IN_ONE=share, PREF_NEW_UVLAYER=create,
                PREF_BOX_DIV=quality, PREF_MARGIN_DIV=margin)


def lightmap_pack_block(obj, limit, *, uv_metadata, uv_tools):
    """Reason to disable the existing-map write; selection is validated on request."""
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层，请先新建"
    mesh = obj.data
    if (not obj.is_editable or not mesh.is_editable or mesh.users != 1
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or obj.hide_select or obj not in bpy.context.selectable_objects):
        return "当前网格不可写或为共享数据"
    if not mesh.polygons:
        return "至少需要一个原始网格面"
    if not uv_tools._shape_limit(mesh, limit):
        return "网格超过当前编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.data_type != "BOOLEAN" or attr.domain != domain):
            return "原生隐藏属性的类型或域无效"
    try:
        for name in info["maps"]:
            uv_tools._flag_attributes(mesh, name)
    except ValueError as error:
        return str(error)
    return None


def _scope(mesh, raw, limit, mode):
    selected_mode = mode == "SEL_FACES"
    _require(isinstance(raw, list) and len(raw) <= limit and (raw or not selected_mode)
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
             and len(set(raw)) == len(raw), "请选择不同的有效面")
    ids = tuple(sorted(raw))
    _require(all(not mesh.polygons[i].hide for i in ids), "选区包含隐藏面")
    packed = ids if selected_mode else tuple(range(len(mesh.polygons)))
    corners = set()
    for i in packed:
        face = mesh.polygons[i]
        loop_ids = tuple(face.loop_indices)
        _require(len(set(face.vertices)) == len(loop_ids) == len(face.vertices) >= 3
                 and all(0 <= j < len(mesh.loops) and j not in corners for j in loop_ids),
                 "原始网格的面或面角索引无效")
        corners.update(loop_ids)
    return ids, packed, corners


def _native(context, scene, probe, ids, opts, source):
    if probe.data.shape_keys is not None:
        probe.active_shape_key_index = source.active_shape_key_index
    layer = scene.view_layers[0]
    with context.temp_override(scene=scene, view_layer=layer, active_object=probe,
                               object=probe, area=None, region=None):
        try:
            _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                     "无法进入临时光照贴图编辑模式")
            bm = bmesh.from_edit_mesh(probe.data)
            bm.select_history.clear()
            for seq in (bm.faces, bm.edges, bm.verts):
                for element in seq:
                    element.select = False
            bm.faces.ensure_lookup_table()
            for i in ids:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            _require(tuple(sorted(f.index for f in bm.faces if f.select and not f.hide)) == ids,
                     "原生临时面选区与请求不一致")
            bmesh.update_edit_mesh(probe.data, loop_triangles=False, destructive=False)
            # The Python operator switches out of edit mode to read MeshPolygon
            # selection and uses objects_in_mode_unique_data from *before* that
            # switch. A temp scene alone leaves this context collection bound
            # to the real window, so override it explicitly with our sole copy.
            with context.temp_override(edit_object=probe, objects_in_mode_unique_data=[probe],
                                       objects_in_mode=[probe], selected_objects=[probe]):
                operator = bpy.ops.uv.lightmap_pack
                _require(operator.poll(), "当前 Blender 无法执行原生光照贴图打包")
                _require(operator(**opts) == {"FINISHED"}, "原生光照贴图打包未完成")
        finally:
            if probe.mode == "EDIT":
                _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                         "无法退出临时光照贴图编辑模式")


def _focus(mesh):
    active = mesh.attributes.active
    return active.name if active is not None else None


def _restore_focus(mesh, name):
    if _focus(mesh) != name:
        mesh.attributes.active = mesh.attributes.get(name) if name is not None else None
        _require(_focus(mesh) == name, "无法恢复原有活动网格属性，未写入")


def _restore_roles(mesh, roles):
    for index, (name, active, render, clone) in enumerate(roles):
        layer = mesh.uv_layers.get(name)
        _require(layer is not None, "无法恢复原有 UV 图层")
        if active and not layer.active:
            mesh.uv_layers.active_index = index
        if render and not layer.active_render:
            layer.active_render = True
        if clone and not layer.active_clone:
            layer.active_clone = True


def _discard_backup(mesh, schema, roles, focus, uv_tools):
    """Rollback only newly allocated layers; retain any dormant old flags."""
    existing = {name for name, *_ in schema}
    names = {name for name, *_ in roles}
    for name in [u.name for u in mesh.uv_layers if u.name not in names]:
        stashed = []
        try:
            # Blender also removes a deleted layer's pin/selection flags by name.
            for prefix in _FLAGS:
                flag = prefix + name
                if flag not in existing:
                    continue
                attr = mesh.attributes[flag]
                i = 0
                while mesh.attributes.get(f".web_uv13_rollback_{i}") is not None:
                    i += 1
                attr.name = f".web_uv13_rollback_{i}"
                stashed.append((flag, attr.name))
            mesh.uv_layers.remove(mesh.uv_layers[name])
        finally:
            for name, tmp in reversed(stashed):
                mesh.attributes[tmp].name = name
    _restore_roles(mesh, roles)
    _restore_focus(mesh, focus)
    _require(uv_tools._attribute_schema(mesh) == schema and uv_tools._signature(mesh)[-1] == roles,
             "光照贴图 UV 备份回滚不完整，未保存")


def _verify_backup(mesh, expected_name, before, schema, roles, uv_tools):
    layer = mesh.uv_layers.get(expected_name)
    _require(layer is not None and len(layer.uv) == len(before)
             and uv_tools._coordinates(layer) == before
             and uv_tools._signature(mesh)[-1] == (*roles, (expected_name, False, False, False)),
             "原生新 UV 图层不是未打包前 UV 的非活动副本")
    current_schema = uv_tools._attribute_schema(mesh)
    _require((expected_name, "CORNER", "FLOAT2") in current_schema
             and tuple(a for a in current_schema if a[0] != expected_name) == schema
             and all(mesh.attributes.get(prefix + expected_name) is None for prefix in _FLAGS),
             "原生新 UV 图层属性或标记冲突，未写入")


def lightmap_pack(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    """Pack one existing active UV layer with the native operator, copying only its scope."""
    opts = _options(data)
    _require(type(limit) is int and limit > 0 and type(preview) is bool, "预览或网格上限无效")
    block = lightmap_pack_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    _require(block is None, block or "当前网格不可写")
    mesh = obj.data
    name = data["uvMap"]
    _require(type(name) is str and mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    create = opts["PREF_NEW_UVLAYER"]
    if create:
        _require(len(mesh.uv_layers) < MAX_NATIVE_UV_MAPS, "每个网格最多可原生新建 8 个 UV 图层")
    ids, packed, selected = _scope(mesh, data["ids"], limit, opts["PREF_CONTEXT"])
    signature = uv_tools._signature(mesh)
    _require(all(uv_tools._coord_bounded(x) for co in signature[0] for x in co),
             "原始网格坐标含非有限值或超出范围")
    roles, schema = signature[-1], uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    focus = _focus(mesh)
    backup_name = None

    def solve(context, scene, probe, _faces, _method):
        nonlocal backup_name
        _native(context, scene, probe, ids, opts, obj)
        if create:
            temp = probe.data
            extras = [layer.name for layer in temp.uv_layers if layer.name not in {r[0] for r in roles}]
            _require(len(extras) == 1, "原生光照贴图未准确创建一个 UV 备份图层")
            backup_name = extras[0]
            # BMesh may add transient generic selection attributes on mode
            # switches, so validate topology, map roles and flags here, and
            # check source namespace collisions separately before copyback.
            current = uv_tools._attribute_schema(temp)
            _verify_backup(temp, backup_name, before,
                           tuple(a for a in current if a[0] != backup_name), roles, uv_tools)
            _require(mesh.attributes.get(backup_name) is None
                     and all(mesh.attributes.get(prefix + backup_name) is None for prefix in _FLAGS),
                     "原生 UV 备份图层名称或标记已被占用，未写入")
            temp.uv_layers.remove(temp.uv_layers[backup_name])

    after = uv_tools._solve_on_copy(mesh, name, packed, opts["PREF_CONTEXT"], signature, pins, solve)
    _require(len(after) == len(before), "原生 UV 角点数量变化，未写入")
    _require(all(before[i] == after[i] for i in range(len(before)) if i not in selected),
             "原生打包修改了未选 UV，未写入")
    changes = [(i, before[i], after[i]) for i in sorted(selected) if before[i] != after[i]]
    _require(obj.data == mesh and uv_tools._signature(mesh) == signature
             and uv_tools._attribute_schema(mesh) == schema and _focus(mesh) == focus
             and uv_tools._coordinates(uv_tools._uv_layer(mesh, name)) == before
             and uv_tools._pins(mesh, name) == pins, "源网格在原生打包期间发生变化")
    if not preview:
        try:
            # Native backs up the original input before writing packed coordinates.
            if backup_name is not None:
                new_layer = mesh.uv_layers.new(name=backup_name, do_init=True)
                _require(new_layer is not None and new_layer.name == backup_name,
                         "Blender 未使用原生 UV 备份图层名称，未写入")
                _verify_backup(mesh, backup_name, before, schema, roles, uv_tools)
                _restore_focus(mesh, focus)
            if changes:
                uv_tools._write_coordinates(mesh, uv_tools._writable_uv_attribute(mesh, name), changes)
        except Exception:
            if backup_name is not None:
                _discard_backup(mesh, schema, roles, focus, uv_tools)
            raise
    return {"uvMap": name, "context": data["context"], "packedFaces": len(packed),
            "selectedFaces": len(ids), "changedLoops": len(changes), "newUvMap": backup_name,
            "coordinates": [{"id": i, "uv": list(after[i])} for i in sorted(selected)],
            "preview": preview}
