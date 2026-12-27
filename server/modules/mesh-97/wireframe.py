"""Strict native Wireframe adapter."""
import bpy,math
def _need(ok,text):
 if not ok: raise ValueError('线框化：'+text)
def apply_wireframe(ob,data,*,editable,selectable,limit=30000):
 keys={'mode','ids','use_boundary','use_even_offset','use_relative_offset','use_replace','thickness','offset','use_crease','crease_weight'}
 _need(type(data) is dict and set(data)==keys and data['mode']=='f' and all(type(data[k]) is bool for k in keys-{'mode','ids','thickness','offset','crease_weight'}),'参数或面模式无效')
 for k in ('thickness','offset','crease_weight'):
  _need(type(data[k]) in (int,float) and math.isfinite(data[k]),k+' 必须是有限数')
 _need(data['thickness']>=0 and 0<=data['crease_weight']<=1,'数值范围无效')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过上限')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(len(m.polygons))) and all(not f.hide for f in m.polygons),'必须选择全部可见面')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
  result=bpy.ops.mesh.wireframe(use_boundary=data['use_boundary'],use_even_offset=data['use_even_offset'],use_relative_offset=data['use_relative_offset'],use_replace=data['use_replace'],thickness=float(data['thickness']),offset=float(data['offset']),use_crease=data['use_crease'],crease_weight=float(data['crease_weight']));_need('FINISHED' in result,'Blender 原生线框化失败')
  bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(len(m.polygons)>len(ids),'原生线框化未产生面');return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
