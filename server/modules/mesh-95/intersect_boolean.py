"""Strict native Intersect Boolean adapter for two closed components."""
import bpy,math
def _need(ok,text):
 if not ok: raise ValueError('相交布尔：'+text)
def apply_intersect_boolean(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','operation','use_swap','use_self','threshold','solver'} and data['mode']=='f' and data['operation'] in {'INTERSECT','UNION','DIFFERENCE'} and data['solver'] in {'FAST','EXACT'} and type(data['use_swap']) is bool and type(data['use_self']) is bool,'参数或面模式无效')
 _need(type(data['threshold']) in (int,float) and math.isfinite(data['threshold']) and 0<=data['threshold']<=1,'阈值无效')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4 and all(not f.hide and len(f.vertices)==4 for f in m.polygons),'仅支持可见四边面网格')
 ids=data['ids'];_need(type(ids) is list and len(ids)>=6 and len(set(ids))==len(ids) and all(type(i) is int and 0<=i<len(m.polygons) for i in ids),'面选择无效')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
  for i in ids:m.polygons[i].select=True
  bpy.ops.object.mode_set(mode='EDIT')
  result=bpy.ops.mesh.intersect_boolean(operation=data['operation'],use_swap=data['use_swap'],use_self=data['use_self'],threshold=float(data['threshold']),solver=data['solver']);_need('FINISHED' in result,'Blender 原生布尔相交失败')
  bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(len(m.polygons)>0,'原生布尔结果为空');return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
