import bpy,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def make(src):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Freestyle Face Cube';bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)
def sig(o):
 me=o.data;return {'c':[len(me.vertices),len(me.edges),len(me.polygons),len(me.loops)],'f':[list(x.vertices) for x in me.polygons],'mark':[bool(x.use_freestyle_mark) for x in me.polygons]}
def mod():
 import importlib.util;p=ROOT.parents[2]/'server/modules/mesh-98/native_freestyle_face.py';s=importlib.util.spec_from_file_location('m98',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def inspect(p):
 bpy.ops.wm.open_mainfile(filepath=str(p));print('MESH98_STATE '+json.dumps(sig(bpy.data.objects['Freestyle Face Cube'])))
def apply(src,out):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Freestyle Face Cube'];before=sig(o);r=mod().apply_freestyle_face(o,{'mode':'f','ids':[0,1],'clear':False},editable=lambda _:True,selectable=True);after=sig(o);assert before['c']==after['c'] and before['f']==after['f'] and after['mark'][:2]==[True,True] and sum(after['mark'])==2;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('MESH98_APPLY_PASS '+json.dumps(r))
def guards(src):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Freestyle Face Cube'];bad=[]
 for d in ({'mode':'e','ids':[0],'clear':False},{'mode':'f','ids':[],'clear':False}):
  try:mod().apply_freestyle_face(o,d,editable=lambda _:True);bad.append(None)
  except Exception as e:bad.append(str(e))
 assert all(isinstance(x,str) for x in bad);print('MESH98_GUARDS_PASS '+json.dumps(bad,ensure_ascii=False))
a=sys.argv[sys.argv.index('--')+1:]
if a[0]=='create':make(Path(a[1]))
elif a[0]=='inspect':inspect(Path(a[1]))
elif a[0]=='apply':apply(Path(a[1]),Path(a[2]))
elif a[0]=='guards':guards(Path(a[1]))
