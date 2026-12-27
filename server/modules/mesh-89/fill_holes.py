"""Native Mesh Fill Holes adapter for all visible boundary loops."""
import bpy, math, bmesh
def _need(ok,text):
 if not ok: raise ValueError('填充孔洞：'+text)
def _boundary_count(m):
 b=bmesh.new();b.from_mesh(m);n=sum(len(e.link_faces)==1 for e in b.edges);b.free();return n

def apply_fill_holes(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','sides'} and data['mode']=='e' and type(data['sides']) is int and 3<=data['sides']<=256,'需要边模式和 3–256 边界边数')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过编辑上限')
 _need(all(not v.hide for v in m.vertices) and all(not e.hide for e in m.edges) and all(not f.hide for f in m.polygons),'不支持隐藏网格元素')
 boundary=_boundary_count(m);_need(boundary>=3,'网格没有可填充的边界')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
  result=bpy.ops.mesh.fill_holes(sides=data['sides']);_need('FINISHED' in result,'Blender 原生填充失败')
  bpy.ops.object.mode_set(mode='OBJECT');m.update();_need(_boundary_count(m)<boundary,'原生操作未填充任何边界')
  return []
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
