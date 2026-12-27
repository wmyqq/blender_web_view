"""MESH-88 strict native Offset Edge Loops.

Blender's native mesh.offset_edge_loops runs on a disposable scene. This leaf
has no geometric approximation and publishes only after native readback.
"""
import bpy
import bmesh

def _need(ok, message):
    if not ok: raise ValueError('边循环偏移：' + message)

def _validate(ob, data, *, editable, selectable, limit):
    _need(ob is not None and ob.type == 'MESH' and ob.mode == 'OBJECT'
          and not ob.data.is_editmode and editable(ob) and selectable
          and ob.visible_get() and not ob.hide_select, '需要可见可选的本地原始网格')
    me=ob.data
    _need(not me.has_custom_normals and not me.shape_keys, '自定义分裂法线或形态键尚不支持')
    _need(not any(m.show_viewport for m in ob.modifiers), '带活动修改器的网格暂不支持')
    _need(max(len(me.vertices),len(me.edges),len(me.polygons))<=limit and len(me.loops)<=limit*4,
          '网格超过编辑上限')
    _need(type(data) is dict and set(data)=={'mode','ids','capEndpoint'} and data['mode']=='e',
          '需要边模式、边 ID 和封端开关')
    ids=data['ids']
    _need(type(ids) is list and 1<=len(ids)<=64 and len(ids)==len(set(ids)) and
          all(type(i) is int and 0<=i<len(me.edges) for i in ids), '边选择已失效')
    _need(type(data['capEndpoint']) is bool, '封端开关必须为布尔值')
    _need(all(not me.edges[i].hide for i in ids)
          and all(not me.vertices[v].hide for i in ids for v in me.edges[i].vertices),
          '选择含隐藏边或顶点')
    _need(all(len(p.vertices)==4 and not p.hide for p in me.polygons), '首版仅支持可见全四边面')
    return me

def apply_offset_edge_loops(ob, data, *, editable=lambda _:True, selectable=True, limit=30000):
    source=_validate(ob,data,editable=editable,selectable=selectable,limit=limit)
    ids=list(data['ids']);cap=data['capEndpoint']
    before=(len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))
    scratch=bpy.data.scenes.new('Web Offset Edge Loops Scratch')
    probe_mesh=source.copy();probe=bpy.data.objects.new('Web Offset Edge Loops Scratch',probe_mesh);scratch.collection.objects.link(probe)
    layer=scratch.view_layers[0];layer.objects.active=probe;probe.select_set(True,view_layer=layer)
    try:
        with bpy.context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
            _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'), '无法进入隔离编辑模式')
            bm=bmesh.from_edit_mesh(probe_mesh);bm.edges.ensure_lookup_table();bm.edges.index_update()
            for e in bm.edges:e.select=False
            for i in ids:bm.edges[i].select=True
            bm.select_flush_mode();bmesh.update_edit_mesh(probe_mesh,destructive=False)
            with bpy.context.temp_override(edit_object=probe): result=bpy.ops.mesh.offset_edge_loops(use_cap_endpoint=cap)
            _need('FINISHED' in result, 'Blender 原生边循环偏移未完成')
            _need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'), '无法结束隔离编辑模式')
        probe_mesh.update()
        after=(len(probe_mesh.vertices),len(probe_mesh.edges),len(probe_mesh.polygons),len(probe_mesh.loops))
        _need(after[0]>before[0] and after[1]>before[1] and after[2]>=before[2]
              and all(3<=len(p.vertices)<=5 for p in probe_mesh.polygons), '原生结果超出受限拓扑范围')
        _need(max(after[0],after[1],after[2])<=limit and after[3]<=limit*4, '偏移结果超过编辑上限')
        out=bmesh.new(use_operators=True)
        try: out.from_mesh(probe_mesh);out.to_mesh(source)
        finally: out.free()
        source.update()
        _need((len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))==after, '原生结果回写计数不一致')
        return {'mode':'e','sourceEdges':ids,'capEndpoint':cap,'before':list(before),'after':list(after),
                'selected':[e.index for e in source.edges if e.select]}
    finally:
        bpy.data.objects.remove(probe,do_unlink=True);bpy.data.meshes.remove(probe_mesh);bpy.data.scenes.remove(scratch)
