import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-105'))
from propagate_shapes import apply_propagate_shapes
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and not o.override_library and not o.data.override_library
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';o.shape_key_add(name='Basis');s=o.shape_key_add(name='Smile');s.data[0].co.x=2;t=o.shape_key_add(name='Blink');t.data[0].co.x=3;o.active_shape_key_index=1;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.vertices)));assert apply_propagate_shapes(o,{'mode':'v','ids':ids},editable=editable,selectable=True)==ids;assert o.data.shape_keys.key_blocks['Blink'].data[0].co.x==2;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH105_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.shape_propagate_to_all();bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH105_STOCK_PASS',bpy.app.version_string)
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
