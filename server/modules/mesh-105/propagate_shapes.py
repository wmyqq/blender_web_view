"""Strict native Propagate Shape to All adapter."""
import bpy
def _need(ok,text):
 if not ok: raise ValueError('传播形态：'+text)
def apply_propagate_shapes(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids'} and data['mode']=='v','仅支持顶点模式')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(m.shape_keys is not None and len(m.shape_keys.key_blocks)>=2 and ob.active_shape_key_index>0,'需要活动的非 Basis Shape Key')
 _need(not any(x.show_viewport for x in ob.modifiers) and not m.has_custom_normals,'活动修改器或自定义法线暂不支持')
 ids=data['ids'];_need(type(ids) is list and ids==list(range(len(m.vertices))) and all(not v.hide for v in m.vertices),'必须选择全部可见顶点')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');r=bpy.ops.mesh.shape_propagate_to_all();_need('FINISHED' in r,'Blender 原生传播失败');bpy.ops.object.mode_set(mode='OBJECT');m.update();return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
