"""MESH-101 strict native Average Normals."""
import bpy,bmesh
def _need(x,m):
 if not x: raise ValueError('平均法线：'+m)
def _valid(o,d,*,editable,selectable,limit):
 _need(o and o.type=='MESH' and o.mode=='OBJECT' and not o.data.is_editmode and editable(o) and selectable and o.visible_get() and not o.hide_select,'需要可见可选本地网格');me=o.data;_need(not me.has_custom_normals and not me.shape_keys,'已有自定义法线或形态键尚不支持');_need(not any(m.show_viewport for m in o.modifiers),'带活动修改器暂不支持');_need(type(d) is dict and set(d)=={'mode','ids','averageType','weight','threshold'} and d['mode']=='f','需要面模式和平均法线参数');ids=d['ids'];_need(type(ids) is list and 1<=len(ids)<=2000 and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(me.polygons) for i in ids),'面选择已失效');_need(d['averageType'] in {'CUSTOM_NORMAL','FACE_AREA','CORNER_ANGLE'},'平均类型无效');_need(type(d['weight']) is int and 0<=d['weight']<=100,'权重必须为0–100整数');_need(type(d['threshold']) in (int,float) and 0<=d['threshold']<=10,'阈值无效');_need(all(not me.polygons[i].hide for i in ids) and all(not me.vertices[v].hide for i in ids for v in me.polygons[i].vertices),'选择含隐藏元素');return me
def apply_average_normals(o,d,*,editable=lambda _:True,selectable=True,limit=30000):
 me=_valid(o,d,editable=editable,selectable=selectable,limit=limit);ids=list(d['ids']);before=(len(me.vertices),len(me.edges),len(me.polygons),len(me.loops));sc=bpy.data.scenes.new('Web Average Normals Scratch');pm=me.copy();p=bpy.data.objects.new('Web Average Normals Scratch',pm);sc.collection.objects.link(p);ly=sc.view_layers[0];ly.objects.active=p;p.select_set(True,view_layer=ly)
 try:
  with bpy.context.temp_override(scene=sc,view_layer=ly,active_object=p,object=p):
   _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入隔离编辑模式');bm=bmesh.from_edit_mesh(pm);bm.faces.ensure_lookup_table();bm.faces.index_update();[setattr(f,'select',f.index in ids) for f in bm.faces];bmesh.update_edit_mesh(pm,destructive=False)
   with bpy.context.temp_override(edit_object=p):r=bpy.ops.mesh.average_normals(average_type=d['averageType'],weight=d['weight'],threshold=d['threshold'])
   _need('FINISHED' in r,'原生平均法线未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束隔离编辑模式')
  pm.update();after=(len(pm.vertices),len(pm.edges),len(pm.polygons),len(pm.loops));_need(after==before and pm.has_custom_normals,'原生结果未生成自定义法线或改变拓扑');out=bmesh.new(use_operators=True)
  try:out.from_mesh(pm);out.to_mesh(me)
  finally:out.free()
  me.update();_need((len(me.vertices),len(me.edges),len(me.polygons),len(me.loops))==after and me.has_custom_normals,'回写自定义法线不一致');return {'mode':'f','faces':ids,'averageType':d['averageType'],'weight':d['weight'],'threshold':d['threshold'],'selected':ids}
 finally:bpy.data.objects.remove(p,do_unlink=True);bpy.data.meshes.remove(pm);bpy.data.scenes.remove(sc)
