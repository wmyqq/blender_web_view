"""Strict native Blend from Shape adapter."""
import bpy,math
def _need(ok,text):
 if not ok: raise ValueError('从形态混合：'+text)
def apply_blend_shape(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','shape','blend','add'} and data['mode']=='v' and type(data['shape']) is str and data['shape'] not in ('','Basis') and type(data['add']) is bool,'参数或顶点模式无效')
 _need(type(data['blend']) in (int,float) and math.isfinite(data['blend']) and -1<=data['blend']<=1,'blend 必须在 -1 到 1')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(m.shape_keys is not None and m.shape_keys.key_blocks.get(data['shape']) is not None,'shape key 不存在或已过期');_need(not any(x.show_viewport for x in ob.modifiers) and not m.has_custom_normals,'活动修改器或自定义法线暂不支持')
 _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit,'网格超过上限')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(len(m.vertices))) and all(not v.hide for v in m.vertices),'必须选择全部可见顶点')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');r=bpy.ops.mesh.blend_from_shape(shape=data['shape'],blend=float(data['blend']),add=data['add']);_need('FINISHED' in r,'Blender 原生形态混合失败');bpy.ops.object.mode_set(mode='OBJECT');m.update();return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
