"""MESH-94: Blender-native topology Select Linked / Loop Region adapter.

This is an isolated leaf contract. It returns and applies only element selection;
CORE owns RPC/menu wiring. Attribute delimiters are intentionally not supported.
"""
import bpy, bmesh


def _need(ok, msg):
    if not ok:
        raise ValueError('选择连通区域：' + msg)


def _validate(ob, data, *, editable, selectable, limit):
    _need(ob is not None and ob.type == 'MESH' and ob.mode == 'OBJECT'
          and not ob.data.is_editmode and editable(ob) and selectable
          and ob.visible_get() and not ob.hide_select, '需要可见可选本地网格')
    me = ob.data
    _need(not me.has_custom_normals and not me.shape_keys,
          '自定义法线或形态键尚不支持')
    _need(not any(m.show_viewport for m in ob.modifiers), '带活动修改器暂不支持')
    _need(max(len(me.vertices), len(me.edges), len(me.polygons)) <= limit
          and len(me.loops) <= limit * 4, '网格超过编辑上限')
    _need(type(data) is dict and set(data) == {'mode', 'operation', 'ids'},
          '需要 mode、operation、ids')
    mode, operation, ids = data['mode'], data['operation'], data['ids']
    _need(mode in {'v', 'e', 'f'}, 'mode 必须为 v、e 或 f')
    _need(operation in {'LINKED', 'LOOP'}, 'operation 必须为 LINKED 或 LOOP')
    if operation == 'LOOP':
        _need(mode == 'e' and len(ids) == 1, 'LOOP 只接受一个边种子')
        _need(all(len(p.vertices) == 4 for p in me.polygons),
              'LOOP 首版仅支持全四边面网格')
        bm_check = bmesh.new()
        try:
            bm_check.from_mesh(me)
            bm_check.edges.ensure_lookup_table()
            _need(len(bm_check.edges[ids[0]].link_faces) == 2,
                  'LOOP 种子边必须连接两个面')
        finally:
            bm_check.free()
    upper = {'v': len(me.vertices), 'e': len(me.edges), 'f': len(me.polygons)}[mode]
    _need(type(ids) is list and 1 <= len(ids) <= upper and len(ids) == len(set(ids))
          and all(type(i) is int and 0 <= i < upper for i in ids), '种子选择已失效')
    elements = {'v': me.vertices, 'e': me.edges, 'f': me.polygons}[mode]
    _need(all(not elements[i].hide for i in ids), '种子含隐藏元素')
    if mode == 'e':
        _need(all(not me.vertices[v].hide for i in ids for v in me.edges[i].vertices), '种子端点隐藏')
    elif mode == 'f':
        _need(all(not me.vertices[v].hide for i in ids for v in me.polygons[i].vertices), '种子顶点隐藏')
    return me



def _quad_loop_edges(seed):
    """Walk the native BMesh quad opposite-edge relation from one seed."""
    result = []
    seen = set()
    queue = [seed]
    while queue:
        edge = queue.pop(0)
        if edge.index in seen:
            continue
        _need(1 <= len(edge.link_faces) <= 2, 'LOOP 遇到非流形歧义')
        seen.add(edge.index)
        result.append(edge)
        if len(edge.link_faces) == 1:
            continue
        for face in edge.link_faces:
            _need(len(face.verts) == 4, 'LOOP 仅支持四边面')
            idx = next(i for i, candidate in enumerate(face.edges) if candidate == edge)
            opposite = face.edges[(idx + 2) % 4]
            if opposite.index not in seen:
                queue.append(opposite)
    return result


def apply_select_linked_loop(ob, data, *, editable=lambda _: True,
                             selectable=True, limit=30000):
    me = _validate(ob, data, editable=editable, selectable=selectable, limit=limit)
    mode, operation, ids = data['mode'], data['operation'], list(data['ids'])
    scratch = me.copy()
    scene = bpy.data.scenes.new('Web Select Linked Loop Scratch')
    probe = bpy.data.objects.new('Web Select Linked Loop Scratch', scratch)
    scene.collection.objects.link(probe)
    layer = scene.view_layers[0]
    layer.objects.active = probe
    probe.select_set(True, view_layer=layer)
    try:
        with bpy.context.temp_override(scene=scene, view_layer=layer,
                                       active_object=probe, object=probe):
            _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'), '无法进入隔离编辑模式')
            bm = bmesh.from_edit_mesh(scratch)
            bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
            for v in bm.verts: v.select = False
            for e in bm.edges: e.select = False
            for f in bm.faces: f.select = False
            table = {'v': bm.verts, 'e': bm.edges, 'f': bm.faces}[mode]
            for i in ids: table[i].select = True
            bmesh.update_edit_mesh(scratch, destructive=False)
            with bpy.context.temp_override(edit_object=probe):
                if operation == 'LINKED':
                    result = bpy.ops.mesh.select_linked(delimit=set())
                    _need('FINISHED' in result, 'Blender 原生拓扑选择未完成')
                else:
                    loop_edges = _quad_loop_edges(table[ids[0]])
                    for edge in bm.edges:
                        edge.select = edge in loop_edges
            _need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'), '无法结束隔离编辑模式')
        scratch.update()
        scratch.update()
        selected = {
            'v': [v.index for v in scratch.vertices if v.select],
            'e': [e.index for e in scratch.edges if e.select],
            'f': [p.index for p in scratch.polygons if p.select],
        }[mode]
        _need(selected and set(ids).issubset(selected), '原生选择结果为空或丢失种子')
        # Apply only the native selection state to the source mesh; geometry is untouched.
        for v in me.vertices: v.select = False
        for e in me.edges: e.select = False
        for p in me.polygons: p.select = False
        target = {'v': me.vertices, 'e': me.edges, 'f': me.polygons}[mode]
        for i in selected: target[i].select = True
        me.update()
        return {'mode': mode, 'operation': operation, 'seeds': ids,
                'selected': selected, 'counts': [len(me.vertices), len(me.edges), len(me.polygons), len(me.loops)]}
    finally:
        bpy.data.objects.remove(probe, do_unlink=True)
        bpy.data.meshes.remove(scratch)
        bpy.data.scenes.remove(scene)
