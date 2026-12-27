import bpy,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def make(src):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_grid_add(x_subdivisions=2,y_subdivisions=2);o=bpy.context.object;o.name='Collapse Grid';me=o.data;uv=me.uv_layers.new(name='UVMap');[setattr(x,'uv',(i%3/2,i//3/2)) for i,x in enumerate(uv.data)];a=me.attributes.new('weight','FLOAT','POINT');[setattr(x,'value',i+.1) for i,x in enumerate(a.data)];bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)
def sig(o):
 me=o.data;return {'c':[len(me.vertices),len(me.edges),len(me.polygons),len(me.loops)],'e':[list(x.vertices) for x in me.edges],'f':[list(x.vertices) for x in me.polygons],'uv':[list(x.uv) for x in me.uv_layers['UVMap'].data],'a':[x.value for x in me.attributes['weight'].data]}
def mod():
 import importlib.util;p=ROOT.parents[2]/'server/modules/mesh-96/native_edge_collapse.py';s=importlib.util.spec_from_file_location('m96',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def inspect(p):
 bpy.ops.wm.open_mainfile(filepath=str(p));print('MESH96_STATE '+json.dumps(sig(bpy.data.objects['Collapse Grid'])))
def apply(src,out):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Collapse Grid'];before=sig(o);r=mod().apply_edge_collapse(o,{'mode':'e','ids':[0]},editable=lambda _:True,selectable=True);after=sig(o);assert r['before']==before['c'] and r['after']==after['c'] and after['c']==[8,11,4,15] and len(after['uv'])==15 and len(after['a'])==8;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('MESH96_APPLY_PASS '+json.dumps(r))
def guards(src):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Collapse Grid'];bad=[]
 for d in ({'mode':'v','ids':[0]},{'mode':'e','ids':[0,1]}):
  try:mod().apply_edge_collapse(o,d,editable=lambda _:True);bad.append(None)
  except Exception as e:bad.append(str(e))
 assert all(isinstance(x,str) for x in bad);print('MESH96_GUARDS_PASS '+json.dumps(bad,ensure_ascii=False))
a=sys.argv[sys.argv.index('--')+1:]
if a[0]=='create':make(Path(a[1]))
elif a[0]=='inspect':inspect(Path(a[1]))
elif a[0]=='apply':apply(Path(a[1]),Path(a[2]))
elif a[0]=='guards':guards(Path(a[1]))
