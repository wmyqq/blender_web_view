import sys,json
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-93'))
from smooth_laplacian import apply_smooth_laplacian
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=[list(e.vertices) for e in m.edges],f=[list(f.vertices) for f in m.polygons],uv=[(u.name,[list(x.uv) for x in u.data]) for u in m.uv_layers])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.subdivide(number_cuts=1);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.vertices)));before=sig(o)
 for data,reason in [({'mode':'e','ids':ids,'repeat':1,'lambda_factor':.5,'lambda_border':.5,'use_x':1,'use_y':True,'use_z':True,'preserve_volume':False},'顶点模式'),({'mode':'v','ids':ids[:-1],'repeat':1,'lambda_factor':.5,'lambda_border':.5,'use_x':True,'use_y':True,'use_z':True,'preserve_volume':False},'全部'),({'mode':'v','ids':ids,'repeat':1,'lambda_factor':2,'lambda_border':.5,'use_x':True,'use_y':True,'use_z':True,'preserve_volume':False},'lambda_factor')]:
  try:apply_smooth_laplacian(o,data,editable=editable,selectable=True)
  except ValueError as e:assert reason in str(e),(reason,str(e))
  else:raise AssertionError(reason)
  assert sig(o)==before
 data={'mode':'v','ids':ids,'repeat':1,'lambda_factor':.5,'lambda_border':.5,'use_x':True,'use_y':True,'use_z':True,'preserve_volume':False};assert apply_smooth_laplacian(o,data,editable=editable,selectable=True)==ids
 assert sig(o)['v']!=before['v'];bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH93_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.vertices_smooth_laplacian(repeat=1,lambda_factor=.5,lambda_border=.5,use_x=True,use_y=True,use_z=True,preserve_volume=False);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH93_STOCK_PASS',bpy.app.version_string)
def inspect():print('MESH93_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
else:inspect()
