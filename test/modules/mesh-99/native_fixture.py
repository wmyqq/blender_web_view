import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-99'))
from edge_split import apply_edge_split
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';[o.data.uv_layers.remove(x) for x in list(o.data.uv_layers)];bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.edges)));d={'mode':'e','ids':ids,'type':'EDGE'};assert apply_edge_split(o,d,editable=editable,selectable=True)==ids;assert len(o.data.vertices)==24;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH99_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.edge_split(type='EDGE');bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH99_STOCK_PASS',bpy.app.version_string)
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
