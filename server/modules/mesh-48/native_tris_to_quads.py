"""MESH-48: Blender-native Tris to Quads on the explicitly selected faces.

Preview is isolated in a disposable scene. Commit must be called from CORE's
existing archive/rollback transaction using an internally issued receipt.
"""
from hashlib import sha256
from math import isfinite, pi

import bmesh
import bpy

ANGL = {"faceThreshold": "face_threshold", "shapeThreshold": "shape_threshold"}
FLAGS = ("uvs", "vcols", "seam", "sharp", "materials")
PARAMS = (*ANGL, *FLAGS)
FACE_MODE = (False, False, True)
DOMAINS = ("v", "e", "f")
ATTR_FIELD = {
    "BOOLEAN": "value", "INT": "value", "INT8": "value", "FLOAT": "value",
    "FLOAT_VECTOR": "vector", "FLOAT2": "vector", "FLOAT_COLOR": "color",
    "BYTE_COLOR": "color_srgb", "INT32_2D": "value", "INT16_2D": "value",
    "STRING": "value", "QUATERNION": "value", "FLOAT4X4": "value",
}
INTERNAL = {
    "position", ".edge_verts", ".corner_vert", ".corner_edge", "material_index",
    ".select_vert", ".select_edge", ".select_poly", ".hide_vert", ".hide_edge",
    ".hide_poly", ".uv_seam", "uv_seam", "sharp_edge", "sharp_face",
    ".uv_select_vert", ".uv_select_edge", ".uv_select_face",
}


def _need(ok, what):
    if not ok:
        raise ValueError("三角面转四边面：" + what)


def _groups(mesh):
    return mesh.vertices, mesh.edges, mesh.polygons


def _cycle(ids):
    row = tuple(ids)
    at = row.index(min(row))
    return row[at:] + row[:at]


def _extent(mesh, limit):
    counts = tuple(map(len, _groups(mesh)))
    _need(max(counts) <= limit and len(mesh.loops) <= 4 * limit,
          "原始网格超出编辑预算")
    return counts


def _schema(mesh):
    _need(sum(len(a.data) for a in mesh.attributes) <= 2_000_000,
          "原始网格属性超出编辑预算")
    # Accessing UV pin/selection APIs can materialize all-false internal
    # flags, and Blender may omit those after a native Edit Mode round trip.
    # Treat only known, empty optional UV flags as equivalent to absence.
    optional = {prefix+u.name for u in mesh.uv_layers for prefix in (".pn.", ".vs.", ".es.")}
    result = {a.name: (a.domain, a.data_type) for a in mesh.attributes if a.name not in INTERNAL
              and not (a.name in optional and a.domain == "CORNER" and a.data_type == "BOOLEAN"
                       and not any(x.value for x in a.data))}
    _need(all(k in ATTR_FIELD for _, k in result.values()), "存在无法核验的原生属性")
    return result


def _local(data):
    return (data.library is None and data.override_library is None and data.is_editable
            and not data.is_evaluated and not data.is_runtime_data and not data.is_missing)


def _source(obj, *, editable, selectable, limit):
    _need(type(limit) is int and limit > 0, "编辑预算无效")
    _need(obj is not None and obj.type == "MESH" and bpy.context.mode == "OBJECT"
          and obj.mode == "OBJECT" and not obj.data.is_editmode, "需要原始网格")
    mesh = obj.data
    _need(_local(obj) and _local(mesh) and obj.visible_get() and not obj.hide_select
          and selectable and mesh.users - int(mesh.use_fake_user) == 1
          and (editable(obj) or mesh.use_fake_user), "需要可见、可写、独占的本地网格")
    _need(mesh.shape_keys is None, "有形态键的网格需要独立的拓扑迁移")
    _need(not any(getattr(mesh, "use_mirror_" + axis, False) for axis in ("x", "y", "z", "topology"))
          and not any(getattr(obj, "use_mesh_mirror_" + axis, False) for axis in ("x", "y", "z")),
          "请关闭原生编辑对称；镜像修改器可以保留")
    _extent(mesh, limit)
    _schema(mesh)
    return mesh


def tris_to_quads_state(obj, *, editable, selectable, limit):
    try:
        mesh = _source(obj, editable=editable, selectable=selectable, limit=limit)
        _need(any(len(f.vertices) == 3 and not f.hide for f in mesh.polygons),
              "没有可见的三角面")
    except ValueError as exc:
        return str(exc)
    return None


def _request(mesh, data, write):
    fields = {"mode", "ids", *PARAMS}
    if write:
        fields |= {"confirm", "expected"}
    _need(type(data) is dict and data.keys() == fields and data["mode"] == "f",
          "需要完整的面选择参数")
    if write:
        _need(data["confirm"] is True and type(data["expected"]) is dict, "必须确认原生预览")
    ids = data["ids"]
    faces = mesh.polygons
    _need(type(ids) is list and 2 <= len(ids) <= len(faces)
          and all(type(i) is int and 0 <= i < len(faces) for i in ids)
          and len(set(ids)) == len(ids), "面选择重复、过少或已失效")
    _need(all(not faces[i].hide for i in ids)
          and sum(len(faces[i].vertices) == 3 for i in ids) >= 2,
          "至少需要两个可见的所选三角面")
    kw = {}
    for field, native in ANGL.items():
        x = data[field]
        _need(type(x) in (float, int) and 0 <= x <= pi, "无效的原生角度阈值：" + field)
        kw[native] = x
    for field in FLAGS:
        _need(type(data[field]) is bool, "比较开关必须为布尔值：" + field)
        kw[field] = data[field]
    props = bpy.ops.mesh.tris_convert_to_quads.get_rna_type().properties
    _need(all(props.get(k) is not None for k in kw), "当前 Blender 缺少所需原生参数")
    return sorted(ids), kw


def _topology(mesh):
    points = tuple(tuple(v.co) for v in mesh.vertices)
    edges = tuple(tuple(e.vertices) for e in mesh.edges)
    faces = tuple(tuple(f.vertices) for f in mesh.polygons)
    _need(all(isfinite(c) for v in points for c in v), "存在非有限顶点坐标")
    return points, edges, faces


def _mesh_flags(mesh, key):
    return {k: [i for i, item in enumerate(group) if getattr(item, key)]
            for k, group in zip(DOMAINS, _groups(mesh))}


def _roles(obj):
    mesh = obj.data
    colors = mesh.color_attributes
    color_i = colors.render_color_index
    return (mesh.attributes.active.name if mesh.attributes.active else None,
            colors.active_color.name if colors.active_color else None,
            colors[color_i].name if 0 <= color_i < len(colors) else None,
            colors.default_color_name, mesh.uv_layers.active_index,
            tuple((u.name, u.active_render, u.active_clone) for u in mesh.uv_layers),
            tuple((s.link, s.material.name_full if s.material else None) for s in obj.material_slots),
            obj.active_material_index, tuple((g.name, g.lock_weight) for g in obj.vertex_groups),
            obj.vertex_groups.active_index, mesh.has_custom_normals, len(mesh.skin_vertices))


def _restore_roles(obj, old):
    m, now = obj.data, _roles(obj)
    attributes, colors, uv = m.attributes, m.color_attributes, m.uv_layers
    if old[0] != now[0]:
        if old[0] is None:
            attributes.active_index = -1
        else:
            _need(attributes.get(old[0]) is not None, "活动原生属性丢失")
            attributes.active = attributes[old[0]]
    if old[1] != now[1]:
        _need(old[1] is None or colors.get(old[1]) is not None, "活动颜色属性丢失")
        colors.active_color = colors.get(old[1]) if old[1] is not None else None
    if old[2] != now[2]:
        colors.render_color_index = colors.find(old[2]) if old[2] is not None else -1
    if old[3] != now[3]:
        colors.default_color_name = old[3]
    if old[4] != now[4]:
        uv.active_index = old[4]
    if old[5] != now[5]:
        _need(tuple(u.name for u in uv) == tuple(r[0] for r in old[5]), "原生 UV 图层丢失或改变顺序")
        for name, render, clone in old[5]:
            if render:
                uv[name].active_render = True
            if clone:
                uv[name].active_clone = True
    _need(_roles(obj) == old, "原生操作改变了属性角色、材质槽或顶点组")


def _frozen(x):
    if type(x) in (int, bool, str, bytes):
        return x
    if type(x) is float:
        _need(isfinite(x), "网格属性含非有限值")
        return x
    return tuple(_frozen(v) for v in x)


def _digest(obj, topology):
    m, out = obj.data, sha256()

    def add(x):
        out.update(repr(x).encode("utf-8"))
        out.update(b"\0")

    add(topology)
    add(_roles(obj))
    add(_mesh_flags(m, "select"))
    add(_mesh_flags(m, "hide"))
    add(tuple((e.use_seam, e.use_edge_sharp) for e in m.edges))
    add(tuple((f.material_index, f.use_smooth) for f in m.polygons))
    for name, (domain, kind) in sorted(_schema(m).items()):
        add((name, domain, kind))
        for value in m.attributes[name].data:
            field = ATTR_FIELD[kind]
            _need(hasattr(value, field), "无法核验原生属性 " + name)
            add(_frozen(getattr(value, field)))
    for v in m.vertices:
        add(tuple((g.group, _frozen(g.weight)) for g in v.groups))
    for layer in m.skin_vertices:
        add((layer.name, tuple((_frozen(v.radius), v.use_root, v.use_loose) for v in layer.data)))
    if m.has_custom_normals:
        add(tuple(_frozen(n.vector) for n in m.corner_normals))
    return out.hexdigest()


def _scene_state():
    context = bpy.context
    return (context.scene, context.view_layer, context.view_layer.objects.active,
            tuple(context.selected_objects), tuple(context.scene.tool_settings.mesh_select_mode))


def _native(obj, source, ids, kw):
    context = bpy.context
    scene, layer, active, selected, old_mode = _scene_state()
    tool = scene.tool_settings
    try:
        for other in selected:
            other.select_set(False, view_layer=layer)
        obj.select_set(True, view_layer=layer)
        layer.objects.active = obj
        tool.mesh_select_mode = FACE_MODE
        with context.temp_override(active_object=obj, object=obj, selected_objects=[obj],
                                   selected_editable_objects=[obj]):
            _need(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
                  and obj.data.is_editmode and all(o == obj or o.mode != "EDIT" for o in layer.objects),
                  "无法隔离原生编辑模式")
        bm = bmesh.from_edit_mesh(obj.data)
        bm.select_mode = {"FACE"}
        native = (bm.verts, bm.edges, bm.faces)
        for group in reversed(native):
            group.ensure_lookup_table()
            group.index_update()
            for item in group:
                item.select = False
        bm.select_history.clear()
        points, edges, faces = source
        _need(tuple(map(len, native)) == tuple(map(len, source))
              and all(tuple(v.co) == points[v.index] for v in bm.verts)
              and all(set(v.index for v in e.verts) == set(edges[e.index]) for e in bm.edges)
              and all(_cycle(v.index for v in f.verts) == _cycle(faces[f.index]) for f in bm.faces),
              "原始与原生编辑网格的下标不一致")
        for i in ids:
            _need(not bm.faces[i].hide, "原生面已隐藏")
            bm.faces[i].select_set(True)
        bm.faces.active = bm.faces[ids[-1]]
        bm.select_history.add(bm.faces[ids[-1]])
        bm.select_flush_mode()
        _need(sorted(f.index for f in bm.faces if f.select) == ids
              and not any(item.hide and item.select for group in native for item in group),
              "原生选区与请求不符")
        bm.normal_update()
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        with context.temp_override(edit_object=obj, active_object=obj, object=obj):
            op = bpy.ops.mesh.tris_convert_to_quads
            _need(op.poll() and op("EXEC_DEFAULT", **kw) == {"FINISHED"}, "Blender 未完成原生操作")
    finally:
        try:
            if obj.mode == "EDIT":
                with context.temp_override(active_object=obj, object=obj, edit_object=obj,
                                           selected_objects=[obj], selected_editable_objects=[obj]):
                    _need(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}, "无法退出编辑模式")
        finally:
            tool.mesh_select_mode = old_mode
            for other in tuple(context.selected_objects):
                other.select_set(False, view_layer=layer)
            for other in selected:
                other.select_set(True, view_layer=layer)
            layer.objects.active = active


def _unselected(mesh, ids):
    ids = set(ids)
    return {_cycle(f.vertices): (f.material_index, f.use_smooth, f.hide)
            for f in mesh.polygons if f.index not in ids}


def _receipt(obj, name, source, schema, untouched, data, ids, limit):
    mesh = obj.data
    before = tuple(map(len, source))
    after = _extent(mesh, limit)
    out = _topology(mesh)
    n = before[2] - after[2]
    _need(n > 0 and before[1] - after[1] == n and out[0] == source[0],
          "原生操作没有合并可用三角对，未写入")
    _need(_schema(mesh) == schema, "已有颜色、UV 或其他用户属性的域或类型发生变化")
    after_faces = {_cycle(f.vertices): (f.material_index, f.use_smooth, f.hide)
                   for f in mesh.polygons}
    _need(all(after_faces.get(k) == v for k, v in untouched.items()), "非选中面发生变化")
    selected = _mesh_flags(mesh, "select")
    hidden = _mesh_flags(mesh, "hide")
    _need(all(set(selected[k]).isdisjoint(hidden[k]) for k in DOMAINS),
          "原生结果包含隐藏选择")
    return {"object": name, "kind": "TRIS_TO_QUADS", "mode": "f", "sourceIds": ids,
            "options": {k: data[k] for k in PARAMS}, "before": list(before), "after": list(after),
            "vertices": [list(v) for v in out[0]], "edges": [list(e) for e in out[1]],
            "faces": [list(f) for f in out[2]], "selectedDomains": selected,
            "selected": selected["f"], "hidden": hidden, "signature": _digest(obj, out)}


def preview_tris_to_quads(obj, data, *, editable, selectable, limit):
    original = _source(obj, editable=editable, selectable=selectable, limit=limit)
    ids, kw = _request(original, data, False)
    source = _topology(original)
    schema, roles, old_sig = _schema(original), _roles(obj), _digest(obj, source)
    untouched = _unselected(original, ids)
    context = bpy.context
    old_state = _scene_state()
    scratch = clone = copy = None
    try:
        scratch = bpy.data.scenes.new("Web Tris to Quads Scratch")
        scratch.frame_set(context.scene.frame_current, subframe=context.scene.frame_subframe)
        copy = original.copy()
        clone = obj.copy()
        clone.data = copy
        clone.animation_data_clear()
        clone.constraints.clear()
        clone.parent = None
        clone.hide_viewport = False
        clone.hide_select = False
        for mod in clone.modifiers:
            mod.show_viewport = False
        scratch.collection.objects.link(clone)
        layer = scratch.view_layers[0]
        layer.update()
        clone.hide_set(False, view_layer=layer)
        with context.temp_override(scene=scratch, view_layer=layer):
            _need(_digest(clone, _topology(copy)) == old_sig, "预览副本未完整保留原网格")
            _native(clone, source, ids, kw)
            _restore_roles(clone, roles)
            return _receipt(clone, obj.name, source, schema, untouched, data, ids, limit)
    finally:
        if clone is not None:
            bpy.data.objects.remove(clone, do_unlink=True)
        if copy is not None:
            bpy.data.meshes.remove(copy)
        if scratch is not None:
            bpy.data.scenes.remove(scratch)
        _need(_scene_state() == old_state and obj.data == original
              and _digest(obj, _topology(original)) == old_sig, "预览未保留原场景或网格")


def apply_tris_to_quads(obj, data, *, editable, selectable, limit):
    """Confirm exact preview. CORE reloads old .blend on any commit failure."""
    mesh = _source(obj, editable=editable, selectable=selectable, limit=limit)
    ids, kw = _request(mesh, data, True)
    request = {k: v for k, v in data.items() if k not in ("expected", "confirm")}
    # Reject a changed or forged receipt before touching the real scene.
    _need(preview_tris_to_quads(obj, request, editable=editable, selectable=selectable, limit=limit)
          == data["expected"], "原生预览已过期或与当前模型不一致")
    source, schema, roles = _topology(mesh), _schema(mesh), _roles(obj)
    untouched = _unselected(mesh, ids)
    old_state, transform = _scene_state(), obj.matrix_basis.copy()
    _native(obj, source, ids, kw)
    _restore_roles(obj, roles)
    result = _receipt(obj, obj.name, source, schema, untouched, data, ids, limit)
    _need(_scene_state() == old_state and obj.data == mesh and obj.matrix_basis == transform,
          "对象范围或变换发生变化")
    _need(result == data["expected"], "原生结果不匹配，未写入")
    return result
