"""MESH-92 strict native Convex Hull leaf."""
import bpy,bmesh

def _need(ok,msg):
    if not ok: raise ValueError('凸包：'+msg)

def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见可选本地网格')
    me=ob.data;_need(not me.has_custom_normals and not me.shape_keys,'自定义法线或形态键尚不支持');_need(not any(m.show_viewport for m in ob.modifiers),'带活动修改器暂不支持')
    _need(max(len(me.vertices),len(me.edges),len(me.polygons))<=limit and len(me.loops)<=limit*4,'网格超过编辑上限')
    _need(type(data) is dict and set(data)=={'mode','ids'} and data['mode']=='v','需要顶点模式和完整点集')
    ids=data['ids'];_need(type(ids) is list and 4<=len(ids)<=limit and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(me.vertices) for i in ids),'顶点选择已失效')
    _need(set(ids)==set(range(len(me.vertices))),'首版要求选择全部原始顶点');_need(all(not v.hide for v in me.vertices),'选择含隐藏顶点')
    return me

def apply_convex_hull(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    source=_validate(ob,data,editable=editable,selectable=selectable,limit=limit);ids=list(data['ids']);before=(len(source.vertices),len(source.edges),len(source.polygons),len(source.loops));scratch=bpy.data.scenes.new('Web Convex Hull Scratch');pm=source.copy();probe=bpy.data.objects.new('Web Convex Hull Scratch',pm);scratch.collection.objects.link(probe);layer=scratch.view_layers[0];layer.objects.active=probe;probe.select_set(True,view_layer=layer)
    try:
      with bpy.context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
        _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.verts.ensure_lookup_table();bm.verts.index_update();
        for v in bm.verts:v.select=True
        bm.select_flush_mode();bmesh.update_edit_mesh(pm,destructive=False)
        with bpy.context.temp_override(edit_object=probe):result=bpy.ops.mesh.convex_hull(delete_unused=True,use_existing_faces=True,make_holes=False,join_triangles=True,uvs=False,vcols=False,seam=False,sharp=False,materials=False)
        _need('FINISHED' in result,'Blender 原生凸包未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
      pm.update();after=(len(pm.vertices),len(pm.edges),len(pm.polygons),len(pm.loops));_need(after[0]>=4 and after[1]>=6 and after[2]>=4 and all(3<=len(p.vertices)<=4 for p in pm.polygons),'原生凸包结果超出受限范围');_need(max(after[0],after[1],after[2])<=limit and after[3]<=limit*4,'凸包结果超过编辑上限')
      out=bmesh.new(use_operators=True)
      try:out.from_mesh(pm);out.to_mesh(source)
      finally:out.free()
      source.update();_need((len(source.vertices),len(source.edges),len(source.polygons),len(source.loops))==after,'原生结果回写计数不一致')
      return {'mode':'v','sourceVertices':ids,'before':list(before),'after':list(after),'selected':[v.index for v in source.vertices if v.select]}
    finally:
      bpy.data.objects.remove(probe,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(scratch)
