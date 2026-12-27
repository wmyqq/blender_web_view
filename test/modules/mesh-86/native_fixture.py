import sys,json
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-86'))
from unsubdivide import apply_unsubdivide
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=len(m.vertices),e=len(m.edges),f=len(m.polygons),verts=[list(v.co) for v in m.vertices],faces=sorted(tuple(sorted(f.vertices)) for f in m.polygons),mat=[f.material_index for f in m.polygons])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object
 bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.subdivide(number_cuts=1);bpy.ops.object.mode_set(mode='OBJECT');o.name='Target'; [o.data.uv_layers.remove(layer) for layer in list(o.data.uv_layers)];bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];before=sig(o);ids=list(range(len(o.data.edges)))
 for data,reason in [({'mode':'v','ids':ids,'iterations':1},'边选择'),({'mode':'e','ids':ids[:-1],'iterations':1},'全部'),({'mode':'e','ids':ids,'iterations':0},'1–2'),({'mode':'e','ids':ids+[0],'iterations':1},'全部')]:
  try: apply_unsubdivide(o,data,editable=editable,selectable=True)
  except ValueError as exc: assert reason in str(exc),(reason,str(exc))
  else: raise AssertionError('unexpected acceptance '+reason)
  assert sig(o)==before
 assert apply_unsubdivide(o,{'mode':'e','ids':ids,'iterations':1},editable=editable,selectable=True)==ids
 assert (len(o.data.vertices),len(o.data.edges),len(o.data.polygons))==(14,24,12)
 bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH86_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o
 for x in bpy.context.selected_objects:x.select_set(False)
 o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.unsubdivide(iterations=1);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH86_STOCK_PASS',bpy.app.version_string)
def inspect():print('MESH86_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
else:inspect()
