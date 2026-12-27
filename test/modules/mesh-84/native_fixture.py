import json,sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-84'))
from beautify_faces import apply_beautify_faces
def editable(o): return o.library is None and o.data.library is None and o.data.users==1 and not o.data.shape_keys and not o.override_library and not o.data.override_library
def make(name,pts,faces):
 m=bpy.data.meshes.new(name);m.from_pydata(pts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return o
def sig(o):
 m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=sorted(tuple(sorted(e.vertices)) for e in m.edges),f=sorted(tuple(sorted(f.vertices)) for f in m.polygons),uv=len(m.uv_layers),mat=[f.material_index for f in m.polygons],smooth=[f.use_smooth for f in m.polygons])
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);pts=[(0,0,0),(3.7601343,0,0),(4.7605939,2.4683401,0),(0,3.6382563,0)];o=make('Target',pts,[(0,1,2),(0,2,3)]);make('Other',[(8,0,0),(9,0,0),(9,1,0)],[(0,1,2)]);u=make('UV',pts,[(0,1,2),(0,2,3)]);u.data.uv_layers.new(name='UVMap');h=make('Hidden',pts,[(0,1,2),(0,2,3)]);h.data.polygons[1].hide=True;mm=make('Material mismatch',pts,[(0,1,2),(0,2,3)]);mm.data.materials.append(bpy.data.materials.new('A'));mm.data.materials.append(bpy.data.materials.new('B'));mm.data.polygons[1].material_index=1
 for x in bpy.context.selected_objects:x.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def run(out):
 o=bpy.data.objects['Target'];before=sig(o)
 for ob,ids,reason in [(o,[0],'两个'),(o,[0,0],'两个'),(o,[0,1,2],'两个'),(bpy.data.objects['Other'],[0,1],'两个'),(bpy.data.objects['UV'],[0,1],'UV'),(bpy.data.objects['Hidden'],[0,1],'可见'),(bpy.data.objects['Material mismatch'],[0,1],'材质')]:
  old=sig(ob)
  try:apply_beautify_faces(ob,{'mode':'f','ids':ids},editable=editable,selectable=True)
  except ValueError as e:assert reason in str(e),(reason,str(e))
  else:raise AssertionError(reason)
  assert sig(ob)==old
 assert apply_beautify_faces(o,{'mode':'f','ids':[0,1]},editable=editable,selectable=True)==[0,1];assert sig(o)['e']!=before['e'] and len(sig(o)['f'])==2;bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH84_PASS',bpy.app.version_string)
def inspect():print('MESH84_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='run':run(sys.argv[-1])
else:inspect()
