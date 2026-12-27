"""Strict native Screw adapter for a complete open profile wire."""
import bpy,math
def _need(ok,text):
 if not ok: raise ValueError('螺旋：'+text)
def apply_screw(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','steps','turns','center','axis'} and data['mode']=='e','参数或边模式无效')
 _need(type(data['steps']) is int and 3<=data['steps']<=256 and type(data['turns']) is int and 1<=data['turns']<=64,'steps/turns 范围无效')
 for k in ('center','axis'):
  v=data[k];_need(isinstance(v,list) and len(v)==3 and all(type(x) in (int,float) and math.isfinite(x) for x in v),k+' 必须是三维有限向量')
 _need(sum(x*x for x in data['axis'])>1e-12,'旋转轴不能为零')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过上限')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(len(m.edges))) and all(not e.hide for e in m.edges),'必须选择全部可见边')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');result=bpy.ops.mesh.screw(steps=data['steps'],turns=data['turns'],center=data['center'],axis=data['axis']);_need('FINISHED' in result,'Blender 原生螺旋失败');bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(len(m.vertices)>len(ids),'原生螺旋未生成结果');return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
