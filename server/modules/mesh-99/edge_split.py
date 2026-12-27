"""Native topology Edge Split operation."""
import bpy
def _need(ok,text):
 if not ok: raise ValueError('拆边：'+text)
def apply_edge_split(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','type'} and data['mode']=='e' and data['type'] in {'EDGE','VERT'},'参数或边模式无效')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过上限')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(len(m.edges))) and all(not e.hide for e in m.edges),'必须选择全部可见边')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');result=bpy.ops.mesh.edge_split(type=data['type']);_need('FINISHED' in result,'Blender 原生拆边失败');bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(len(m.vertices)>len(ids)//2,'原生拆边未生成结果');return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
