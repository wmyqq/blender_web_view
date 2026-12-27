import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-97'))
from wireframe import apply_wireframe
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target'; [o.data.uv_layers.remove(layer) for layer in list(o.data.uv_layers)];bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.polygons)))
 d={'mode':'f','ids':ids,'use_boundary':True,'use_even_offset':True,'use_relative_offset':False,'use_replace':False,'thickness':.1,'offset':0.,'use_crease':False,'crease_weight':0.}
 assert apply_wireframe(o,d,editable=editable,selectable=True)==ids;assert len(o.data.polygons)==54;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH97_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.wireframe(use_boundary=True,use_even_offset=True,use_relative_offset=False,use_replace=False,thickness=.1,offset=0,use_crease=False,crease_weight=0);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH97_STOCK_PASS',bpy.app.version_string)
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
