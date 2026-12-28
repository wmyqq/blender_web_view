"""MESH-106 strict native Blender Fill Grid leaf."""
import bpy,bmesh

def _need(ok,msg):
    if not ok: raise ValueError('网格填充：'+msg)

def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见可选本地网格')
    me=ob.data;_need(not me.has_custom_normals and not me.shape_keys,'自定义法线或形态键尚不支持');_need(not any(m.show_viewport for m in ob.modifiers),'带活动修改器暂不支持')
    _need(max(len(me.vertices),len(me.edges),len(me.polygons))<=limit and len(me.loops)<=limit*4,'网格超过编辑上限')
    _need(type(data) is dict and set(data)=={'mode','ids','span','offset','use_interp_simple'} and data['mode']=='e','需要边模式、边界边和 Fill Grid 参数')
    ids=data['ids'];_need(type(ids) is list and 4<=len(ids)<=512 and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(me.edges) for i in ids),'边选择已失效')
    _need(type(data['span']) is int and 1<=data['span']<=1000 and type(data['offset']) is int and -1000<=data['offset']<=1000 and type(data['use_interp_simple']) is bool,'Fill Grid 参数无效')
    bm=bmesh.new();bm.from_mesh(me)
    try:
        bm.edges.ensure_lookup_table();bm.edges.index_update();picked=[bm.edges[i] for i in ids]
        _need(all(not e.hide and len(e.link_faces)==1 and all(not v.hide for v in e.verts) for e in picked),'选择必须是可见边界边')
        adj={}
        for e in picked:
            for v in e.verts:adj.setdefault(v,[]).append(e)
        _need(all(len(es)==2 for es in adj.values()),'选择必须组成单一闭合边界环')
        start=min(picked,key=lambda e:e.index);cur=start.verts[0];edge=start;seen=set()
        while edge not in seen:
            seen.add(edge);cur=edge.other_vert(cur);edge=next((x for x in adj[cur] if x not in seen),None)
            if edge is None:break
        _need(len(seen)==len(picked) and cur==start.verts[0],'边界环不完整或含分支')
    finally: bm.free()
    return me

def apply_fill_grid(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    source=_validate(ob,data,editable=editable,selectable=selectable,limit=limit);ids=list(data['ids']);span=data['span'];offset=data['offset'];simple=data['use_interp_simple']
    before=(len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))
    scratch=bpy.data.scenes.new('Web Fill Grid Scratch');pm=source.copy();probe=bpy.data.objects.new('Web Fill Grid Scratch',pm);scratch.collection.objects.link(probe);layer=scratch.view_layers[0];layer.objects.active=probe;probe.select_set(True,view_layer=layer)
    try:
      with bpy.context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
        _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.edges.ensure_lookup_table();bm.edges.index_update()
        for e in bm.edges:e.select=False
        for i in ids:bm.edges[i].select=True
        bm.select_flush_mode();bmesh.update_edit_mesh(pm,destructive=False)
        with bpy.context.temp_override(edit_object=probe):result=bpy.ops.mesh.fill_grid(span=span,offset=offset,use_interp_simple=simple)
        _need('FINISHED' in result,'Blender 原生 Fill Grid 未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
      pm.update();after=(len(pm.vertices),len(pm.edges),len(pm.polygons),len(pm.loops))
      _need(after[0]>before[0] and after[1]>before[1] and after[2]>before[2],'原生 Fill Grid 未生成受控拓扑')
      _need(max(after[0],after[1],after[2])<=limit and after[3]<=limit*4,'Fill Grid 结果超过编辑上限')
      _need(all(3<=len(p.vertices)<=4 for p in pm.polygons),'结果包含非三角/四边面')
      out=bmesh.new(use_operators=True)
      try:out.from_mesh(pm);out.to_mesh(source)
      finally:out.free()
      source.update();_need((len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))==after,'原生结果回写计数不一致')
      return {'mode':'e','sourceEdges':ids,'span':span,'offset':offset,'use_interp_simple':simple,'before':list(before),'after':list(after),'added':[after[i]-before[i] for i in range(4)],'selected':[f.index for f in source.polygons if f.select]}
    finally:
      bpy.data.objects.remove(probe,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(scratch)
