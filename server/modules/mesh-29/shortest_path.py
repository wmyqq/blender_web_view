"""Read Blender's native shortest-path result without entering Edit Mode on the archive."""
import bpy
import bmesh
from math import isfinite

MAX_ELEMENTS = 8000
KIND = 'SHORTEST_PATH'


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _trace(vertices, edges, edge_ids, start, end):
    """Certify a single open chain from tagged input edges, never find a path on the mesh."""
    adjacency = {}
    for index in edge_ids:
        edge = edges[index]
        a, b = edge.vertices
        _require(a != b and not edge.hide and not vertices[a].hide and not vertices[b].hide,
                 "最短路径包含隐藏或无效边")
        _require((vertices[a].co - vertices[b].co).length > 0, "最短路径包含退化边")
        adjacency.setdefault(a, []).append((b, index))
        adjacency.setdefault(b, []).append((a, index))
    ends = [vid for vid, adjacent in adjacency.items() if len(adjacent) == 1]
    _require(len(ends) == 2 and all(len(a) in (1, 2) for a in adjacency.values()),
             "原生选区不是单一无分支链")
    if start is None:
        first = edges[end[0]]
        start = next((vid for vid in ends if vid in first.vertices), None)
        _require(start is not None, "原生路径未从第一条种子边开始")
    _require(start in ends, "原生路径未从第一个种子点开始")
    points, ordered = [start], []
    visited = {start}
    while True:
        onward = [(vid, ei) for vid, ei in adjacency[points[-1]] if vid not in visited]
        if not onward:
            break
        _require(len(onward) == 1, "原生选区不是单一无分支链")
        vid, ei = onward[0]
        points.append(vid)
        visited.add(vid)
        ordered.append(ei)
    _require(len(ordered) == len(edge_ids) and (points[-1] == end if isinstance(end, int)
             else [ordered[0], ordered[-1]] == end), "原生路径未连接两个种子元素")
    return points, ordered


def native_shortest_path(ob, data, *, editable, selectable):
    _require(type(data) is dict and set(data) == {'kind', 'mode', 'ids'}
             and data.get('kind') == KIND and data.get('mode') in ('v', 'e'),
             "最短路径仅支持点或边模式，参数无效")
    _require(editable(ob) and selectable and ob.visible_get() and ob.mode == 'OBJECT',
             "无法在隐藏、不可选或只读网格中选择最短路径")
    original = ob.data
    _require(max(len(original.vertices), len(original.edges), len(original.polygons)) <= MAX_ELEMENTS
             and len(original.loops) <= MAX_ELEMENTS * 4, "网格超过最短路径上限")
    _require(all(isfinite(value) for v in original.vertices for value in v.co),
             "最短路径不支持非有限坐标")
    mode, seeds = data['mode'], data['ids']
    source_elements = original.vertices if mode == 'v' else original.edges
    _require(type(seeds) is list and len(seeds) == 2 and
             all(type(index) is int and 0 <= index < len(source_elements) for index in seeds) and
             seeds[0] != seeds[1], "最短路径需要恰好两个不同的种子元素")
    _require(all(not source_elements[seed].hide for seed in seeds), "最短路径种子已隐藏")

    scratch = mesh = probe = None
    context = bpy.context
    try:
        scratch = bpy.data.scenes.new("Web Shortest Path Scratch")
        mesh = original.copy()
        probe = bpy.data.objects.new("Web Shortest Path Scratch", mesh)
        scratch.collection.objects.link(probe)
        layer = scratch.view_layers[0]
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        scratch.tool_settings.mesh_select_mode = (mode == 'v', mode == 'e', False)
        with context.temp_override(scene=scratch, view_layer=layer, active_object=probe, object=probe):
            _require(bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}, "无法启动原生只读最短路径选择")
            try:
                bm = bmesh.from_edit_mesh(mesh)
                for elements in (bm.faces, bm.edges, bm.verts):
                    elements.ensure_lookup_table()
                    elements.index_update()
                    for element in elements:
                        element.select = False
                bm.select_history.clear()
                candidates = bm.verts if mode == 'v' else bm.edges
                for seed in seeds:
                    element = candidates[seed]
                    _require(not element.hide, "最短路径种子已隐藏")
                    element.select_set(True)
                    bm.select_history.add(element)
                bm.select_flush_mode()
                with context.temp_override(edit_object=probe):
                    result = bpy.ops.mesh.shortest_path_select(
                        edge_mode='SELECT', use_face_step=False, use_topology_distance=False,
                        use_fill=False, skip=0, nth=1, offset=0)
                _require(result == {'FINISHED'}, "Blender 未能计算最短路径")
                selected = sorted(element.index for element in candidates if element.select)
                bm_edges = [e for e in bm.edges if e.select]
                edge_ids = [e.index for e in bm_edges]
                _require(all(set(original.edges[e.index].vertices) == {v.index for v in e.verts}
                             for e in bm_edges), "原生路径边索引无法对应原始网格")
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        toggled_off = not selected
        if toggled_off:
            # Blender toggles off the fully-selected path if the two elements are already adjacent.
            # Certify adjacency in the original mesh; do not reinterpret a disconnected result.
            if mode == 'v':
                edge_ids = [edge.index for edge in original.edges
                            if set(edge.vertices) == set(seeds) and not edge.hide]
                _require(len(edge_ids) == 1, "未找到连接两点的可见最短路径")
            else:
                edge_ids = seeds
        else:
            _require(all(seed in selected for seed in seeds), "两个种子之间没有可见路径")
        vertices, edges = _trace(original.vertices, original.edges, edge_ids,
                                 seeds[0] if mode == 'v' else None, seeds[1] if mode == 'v' else seeds)
        if not toggled_off:
            _require(selected == sorted(vertices if mode == 'v' else edges),
                     "原生选区和可见路径不一致")
        return {'object': ob.name, 'mode': mode, 'kind': KIND, 'seeds': seeds, 'ids': selected,
                'vertices': vertices, 'edges': edges, 'toggledOff': toggled_off}
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scratch is not None:
            bpy.data.scenes.remove(scratch)
