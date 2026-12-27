"""Blender-native Laplacian Smooth adapter."""
import bpy,math
def _need(ok,text):
 if not ok: raise ValueError('拉普拉斯平滑：'+text)
def apply_smooth_laplacian(ob,data,*,editable,selectable,limit=30000):
 _need(type(data) is dict and set(data)=={'mode','ids','repeat','lambda_factor','lambda_border','use_x','use_y','use_z','preserve_volume'} and data['mode']=='v','需要顶点模式和完整参数')
 _need(type(data['repeat']) is int and 1<=data['repeat']<=10,'repeat 必须是 1–10')
 for k in ('lambda_factor','lambda_border'):
  v=data[k];_need(type(v) in (int,float) and math.isfinite(v) and 0<=v<=1,k+' 必须在 0 到 1')
 _need(all(type(data[k]) is bool for k in ('use_x','use_y','use_z','preserve_volume')) and any(data[k] for k in ('use_x','use_y','use_z')),'轴参数无效')
 _need(ob and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选本地网格')
 m=ob.data;_need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过编辑上限')
 ids=data['ids'];_need(type(ids) is list and len(ids)==len(m.vertices) and len(set(ids))==len(ids) and all(type(i) is int and i==n for n,i in enumerate(ids)),'必须选择全部有效顶点')
 _need(all(not v.hide for v in m.vertices),'不支持隐藏顶点')
 layer=bpy.context.view_layer;before=tuple(o for o in layer.objects if o.select_get());active=layer.objects.active
 try:
  for o in before:o.select_set(False)
  ob.select_set(True);layer.objects.active=ob;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
  result=bpy.ops.mesh.vertices_smooth_laplacian(repeat=data['repeat'],lambda_factor=float(data['lambda_factor']),lambda_border=float(data['lambda_border']),use_x=data['use_x'],use_y=data['use_y'],use_z=data['use_z'],preserve_volume=data['preserve_volume']);_need('FINISHED' in result,'Blender 原生平滑失败')
  bpy.ops.object.mode_set(mode='OBJECT');m.update();return list(ids)
 finally:
  if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False)
  for o in before:o.select_set(True)
  if active and active.name in layer.objects:layer.objects.active=active
