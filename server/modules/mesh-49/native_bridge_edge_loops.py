"""General Bridge Edge Loops: native Blender Edit Mode on the original cage.

A disposable native copy produces the preview. The same native operator runs
on the real cage only after the HTTP journal consumes a one-use preview proof.
The worker must use its existing archive rollback on every rejected commit.
"""
from hashlib import sha256
from math import isfinite

import bpy
import bmesh

from semantic_bridge import equivalent_bridge

LABEL = "桥接循环边"
DOMAINS = ("v", "e", "f")
SELECT_MODES = {"v": (True, False, False), "e": (False, True, False), "f": (False, False, True)}
RNA_KEYS = {
    "type": "type", "useMerge": "use_merge", "mergeFactor": "merge_factor",
    "twistOffset": "twist_offset", "numberCuts": "number_cuts", "interpolation": "interpolation",
    "smoothness": "smoothness", "profileShapeFactor": "profile_shape_factor",
    "profileShape": "profile_shape",
}
FLAGS = {".select_vert", ".select_edge", ".select_poly", ".hide_vert", ".hide_edge", ".hide_poly"}
# Blender may materialize built-in selection, topology or default storage
# during an Edit Mode round trip. User layers (including UV flags and colors)
# must not silently disappear.
BUILTINS = {"position", ".edge_verts", ".corner_vert", ".corner_edge",
            "material_index", ".uv_seam", "uv_seam", "sharp_edge", "sharp_face"}
UV_SELECTION_53 = {".uv_select_vert", ".uv_select_edge", ".uv_select_face"}
ATTR_FIELDS = {
    "BOOLEAN": ("value", 1), "INT": ("value", 1), "INT8": ("value", 1),
    "FLOAT": ("value", 1), "FLOAT_VECTOR": ("vector", 3), "FLOAT2": ("vector", 2),
    "FLOAT_COLOR": ("color", 4), "BYTE_COLOR": ("color_srgb", 4),
    "INT32_2D": ("value", 2), "INT16_2D": ("value", 2), "STRING": ("value", 4),
    "QUATERNION": ("value", 4), "FLOAT4X4": ("value", 16),
}
# Includes copies/workspace for very large attribute sets; unlike an input
# shape whitelist, this is a total native data and response budget.
MAX_ATTR_CELLS = 2_000_000
# A private, worker-local witness of the one issued preview. The browser
# receives geometry/flags only and cannot submit custom-attribute witnesses.
_preview_witness = None


def _need(ok, message):
    if not ok:
        raise ValueError(LABEL + "：" + message)


def _layers(mesh):
    return mesh.vertices, mesh.edges, mesh.polygons


def _counts(mesh):
    return tuple(map(len, _layers(mesh)))


def _local(data):
    return (data.library is None and data.override_library is None and data.is_editable
            and not data.is_evaluated and not data.is_runtime_data and not data.is_missing)


def _extent(mesh, limit):
    counts = _counts(mesh)
    _need(max(counts) <= limit and len(mesh.loops) <= 4 * limit, "超出当前原始网格编辑上限")
    return counts


def _schema(mesh, check=True):
    sizes = dict(zip(("POINT", "EDGE", "FACE", "CORNER"), (*_counts(mesh), len(mesh.loops))))
    cells = 0
    result = {}
    for a in mesh.attributes:
        _need(a.domain in sizes and a.data_type in ATTR_FIELDS and len(a.data) == sizes[a.domain],
              "网格属性的类型、域或长度不可核验")
        cells += len(a.data) * ATTR_FIELDS[a.data_type][1]
        if a.name not in FLAGS:
            result[a.name] = (a.domain, a.data_type)
    if check:
        _need(cells <= MAX_ATTR_CELLS, "网格属性总量超出原生编辑保护上限")
    return result


def _source(obj, *, editable, selectable, limit, preview=False):
    _need(not preview, "仅原始网格可编辑")
    _need(obj is not None and obj.type == "MESH" and bpy.context.mode == "OBJECT"
          and obj.mode == "OBJECT" and obj.data is not None and not obj.data.is_editmode, "需要原始网格")
    mesh = obj.data
    _need(_local(obj) and _local(mesh) and selectable and obj.visible_get() and not obj.hide_select,
          "需要可见、可写、独占本地网格")
    _need(not mesh.shape_keys, "形态键需要单独的原生拓扑迁移，当前不可写")
    # The project's generic editable check counts a mesh Fake User as a data
    # user. Match its actual ownership invariant without dropping this flag.
    _need(mesh.users - int(mesh.use_fake_user) == 1 and
          (editable(obj) or mesh.use_fake_user), "需要可见、可写、独占本地网格")
    _need(not any(getattr(mesh, "use_mirror_" + axis, False) for axis in ("x", "y", "z", "topology"))
          and not any(getattr(obj, "use_mesh_mirror_" + axis, False) for axis in ("x", "y", "z")),
          "请关闭原生编辑对称；镜像修改器可保留")
    _need(type(limit) is int and limit > 0, "网格编辑上限无效")
    _extent(mesh, limit)
    _need(bool(mesh.edges), "至少需要一条原始网格边")
    _schema(mesh)
    return mesh


def bridge_edge_loops_state(obj, *, editable, selectable, limit, preview=False):
    try:
        _source(obj, editable=editable, selectable=selectable, limit=limit, preview=preview)
    except (ValueError, RuntimeError, TypeError, ReferenceError, OverflowError, AttributeError, IndexError) as error:
        return str(error) if isinstance(error, ValueError) else LABEL + "：无法核验原始网格"
    return None


def _native_options(data, write=False):
    keys = {"mode", "ids", *RNA_KEYS}
    if write:
        keys |= {"confirm", "expected"}
    _need(type(data) is dict and data.keys() == keys and type(data["mode"]) is str
          and data["mode"] in SELECT_MODES, "选择模式或参数不完整")
    if write:
        _need(data["confirm"] is True and type(data["expected"]) is dict, "须确认一次性原生预览")
    props = bpy.ops.mesh.bridge_edge_loops.get_rna_type().properties
    result = {}
    for field, name in RNA_KEYS.items():
        value, p = data[field], props.get(name)
        _need(p is not None, "当前 Blender 缺少原生参数 " + name)
        if p.type in ("INT", "FLOAT"):
            _need(type(value) in ((int,) if p.type == "INT" else (int, float))
                  and p.hard_min <= value <= p.hard_max, "原生参数超出范围：" + field)
        elif p.type == "BOOLEAN":
            _need(type(value) is bool, "需要布尔参数：" + field)
        elif p.type == "ENUM":
            _need(type(value) is str and value in {item.identifier for item in p.enum_items},
                  "原生枚举参数无效：" + field)
        else:
            _need(False, "未知原生参数类型：" + field)
        result[name] = value
    return result


def _topology(mesh):
    points = [tuple(v.co) for v in mesh.vertices]
    edges = [tuple(e.vertices) for e in mesh.edges]
    faces, rings = [], []
    _need(all(isfinite(c) for co in points for c in co), "网格含非有限原始或结果坐标")
    ekeys = [frozenset(e) for e in edges]
    _need(all(len(e) == 2 and all(0 <= v < len(points) for v in e) for e in ekeys)
          and len(set(ekeys)) == len(edges), "网格含无效或重复边索引")
    cursor = 0
    for face in mesh.polygons:
        vs = tuple(face.vertices)
        start, n = face.loop_start, face.loop_total
        _need(start == cursor and len(vs) == n >= 3 and len(set(vs)) == n and start + n <= len(mesh.loops),
              "网格面环异常")
        fs = []
        for j, v in enumerate(vs):
            row = mesh.loops[start + j]
            e = row.edge_index
            _need(row.vertex_index == v and 0 <= e < len(edges) and ekeys[e] == frozenset((v, vs[(j + 1) % n])),
                  "网格面环和边索引不一致")
            fs.append(e)
        faces.append(vs)
        rings.append(fs)
        cursor += n
    _need(cursor == len(mesh.loops), "网格角点未完整归属原始面")
    return points, edges, faces, rings


def _chosen(mesh, topology, data, limit):
    mode = data["mode"]
    domain = _layers(mesh)[DOMAINS.index(mode)]
    raw = data["ids"]
    _need(type(raw) is list and 1 <= len(raw) <= len(domain)
          and all(type(i) is int and 0 <= i < len(domain) for i in raw)
          and len(set(raw)) == len(raw), "选择为空、重复或已失效")
    _need(not any(domain[i].hide for i in raw), "选择包含已隐藏元素")
    ids = sorted(raw)
    verts, edges, faces, face_edges = topology
    picked = set(ids)
    if mode == "v":
        cut = {i for i, (a, b) in enumerate(edges) if a in picked and b in picked and not mesh.edges[i].hide}
    elif mode == "e":
        cut = picked
    else:
        cut = {i for face in ids for i in face_edges[face]}
    _need(bool(cut), "选择不包含可桥接的原始边")
    _need(all(not mesh.edges[i].hide and not any(mesh.vertices[j].hide for j in edges[i]) for i in cut),
          "直接选择的桥接边或端点不可隐藏")
    # Each source edge can contribute to at most two consecutive bridge
    # strips (one on each side); an open rim also contributes endpoint
    # connectors. Bound possible generated work and custom data, not the
    # number, openness, topology, or individual size of the selected loops.
    # Blender ignores subdivision fields in merge mode.
    cuts = 0 if data["useMerge"] else data["numberCuts"]
    span = 4 * len(cut)
    steps = span * (cuts + 1)
    _need(steps <= 16 * limit, "桥接切数和选区超出原生工作区上限")
    estimate = {"POINT": len(verts) + span * cuts,
                "EDGE": len(edges) + 2 * steps + span,
                "FACE": len(faces) + steps, "CORNER": len(mesh.loops) + 4 * steps}
    estimated_cells = sum(estimate[a.domain] * ATTR_FIELDS[a.data_type][1] for a in mesh.attributes)
    _need(estimated_cells <= MAX_ATTR_CELLS * 8, "原生桥接分配可能超出属性工作区上限")
    return ids, cut


def _certify_native_bridge(bm, kwargs):
    """Distinguish a bridge from Blender's FINISHED-but-destructive no-op.

    The 4.3.2 edit operator reports a failed bridge at INFO and returns
    FINISHED intentionally. Its face-mode preparation may already have
    deleted faces and even vertices (Blender #123405). Probe the same native
    BMesh bridge kernel on a duplicate; do not substitute its output for the
    actual Edit Mode operator, which owns cuts, attributes and selection.
    """
    sandbox = bm.copy()
    try:
        selected = [e for e in sandbox.edges if e.select]
        if any(f.select for f in sandbox.faces):
            candidates, remove = [], set()
            for e in selected:
                if e.is_wire or e.is_boundary:
                    candidates.append(e)
                else:
                    linked = list(e.link_faces)
                    remove.update(f for f in linked if f.select)
                    if any(not f.select for f in linked):
                        candidates.append(e)
            selected = candidates
            if remove:
                # Delete in native face iteration order, including interior
                # vertices, so the remaining candidate graph matches Blender.
                bmesh.ops.delete(sandbox, geom=[f for f in sandbox.faces if f in remove],
                                 context="FACES_KEEP_BOUNDARY")
        _need(all(e.is_valid for e in selected), "原生桥接边界在准备时失效")
        before = len(sandbox.verts)
        result = bmesh.ops.bridge_loops(
            sandbox, edges=selected, use_pairs=kwargs["type"] == "PAIRS",
            use_cyclic=kwargs["type"] == "CLOSED", use_merge=kwargs["use_merge"],
            merge_factor=kwargs["merge_factor"], twist_offset=kwargs["twist_offset"])
        changed = len(sandbox.verts) < before if kwargs["use_merge"] else bool(result["faces"])
        _need(changed, "Blender 未桥接所选循环边；未写入原始网格")
    finally:
        sandbox.free()


def _cycle(vs):
    a = tuple(vs)
    k = a.index(min(a))
    return a[k:] + a[:k]


def _material_state(obj):
    return (int(obj.active_material_index),
            tuple((m.name_full, m.library.filepath if m.library else None) if m else None
                  for m in obj.data.materials),
            tuple((s.link, (s.material.name_full, s.material.library.filepath if s.material.library else None)
                   if s.material else None) for s in obj.material_slots))


def _roles(obj):
    mesh = obj.data
    colors = mesh.color_attributes
    attrs = mesh.attributes
    active_color, render_index = colors.active_color, colors.render_color_index
    uv = mesh.uv_layers
    return (attrs.active.name if attrs.active else None,
            active_color.name if active_color else None,
            colors[render_index].name if 0 <= render_index < len(colors) else None,
            colors.default_color_name,
            uv.active_index, tuple((u.name, u.active_render, u.active_clone) for u in uv),
            _material_state(obj), tuple((g.name, g.lock_weight) for g in obj.vertex_groups),
            obj.vertex_groups.active_index,
            mesh.has_custom_normals, len(mesh.skin_vertices))


def _restore_roles(obj, old):
    # Generic Edit Mode can preserve every attribute but reorder its storage
    # when a new internal layer materializes. Keep name-based UI roles instead
    # of letting an unchanged index select an unrelated user attribute.
    mesh = obj.data
    attrs = mesh.attributes
    colors = mesh.color_attributes
    uv = mesh.uv_layers
    generic, active_color, render_color, default_color, index, uv_roles = old[:6]
    now = _roles(obj)
    if now[0] != generic:
        if generic is None:
            attrs.active_index = -1
        else:
            _need(attrs.get(generic) is not None, "原生活动网格属性丢失")
            attrs.active = attrs[generic]
    if now[1] != active_color:
        _need(active_color is None or colors.get(active_color) is not None, "原生活动颜色属性丢失")
        colors.active_color = colors.get(active_color) if active_color is not None else None
    if now[2] != render_color:
        _need(render_color is None or colors.get(render_color) is not None, "原生渲染颜色属性丢失")
        colors.render_color_index = colors.find(render_color) if render_color is not None else -1
    if now[3] != default_color:
        colors.default_color_name = default_color
    if now[4] != index:
        uv.active_index = index
    if now[5] != uv_roles:
        _need(tuple(layer.name for layer in uv) == tuple(r[0] for r in uv_roles), "原生 UV 图层丢失或改变顺序")
        for name, render, clone in uv_roles:
            if render:
                uv[name].active_render = True
            if clone:
                uv[name].active_clone = True


def _frozen(value):
    if isinstance(value, (bytes, str)) or type(value) in (bool, int):
        return value
    if type(value) is float:
        _need(isfinite(value), "网格属性含非有限值")
        return value
    return tuple(_frozen(v) for v in value)


def _fingerprint(obj, topology=None, selected=None, hidden=None):
    mesh = obj.data
    if topology is None:
        topology = _topology(mesh)
    if selected is None:
        selected = _flags(mesh, "select")
    if hidden is None:
        hidden = _flags(mesh, "hide")
    dig = sha256()

    def insert(value):
        dig.update(repr(value).encode("utf-8"))
        dig.update(b"\0")

    insert(topology)
    insert(selected)
    insert(hidden)
    insert(_roles(obj))
    schema = _schema(mesh)
    for name, (domain, kind) in sorted(schema.items()):
        a = mesh.attributes[name]
        # If Blender makes an attribute visible but unreadable, refuse
        # rather than certify an incomplete receipt.
        field, _ = ATTR_FIELDS[kind]
        insert((name, domain, kind))
        for item in a.data:
            _need(hasattr(item, field), "无法核验原生网格属性 " + name)
            insert(_frozen(getattr(item, field)))
    for v in mesh.vertices:
        insert(tuple((g.group, _frozen(g.weight)) for g in v.groups))
    for layer in mesh.skin_vertices:
        insert((layer.name, tuple((_frozen(v.radius), v.use_root, v.use_loose) for v in layer.data)))
    if mesh.has_custom_normals:
        insert(tuple(_frozen(row.vector) for row in mesh.corner_normals))
    return dig.hexdigest()


def _semantic_data(obj, receipt):
    mesh = obj.data
    domain_names = {"POINT": "v", "EDGE": "e", "FACE": "f", "CORNER": "c"}
    geometry = {"position", ".edge_verts", ".corner_vert", ".corner_edge"}
    schema = tuple((name, domain, kind) for name, (domain, kind) in sorted(_schema(mesh).items())
                   if name not in geometry)
    groups = {k: [] for k in ("v", "e", "f", "c")}
    for name, domain, kind in schema:
        field, _ = ATTR_FIELDS[kind]
        groups[domain_names[domain]].append(tuple(_frozen(getattr(row, field))
                                                 for row in mesh.attributes[name].data))
    groups["v"].append(tuple(tuple((g.group, _frozen(g.weight)) for g in v.groups)
                             for v in mesh.vertices))
    for layer in mesh.skin_vertices:
        groups["v"].append(tuple((_frozen(v.radius), v.use_root, v.use_loose) for v in layer.data))
    for k, n in zip(DOMAINS, receipt["after"]):
        selected = set(receipt["selectedDomains"][k])
        hidden = set(receipt["hidden"][k])
        groups[k].append(tuple((i in selected, i in hidden) for i in range(n)))
    return {**{k: tuple(zip(*rows)) if rows else ((),) * len(mesh.loops) for k, rows in groups.items()},
            "schema": schema, "roles": _roles(obj),
            "normals": tuple(_frozen(row.vector) for row in mesh.corner_normals)
                       if mesh.has_custom_normals else ()}


def _flags(mesh, name):
    return {k: [item.index for item in group if getattr(item, name)]
            for k, group in zip(DOMAINS, _layers(mesh))}


def _op(obj, topology, ids, cut, mode, kwargs, *, certify=False):
    context = bpy.context
    layer = context.view_layer
    tools = context.scene.tool_settings
    selected = tuple(o for o in layer.objects if o.select_get(view_layer=layer))
    active = layer.objects.active
    old_mode = tuple(tools.mesh_select_mode)
    success = False
    try:
        for ob in selected:
            ob.select_set(False, view_layer=layer)
        obj.select_set(True, view_layer=layer)
        layer.objects.active = obj
        tools.mesh_select_mode = SELECT_MODES[mode]
        with context.temp_override(active_object=obj, object=obj,
                                   selected_objects=[obj], selected_editable_objects=[obj]):
            entered = bpy.ops.object.mode_set(mode="EDIT")
        _need(entered == {"FINISHED"} and obj.mode == "EDIT" and obj.data.is_editmode
              and all(o == obj or o.mode == "OBJECT" for o in bpy.data.objects), "无法隔离原生编辑模式")
        bm = bmesh.from_edit_mesh(obj.data)
        native = bm.verts, bm.edges, bm.faces
        for seq in reversed(native):
            seq.ensure_lookup_table()
            seq.index_update()
            for item in seq:
                item.select = False
        bm.select_history.clear()
        # Check input index identity at the Blender Mesh/EditMesh boundary,
        # rather than associating coincident coordinates or guessed indices.
        pts, edges, faces, _ = topology
        _need(len(bm.verts) == len(pts) and len(bm.edges) == len(edges) and len(bm.faces) == len(faces)
              and all(tuple(v.co) == pts[v.index] for v in bm.verts)
              and all(frozenset(v.index for v in e.verts) == frozenset(edges[e.index]) for e in bm.edges)
              and all(_cycle(v.index for v in f.verts) == _cycle(faces[f.index]) for f in bm.faces),
              "原始网格进入编辑模式时索引或拓扑发生变化")
        domain = native[DOMAINS.index(mode)]
        for i in ids:
            _need(not domain[i].hide, "原生编辑选择包含已隐藏元素")
            domain[i].select_set(True)
        if mode == "f":
            bm.faces.active = domain[ids[-1]]
        else:
            bm.faces.active = None
        bm.select_history.add(domain[ids[-1]])
        bm.select_flush_mode()
        _need(sorted(item.index for item in domain if item.select) == ids
              and {edge.index for edge in bm.edges if edge.select and not edge.hide} == cut
              and not any(item.hide and item.select for seq in native for item in seq)
              and tuple(tools.mesh_select_mode) == SELECT_MODES[mode], "原生点、边或面选择与请求不匹配")
        bm.normal_update()
        if certify:
            _certify_native_bridge(bm, kwargs)
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        with context.temp_override(edit_object=obj, active_object=obj, object=obj):
            _need(bpy.ops.mesh.bridge_edge_loops.poll() and
                  bpy.ops.mesh.bridge_edge_loops("EXEC_DEFAULT", **kwargs) == {"FINISHED"},
                  "Blender 未完成原生桥接")
        success = True
    finally:
        try:
            if obj.mode == "EDIT":
                with context.temp_override(active_object=obj, object=obj, edit_object=obj,
                                           selected_objects=[obj], selected_editable_objects=[obj]):
                    exited = bpy.ops.object.mode_set(mode="OBJECT")
                _need(exited == {"FINISHED"} and obj.mode == "OBJECT", "无法退出原生编辑模式")
        finally:
            if not success:
                tools.mesh_select_mode = old_mode
            for ob in layer.objects:
                if ob.select_get(view_layer=layer):
                    ob.select_set(False, view_layer=layer)
            for ob in selected:
                ob.select_set(True, view_layer=layer)
            layer.objects.active = active


def _receipt(obj, name, source, before_roles, before_schema, data, ids, limit):
    mesh = obj.data
    before = list(map(len, source[:3]))
    after = list(_extent(mesh, limit))
    _need((after[0] < before[0]) if data["useMerge"] else (after[2] > 0),
          "Blender 未完成可写入的桥接结果")
    topology = _topology(mesh)
    points, edges, faces, _ = topology
    topology_roles = _roles(obj)
    _need(topology_roles == before_roles, "原生网格修改改变了属性角色、材质槽、顶点组或其他元数据")
    schema = _schema(mesh)
    important = set(before_schema).difference(BUILTINS)
    _need(all(schema.get(k) == before_schema[k] for k in important),
          "原生桥接改变了已有 UV 或网格属性域与类型")
    _need(set(schema).difference(before_schema) <= BUILTINS | UV_SELECTION_53,
          "原生桥接生成了意外的网格属性")
    selected = _flags(mesh, "select")
    hidden = _flags(mesh, "hide")
    _need(all(set(selected[k]).isdisjoint(hidden[k]) for k in DOMAINS), "原生结果含不可见选择")
    return {"object": name, "kind": "BRIDGE_EDGE_LOOPS", "mode": data["mode"], "sourceIds": ids,
            "options": {k: data[k] for k in RNA_KEYS}, "before": before, "after": after,
            "vertices": [list(v) for v in points], "edges": [list(e) for e in edges],
            "faces": [list(f) for f in faces], "selectedDomains": selected,
            "selected": selected[data["mode"]], "hidden": hidden,
            "signature": _fingerprint(obj, topology, selected, hidden)}


def preview_bridge_edge_loops(obj, data, *, editable, selectable, limit):
    global _preview_witness
    _preview_witness = None
    original = _source(obj, editable=editable, selectable=selectable, limit=limit)
    kwargs = _native_options(data)
    topology = _topology(original)
    ids, cut = _chosen(original, topology, data, limit)
    schema, roles = _schema(original), _roles(obj)
    original_digest = _fingerprint(obj, topology)
    context = bpy.context
    scene, layer = context.scene, context.view_layer
    active = layer.objects.active
    selected = tuple(context.selected_objects)
    old_mode = tuple(scene.tool_settings.mesh_select_mode)
    scratch = clone = mesh = None
    try:
        scratch = bpy.data.scenes.new("Web Bridge Scratch")
        scratch.frame_set(scene.frame_current, subframe=scene.frame_subframe)
        mesh = original.copy()
        clone = obj.copy()
        clone.data = mesh
        # Blender's native operation always sees the original *local* cage,
        # not modifier output or animated/evaluated coordinates. Preserve the
        # object's material links and deform groups; unlink only evaluators
        # on the disposable copy.
        clone.animation_data_clear()
        clone.constraints.clear()
        # Removing the last Skin modifier also removes its native mesh
        # layer. Disable viewport evaluation without deleting any modifier.
        for modifier in clone.modifiers:
            modifier.show_viewport = False
        clone.parent = None
        clone.hide_viewport = False
        clone.hide_select = False
        scratch.collection.objects.link(clone)
        sl = scratch.view_layers[0]
        sl.update()
        clone.hide_set(False, view_layer=sl)
        with context.temp_override(scene=scratch, view_layer=sl):
            _need(_fingerprint(clone) == original_digest, "临时预览未完整复制原始网格与属性")
            _op(clone, topology, ids, cut, data["mode"], kwargs, certify=True)
            _restore_roles(clone, roles)
            result = _receipt(clone, obj.name, topology, roles, schema, data, ids, limit)
            witness = _semantic_data(clone, result)
    finally:
        if clone is not None:
            bpy.data.objects.remove(clone, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scratch is not None:
            bpy.data.scenes.remove(scratch)
        _need(context.scene == scene and context.view_layer == layer and layer.objects.active == active
              and tuple(context.selected_objects) == selected and tuple(scene.tool_settings.mesh_select_mode) == old_mode
              and obj.data == original and obj.mode == "OBJECT" and _fingerprint(obj) == original_digest,
              "原生预览未完整恢复原场景")
    _preview_witness = (result, witness, original_digest)
    return result


def apply_bridge_edge_loops(obj, data, *, editable, selectable, limit):
    global _preview_witness
    witness, _preview_witness = _preview_witness, None
    mesh = _source(obj, editable=editable, selectable=selectable, limit=limit)
    kwargs = _native_options(data, write=True)
    topology = _topology(mesh)
    ids, cut = _chosen(mesh, topology, data, limit)
    schema, roles = _schema(mesh), _roles(obj)
    original_digest = _fingerprint(obj, topology)
    _need(witness is not None and witness[0] == data["expected"] and witness[2] == original_digest,
          "原生预览已失效，或原始网格发生变化")
    context = bpy.context
    layer = context.view_layer
    active, selected = layer.objects.active, tuple(context.selected_objects)
    others = tuple((o, o.data, o.matrix_basis.copy()) for o in layer.objects if o != obj)
    transform = obj.matrix_basis.copy()
    _op(obj, topology, ids, cut, data["mode"], kwargs)
    _restore_roles(obj, roles)
    result = _receipt(obj, obj.name, topology, roles, schema, data, ids, limit)
    _need(obj.data == mesh and obj.matrix_basis == transform and layer.objects.active == active
          and tuple(context.selected_objects) == selected and
          all(o.data == original and o.matrix_basis == matrix and o.mode == "OBJECT"
              for o, original, matrix in others) and
          tuple(context.scene.tool_settings.mesh_select_mode) == SELECT_MODES[data["mode"]],
          "原生桥接改变了对象范围或变换")
    _need(result == witness[0] or equivalent_bridge(witness[0], witness[1], result, _semantic_data(obj, result)),
          "原生结果与一次性预览不符，未写入")
    return {**result, "previewSignature": witness[0]["signature"]}
