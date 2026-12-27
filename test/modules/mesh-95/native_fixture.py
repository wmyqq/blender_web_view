import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-95'))
from intersect_boolean import apply_intersect_boolean
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2);a=bpy.context.object;bpy.ops.mesh.primitive_cube_add(size=2,location=(1,0,0));b=bpy.context.object
 bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=a;bpy.ops.object.join();a.name='Target'; [a.data.uv_layers.remove(layer) for layer in list(a.data.uv_layers)];bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];n=len(o.data.polygons);ids=list(range(6))
 for d,reason in [({'mode':'v','ids':ids,'operation':'INTERSECT','use_swap':False,'use_self':False,'threshold':1e-6,'solver':'EXACT'},'面模式'),({'mode':'f','ids':[0],'operation':'INTERSECT','use_swap':False,'use_self':False,'threshold':1e-6,'solver':'EXACT'},'面选择')]:
  try:apply_intersect_boolean(o,d,editable=editable,selectable=True)
  except ValueError as e:assert reason in str(e)
  else:raise AssertionError(reason)
 d={'mode':'f','ids':ids,'operation':'INTERSECT','use_swap':False,'use_self':False,'threshold':1e-6,'solver':'EXACT'};assert apply_intersect_boolean(o,d,editable=editable,selectable=True)==ids;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH95_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
 for i in range(6):o.data.polygons[i].select=True
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.intersect_boolean(operation='INTERSECT',use_swap=False,use_self=False,threshold=1e-6,solver='EXACT');bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH95_STOCK_PASS',bpy.app.version_string)
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
