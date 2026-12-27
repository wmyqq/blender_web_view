"""MESH-90 strict native Fill Holes leaf."""
import bpy,bmesh

def _need(ok,msg):
    if not ok: raise ValueError('填充孔洞：'+msg)

def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode
          and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见可选本地网格')
    me=ob.data;_need(not me.has_custom_normals and not me.shape_keys,'自定义法线或形态键尚不支持')
    _need(not any(m.show_viewport for m in ob.modifiers),'带活动修改器暂不支持')
    _need(max(len(me.vertices),len(me.edges),len(me.polygons))<=limit and len(me.loops)<=limit*4,'网格超过编辑上限')
    _need(type(data) is dict and set(data)=={'mode','ids','sides'} and data['mode']=='e','需要边模式、孔洞边界边和边数上限')
    ids=data['ids'];_need(type(ids) is list and 3<=len(ids)<=2000 and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(me.edges) for i in ids),'边选择已失效')
    _need(type(data['sides']) is int and 3<=data['sides']<=1000,'孔洞边数上限必须为3–1000')
    temp=bmesh.new();temp.from_mesh(me);temp.edges.ensure_lookup_table();temp.edges.index_update();boundary=[e.index for e in temp.edges if len(e.link_faces)==1];temp.free()
    _need(set(ids)==set(boundary),'首版要求精确选择全部边界边')
    _need(all(not me.edges[i].hide for i in ids) and all(not me.vertices[v].hide for i in ids for v in me.edges[i].vertices),'孔洞边界含隐藏元素')
    return me

def apply_fill_holes(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    source=_validate(ob,data,editable=editable,selectable=selectable,limit=limit);ids=list(data['ids']);sides=data['sides']
    before=(len(source.vertices),len(source.edges),len(source.polygons),len(source.loops));scratch=bpy.data.scenes.new('Web Fill Holes Scratch');pm=source.copy();probe=bpy.data.objects.new('Web Fill Holes Scratch',pm);scratch.collection.objects.link(probe);layer=scratch.view_layers[0];layer.objects.active=probe;probe.select_set(True,view_layer=layer)
    try:
      with bpy.context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
        _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.edges.ensure_lookup_table();bm.edges.index_update()
        for e in bm.edges:e.select=True
        bm.select_flush_mode();bmesh.update_edit_mesh(pm,destructive=False)
        with bpy.context.temp_override(edit_object=probe):result=bpy.ops.mesh.fill_holes(sides=sides)
        _need('FINISHED' in result,'Blender 原生填充孔洞未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
      pm.update();after=(len(pm.vertices),len(pm.edges),len(pm.polygons),len(pm.loops));_need(after[0]==before[0] and after[1]==before[1] and after[2]>before[2],'原生填充未产生受控面');_need(max(len(p.vertices) for p in pm.polygons)<=sides,'结果面超过边数上限')
      out=bmesh.new(use_operators=True)
      try:out.from_mesh(pm);out.to_mesh(source)
      finally:out.free()
      source.update();_need((len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))==after,'原生结果回写计数不一致')
      return {'mode':'e','sides':sides,'boundaryEdges':ids,'before':list(before),'after':list(after),'selected':[p.index for p in source.polygons if p.select]}
    finally:
      bpy.data.objects.remove(probe,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(scratch)
