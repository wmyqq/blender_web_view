"""MESH-96 strict native Edge Collapse."""
import bpy,bmesh
def _need(x,m):
 if not x: raise ValueError('塌陷边：'+m)
def _validate(o,d,*,editable,selectable,limit):
 _need(o and o.type=='MESH' and o.mode=='OBJECT' and not o.data.is_editmode and editable(o) and selectable and o.visible_get() and not o.hide_select,'需要可见可选本地网格');me=o.data;_need(not me.has_custom_normals and not me.shape_keys,'自定义法线或形态键尚不支持');_need(not any(m.show_viewport for m in o.modifiers),'带活动修改器暂不支持');_need(max(len(me.vertices),len(me.edges),len(me.polygons))<=limit and len(me.loops)<=limit*4,'网格超过编辑上限');_need(type(d) is dict and set(d)=={'mode','ids'} and d['mode']=='e','需要边模式和一个边');ids=d['ids'];_need(type(ids) is list and len(ids)==1 and type(ids[0]) is int and 0<=ids[0]<len(me.edges),'仅支持一个有效边');i=ids[0];_need(not me.edges[i].hide and all(not me.vertices[v].hide for v in me.edges[i].vertices),'选择含隐藏元素');return me
def apply_edge_collapse(o,d,*,editable=lambda _:True,selectable=True,limit=30000):
 me=_validate(o,d,editable=editable,selectable=selectable,limit=limit);ids=list(d['ids']);before=(len(me.vertices),len(me.edges),len(me.polygons),len(me.loops));sc=bpy.data.scenes.new('Web Edge Collapse Scratch');pm=me.copy();p=bpy.data.objects.new('Web Edge Collapse Scratch',pm);sc.collection.objects.link(p);ly=sc.view_layers[0];ly.objects.active=p;p.select_set(True,view_layer=ly)
 try:
  with bpy.context.temp_override(scene=sc,view_layer=ly,active_object=p,object=p):
   _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.edges.ensure_lookup_table();bm.edges.index_update();[setattr(e,'select',e.index in ids) for e in bm.edges];bmesh.update_edit_mesh(pm,destructive=False)
   with bpy.context.temp_override(edit_object=p):r=bpy.ops.mesh.edge_collapse()
   _need('FINISHED' in r,'原生塌陷边未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
  pm.update();after=(len(pm.vertices),len(pm.edges),len(pm.polygons),len(pm.loops));_need(after[0]<before[0] and after[1]<before[1] and after[2]>0 and all(3<=len(f.vertices)<=4 for f in pm.polygons),'原生结果超出受限范围');out=bmesh.new(use_operators=True)
  try:out.from_mesh(pm);out.to_mesh(me)
  finally:out.free()
  me.update();_need((len(me.vertices),len(me.edges),len(me.polygons),len(me.loops))==after,'回写计数不一致');return {'mode':'e','sourceEdges':ids,'before':list(before),'after':list(after),'selected':[e.index for e in me.edges if e.select]}
 finally:bpy.data.objects.remove(p,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(sc)
