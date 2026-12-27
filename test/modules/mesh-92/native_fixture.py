import bpy,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def make(src):
 bpy.ops.wm.read_factory_settings(use_empty=True);me=bpy.data.meshes.new('HullMesh');me.from_pydata([(0,0,0),(1,0,0),(0,1,0),(0,0,1),(.2,.2,.2)],[],[(0,1,2),(0,1,3),(0,2,3),(1,2,3)]);o=bpy.data.objects.new('Hull Object',me);bpy.context.collection.objects.link(o)
 mat=bpy.data.materials.new('HullMat');mat.diffuse_color=(.2,.5,.8,1);me.materials.append(mat);uv=me.uv_layers.new(name='UVMap')
 for i,l in enumerate(uv.data):l.uv=(i*.1,i*.2)
 attr=me.attributes.new('weight','FLOAT','POINT')
 for i,x in enumerate(attr.data):x.value=i+.2
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)
def sig(o):
 me=o.data;return {'c':[len(me.vertices),len(me.edges),len(me.polygons),len(me.loops)],'e':[list(x.vertices) for x in me.edges],'f':[list(x.vertices) for x in me.polygons],'uv':[list(x.uv) for x in me.uv_layers['UVMap'].data],'a':[x.value for x in me.attributes['weight'].data]}
def mod():
 import importlib.util;p=ROOT.parents[2]/'server/modules/mesh-92/native_convex_hull.py';s=importlib.util.spec_from_file_location('m92',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def inspect(p):
 bpy.ops.wm.open_mainfile(filepath=str(p));print('MESH92_STATE '+json.dumps(sig(bpy.data.objects['Hull Object'])))
def apply(src,out):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Hull Object'];before=sig(o);ids=list(range(len(o.data.vertices)));r=mod().apply_convex_hull(o,{'mode':'v','ids':ids},editable=lambda _:True,selectable=True);after=sig(o);assert r['before']==before['c'] and r['after']==after['c'] and after['c']==[4,6,4,12] and len(after['uv'])==12 and len(after['a'])==4;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('MESH92_APPLY_PASS '+json.dumps(r))
def guards(src):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Hull Object'];ids=list(range(len(o.data.vertices)));bad=[]
 for d in ({'mode':'e','ids':ids},{'mode':'v','ids':ids[:-1]}):
  try:mod().apply_convex_hull(o,d,editable=lambda _:True);bad.append(None)
  except Exception as e:bad.append(str(e))
 assert all(isinstance(x,str) for x in bad);print('MESH92_GUARDS_PASS '+json.dumps(bad,ensure_ascii=False))
a=sys.argv[sys.argv.index('--')+1:]
if a[0]=='create':make(Path(a[1]))
elif a[0]=='inspect':inspect(Path(a[1]))
elif a[0]=='apply':apply(Path(a[1]),Path(a[2]))
elif a[0]=='guards':guards(Path(a[1]))
