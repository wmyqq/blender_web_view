import sys,json
from pathlib import Path
import bpy,bmesh
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-89'))
from fill_holes import apply_fill_holes
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=[list(e.vertices) for e in m.edges],f=[list(f.vertices) for f in m.polygons])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';bpy.context.view_layer.objects.active=o
 bm=bmesh.new();bm.from_mesh(o.data);top=max(bm.faces,key=lambda f:f.calc_center_median().z);bmesh.ops.delete(bm,geom=[top],context='FACES');bm.to_mesh(o.data);bm.free();o.data.update();bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];before=sig(o);bm=bmesh.new();bm.from_mesh(o.data);boundary=sum(len(e.link_faces)==1 for e in bm.edges);bm.free();assert boundary==4
 for data,reason in [({'mode':'v','sides':0},'边模式'),({'mode':'e','sides':2},'3–256')]:
  try:apply_fill_holes(o,data,editable=editable,selectable=True)
  except ValueError as e:assert reason in str(e)
  else:raise AssertionError(reason)
  assert sig(o)==before
 assert apply_fill_holes(o,{'mode':'e','sides':4},editable=editable,selectable=True)==[]
 bm=bmesh.new();bm.from_mesh(o.data);assert sum(len(e.link_faces)==1 for e in bm.edges)==0;bm.free()
 bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH89_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.fill_holes(sides=4);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH89_STOCK_PASS',bpy.app.version_string)
def inspect():print('MESH89_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
else:inspect()
