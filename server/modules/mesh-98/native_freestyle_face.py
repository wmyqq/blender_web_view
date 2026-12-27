"""MESH-98 native Mark/Clear Freestyle Face."""
import bpy,bmesh
def _need(x,m):
 if not x: raise ValueError('Freestyle面：'+m)
def _valid(o,d,*,editable,selectable,limit):
 _need(o and o.type=='MESH' and o.mode=='OBJECT' and not o.data.is_editmode and editable(o) and selectable and o.visible_get() and not o.hide_select,'需要可见可选本地网格');me=o.data;_need(not me.has_custom_normals and not me.shape_keys,'自定义法线或形态键尚不支持');_need(not any(m.show_viewport for m in o.modifiers),'带活动修改器暂不支持');_need(type(d) is dict and set(d)=={'mode','ids','clear'} and d['mode']=='f','需要面模式、面选择和清除开关');ids=d['ids'];_need(type(ids) is list and 1<=len(ids)<=2000 and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(me.polygons) for i in ids),'面选择已失效');_need(type(d['clear']) is bool,'清除开关必须为布尔值');_need(all(not me.polygons[i].hide for i in ids) and all(not me.vertices[v].hide for i in ids for v in me.polygons[i].vertices),'选择含隐藏元素');return me
def apply_freestyle_face(o,d,*,editable=lambda _:True,selectable=True,limit=30000):
 me=_valid(o,d,editable=editable,selectable=selectable,limit=limit);ids=list(d['ids']);clear=d['clear'];before=[bool(f.use_freestyle_mark) for f in me.polygons];sc=bpy.data.scenes.new('Web Freestyle Face Scratch');pm=me.copy();p=bpy.data.objects.new('Web Freestyle Face Scratch',pm);sc.collection.objects.link(p);ly=sc.view_layers[0];ly.objects.active=p;p.select_set(True,view_layer=ly)
 try:
  with bpy.context.temp_override(scene=sc,view_layer=ly,active_object=p,object=p):
   _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.faces.ensure_lookup_table();bm.faces.index_update();[setattr(f,'select',f.index in ids) for f in bm.faces];bmesh.update_edit_mesh(pm,destructive=False)
   with bpy.context.temp_override(edit_object=p):r=bpy.ops.mesh.mark_freestyle_face(clear=clear)
   _need('FINISHED' in r,'原生操作未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
  after=[bool(f.use_freestyle_mark) for f in pm.polygons];exp=before[:]
  for i in ids:exp[i]=not clear
  _need(after==exp,'标记回读不一致');out=bmesh.new(use_operators=True)
  try:out.from_mesh(pm);out.to_mesh(me)
  finally:out.free()
  me.update();_need([bool(f.use_freestyle_mark) for f in me.polygons]==exp,'回写不一致');return {'mode':'f','clear':clear,'selected':ids,'marked':[i for i,v in enumerate(exp) if v]}
 finally:bpy.data.objects.remove(p,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(sc)
