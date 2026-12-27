import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-101'))
from screw import apply_screw
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);m=bpy.data.meshes.new('Target');m.from_pydata([(1,0,0),(1,0,1)],[(0,1)],[]);o=bpy.data.objects.new('Target',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];ids=list(range(len(o.data.edges)));d={'mode':'e','ids':ids,'steps':8,'turns':1,'center':[0,0,0],'axis':[0,0,1]};assert apply_screw(o,d,editable=editable,selectable=True)==ids;assert len(o.data.vertices)==18;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH101_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.screw(steps=8,turns=1,center=(0,0,0),axis=(0,0,1));bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH101_STOCK_PASS',bpy.app.version_string)
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
