import sys,json
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-87'))
from sharpness_by_angle import apply_sharpness_by_angle
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=[(list(e.vertices),e.use_edge_sharp,e.use_seam) for e in m.edges],f=[(list(f.vertices),f.material_index) for f in m.polygons],uv=[(u.name,[list(x.uv) for x in u.data]) for u in m.uv_layers])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';u=o.data.uv_layers.active;u.data[0].uv=(.2,.3);o.data.edges[0].use_edge_sharp=True
 bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.edges)));before=sig(o)
 for data,reason in [({'mode':'v','ids':ids,'angle':.5,'extend':False},'边选择'),({'mode':'e','ids':ids[:-1],'angle':.5,'extend':False},'全部'),({'mode':'e','ids':ids,'angle':4,'extend':False},'角度')]:
  try:apply_sharpness_by_angle(o,data,editable=editable,selectable=True)
  except ValueError as exc:assert reason in str(exc),(reason,str(exc))
  else:raise AssertionError(reason)
  assert sig(o)==before
 try:apply_sharpness_by_angle(o,{'mode':'e','ids':ids,'angle':.5,'extend':False},editable=editable,selectable=True)
 except Exception as e:raise
 assert all(e[1] for e in sig(o)['e']);bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH87_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.set_sharpness_by_angle(angle=.5,extend=False);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH87_STOCK_PASS',bpy.app.version_string)
def inspect():print('MESH87_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
else:inspect()
