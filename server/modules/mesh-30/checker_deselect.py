"""Native Checker Deselect on a private edit mesh, never on the archive."""
import bmesh
import bpy

_MODES = {"v": (True, False, False), "e": (False, True, False), "f": (False, False, True)}
_MAX_MESH = 10000
_MAX_SELECTION = 256
_SHAPE = {"mode", "ids", "active", "skip", "nth", "offset"}


def _require(condition, message):
    if not condition:
        raise ValueError("间隔取消选择：" + message)


def _integer(value, low, high):
    return type(value) is int and low <= value <= high


def _pair(a, b):
    return (a, b) if a < b else (b, a)


def _face_cycle(ids):
    ids = tuple(ids)
    min_index = ids.index(min(ids))
    return ids[min_index:] + ids[:min_index]


def _native_path_guard(groups, mode, selected):
    """Scope check only. Blender itself determines the interval and result."""
    neighbors = {i: set() for i in selected}
    picked = set(selected)

    def link(a, b):
        _require(a != b and b not in neighbors[a], "所选项存在重复连接")
        neighbors[a].add(b)
        neighbors[b].add(a)
        _require(len(neighbors[a]) <= 2 and len(neighbors[b]) <= 2, "选区包含分叉")

    verts, edges, faces = groups
    if mode == "v":
        for edge in edges:
            a, b = (v.index for v in edge.verts)
            if a in picked and b in picked:
                _require(not edge.hide, "选区路径穿过隐藏边")
                link(a, b)
    elif mode == "e":
        endpoint = {}
        for i in selected:
            for vertex in edges[i].verts:
                _require(not vertex.hide, "选区路径包含隐藏顶点")
                prev = endpoint.get(vertex.index)
                if prev is not None:
                    _require(len(prev) < 2, "选区包含分叉")
                    link(i, prev[0])
                    prev.append(i)
                else:
                    endpoint[vertex.index] = [i]
    else:
        used_edges = set()
        for i in selected:
            face = faces[i]
            _require(not any(v.hide for v in face.verts), "选区路径包含隐藏顶点")
            for edge in face.edges:
                if edge.index in used_edges:
                    continue
                used_edges.add(edge.index)
                _require(not edge.hide, "选区路径包含隐藏边")
                _require(len(edge.link_faces) <= 2, "所选面包含非流形边")
                connected = [f.index for f in edge.link_faces if f.index in picked]
                if len(connected) == 2:
                    link(*connected)
    ends = [i for i, row in neighbors.items() if len(row) == 1]
    _require(len(ends) == 2 and all(neighbors.values()), "选区必须是一条相连的开放链")
    seen = set()
    stack = [ends[0]]
    while stack:
        i = stack.pop()
        if i not in seen:
            seen.add(i)
            stack.extend(neighbors[i] - seen)
    _require(len(seen) == len(neighbors), "选区必须是一条相连的开放链")


def checker_deselect(ob, data, *, editable, selectable):
    _require(editable(ob) and selectable and ob.visible_get(), "需要可见、可编辑的原始网格")
    source = ob.data
    _require(max(len(source.vertices), len(source.edges), len(source.polygons)) <= _MAX_MESH
             and len(source.loops) <= 4 * _MAX_MESH, "网格超过只读检查上限")
    _require(isinstance(data, dict) and data.keys() == _SHAPE, "参数无效")
    mode, ids, active = data["mode"], data["ids"], data["active"]
    skip, nth, offset = data["skip"], data["nth"], data["offset"]
    _require(type(mode) is str and mode in _MODES, "请选择点、边或面模式")
    domain = "vef".index(mode)
    count = [len(source.vertices), len(source.edges), len(source.polygons)][domain]
    _require(type(ids) is list and 2 <= len(ids) <= _MAX_SELECTION
             and all(_integer(i, 0, count - 1) for i in ids) and len(set(ids)) == len(ids),
             "需要 2–256 个不重复的选中元素")
    _require(_integer(active, 0, count - 1) and active in ids, "须指定一个仍选中的活动元素")
    _require(_integer(skip, 1, 64) and _integer(nth, 1, 64)
             and _integer(offset, -128, 128), "间隔参数须为范围内的整数")
    context = bpy.context
    scratch = mesh = probe = None
    try:
        scratch = bpy.data.scenes.new("Web Checker Scratch")
        mesh = source.copy()
        probe = bpy.data.objects.new("Web Checker Scratch", mesh)
        scratch.collection.objects.link(probe)
        layer = scratch.view_layers[0]
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        scratch.tool_settings.mesh_select_mode = _MODES[mode]
        with context.temp_override(scene=scratch, view_layer=layer, active_object=probe, object=probe):
            _require("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"), "无法创建只读选区检查")
            try:
                bm = bmesh.from_edit_mesh(mesh)
                groups = (bm.verts, bm.edges, bm.faces)
                for group in groups:
                    group.ensure_lookup_table()
                    group.index_update()
                # Never return indices in a different domain/order than the source cage.
                _require(len(bm.verts) == len(source.vertices) and len(bm.edges) == len(source.edges)
                         and len(bm.faces) == len(source.polygons)
                         and all(tuple(v.co) == tuple(raw.co) for v, raw in zip(bm.verts, source.vertices))
                         and all(_pair(*(v.index for v in e.verts)) == _pair(*raw.vertices)
                                 for e, raw in zip(bm.edges, source.edges))
                         and all(_face_cycle(v.index for v in f.verts) == _face_cycle(raw.vertices)
                                 for f, raw in zip(bm.faces, source.polygons)), "原生索引与存档不一致")
                candidates = groups[domain]
                _require(not any(candidates[i].hide for i in ids), "选区包含隐藏元素")
                _native_path_guard(groups, mode, ids)
                bm.select_history.clear()
                for group in reversed(groups):
                    for elem in group:
                        elem.select_set(False)
                for i in ids:
                    candidates[i].select_set(True)
                bm.select_flush_mode()
                _require({e.index for e in candidates if e.select} == set(ids), "原生选区与请求不一致")
                seed = candidates[active]
                if mode == "f":
                    bm.faces.active = seed
                bm.select_history.add(seed)
                _require(bm.select_history.active == seed, "原生活动元素未设置")
                with context.temp_override(edit_object=probe):
                    result = bpy.ops.mesh.select_nth(skip=skip, nth=nth, offset=offset)
                _require("FINISHED" in result, "Blender 未能计算选区")
                retained = [e.index for e in candidates if e.select and not e.hide]
                _require(set(retained).issubset(ids), "Blender 返回了原选区之外的元素")
            finally:
                if probe.mode == "EDIT":
                    bpy.ops.object.mode_set(mode="OBJECT")
        return {"object": ob.name, "mode": mode, "ids": retained, "seed": active,
                "active": active if active in retained else None, "skip": skip, "nth": nth, "offset": offset}
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scratch is not None:
            bpy.data.scenes.remove(scratch)
