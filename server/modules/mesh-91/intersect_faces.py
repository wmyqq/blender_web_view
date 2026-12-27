"""Strict native Intersect (Knife) adapter for two overlapping triangles."""
import math,bpy
def _need(ok,text):
 if not ok: raise ValueError('相交切割：'+text)
def apply_intersect_faces(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','separate_mode','threshold','solver'} and data['mode']=='f' and data['separate_mode'] in {'ALL','CUT','NONE'} and data['solver'] in {'FAST','EXACT'},'参数或面选择模式无效')
 th=data['threshold'];_need(type(th) in (int,float) and math.isfinite(th) and 0<=th<=1,'阈值必须在 0 到 1 之间')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过编辑上限')
 _need(all(len(f.vertices)==3 and not f.hide for f in m.polygons),'仅支持两个可见三角面')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(2)),'必须按顺序选择两个面')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
  result=bpy.ops.mesh.intersect(mode='SELECT',separate_mode=data['separate_mode'],threshold=float(th),solver=data['solver']);_need('FINISHED' in result,'Blender 原生相交失败')
  bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(len(m.vertices)>4 and len(m.polygons)>2,'原生相交未生成切割结果');return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
