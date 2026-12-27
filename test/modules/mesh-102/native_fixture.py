import sys,json
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-102'))
from native_average_normals import apply_average_normals
def editable(o):return o.library is None and o.data.library is None and o.data.users==1 and o.data.shape_keys is None and not o.override_library and not o.data.override_library
def sig(o):m=o.data;return dict(v=[list(v.co) for v in m.vertices],e=[list(e.vertices) for e in m.edges],f=[list(f.vertices) for f in m.polygons],uv=[(u.name,[list(x.uv) for x in u.data]) for u in m.uv_layers],custom=m.has_custom_normals)
def create(out):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Target';bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
def apply(out):
 o=bpy.data.objects['Target'];before=sig(o);r=apply_average_normals(o,{'mode':'f','ids':[0,1],'averageType':'CUSTOM_NORMAL','weight':50,'threshold':.01},editable=editable,selectable=True);after=sig(o);assert r['selected']==[0,1] and after['custom'] and after['v']==before['v'] and after['e']==before['e'] and after['f']==before['f'];bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH102_APPLY_PASS',bpy.app.version_string)
def guards(out):
 o=bpy.data.objects['Target'];before=sig(o)
 try:apply_average_normals(o,{'mode':'e','ids':[0],'averageType':'CUSTOM_NORMAL','weight':50,'threshold':.01},editable=editable,selectable=True)
 except ValueError:pass
 else:raise AssertionError()
 assert sig(o)==before;print('MESH102_GUARDS_PASS',bpy.app.version_string)
def inspect(out):print('MESH102_STATE '+json.dumps(sig(bpy.data.objects['Target'])))
a=sys.argv[sys.argv.index('--')+1]
if a=='create':create(sys.argv[-1])
elif a=='apply':apply(sys.argv[-1])
elif a=='guards':guards(sys.argv[-1])
else:inspect(sys.argv[-1])
