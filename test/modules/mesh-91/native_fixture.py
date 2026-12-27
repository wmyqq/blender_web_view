import sys,json
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-91'))
from intersect_faces import apply_intersect_faces
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=[list(e.vertices) for e in m.edges],f=[list(f.vertices) for f in m.polygons])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);m=bpy.data.meshes.new('Target');m.from_pydata([(0,0,0),(2,0,0),(0,2,0),(1,-1,0),(1,2,0),(3,0,0)],[],[(0,1,2),(3,4,5)]);m.update();o=bpy.data.objects.new('Target',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];before=sig(o)
 for data,reason in [({'mode':'e','ids':[0,1],'separate_mode':'NONE','threshold':1e-6,'solver':'EXACT'},'面选择'),({'mode':'f','ids':[0],'separate_mode':'NONE','threshold':1e-6,'solver':'EXACT'},'两个'),({'mode':'f','ids':[0,1],'separate_mode':'NONE','threshold':2,'solver':'EXACT'},'阈值')]:
  try:apply_intersect_faces(o,data,editable=editable,selectable=True)
  except ValueError as e:assert reason in str(e),(reason,str(e))
  else:raise AssertionError(reason)
  assert sig(o)==before
 assert apply_intersect_faces(o,{'mode':'f','ids':[0,1],'separate_mode':'NONE','threshold':1e-6,'solver':'EXACT'},editable=editable,selectable=True)==[0,1];assert len(o.data.polygons)==4
 bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH91_PASS',bpy.app.version_string)
def stock(out):
 o=bpy.data.objects['Target'];bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.intersect(mode='SELECT',separate_mode='NONE',threshold=1e-6,solver='EXACT');bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH91_STOCK_PASS',bpy.app.version_string)
def inspect():print('MESH91_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
elif a=='stock':stock(sys.argv[-1])
else:inspect()
