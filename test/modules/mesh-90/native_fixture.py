import bpy,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def make(src):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2);o=bpy.context.object;o.name='Hole Cube';me=o.data
 # remove first face only, preserving surrounding boundary
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT');me.polygons[0].select=True;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.delete(type='ONLY_FACE');bpy.ops.object.mode_set(mode='OBJECT')
 mat=bpy.data.materials.new('HoleMat');mat.diffuse_color=(.2,.5,.8,1);me.materials.append(mat)
 uv=me.uv_layers.new(name='UVMap')
 for i,l in enumerate(uv.data):l.uv=(i%4/3,i//4/3)
 attr=me.attributes.new('weight','FLOAT','POINT')
 for i,x in enumerate(attr.data):x.value=i+.1
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)

def sig(o):
 me=o.data;return {'c':[len(me.vertices),len(me.edges),len(me.polygons),len(me.loops)],'e':[list(x.vertices) for x in me.edges],'f':[list(x.vertices) for x in me.polygons],'uv':[list(x.uv) for x in me.uv_layers['UVMap'].data],'a':[x.value for x in me.attributes['weight'].data]}
def mod():
 import importlib.util;p=ROOT.parents[2]/'server/modules/mesh-90/native_fill_holes.py';s=importlib.util.spec_from_file_location('m90',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def inspect(p):
 bpy.ops.wm.open_mainfile(filepath=str(p));print('MESH90_STATE '+json.dumps(sig(bpy.data.objects['Hole Cube'])))
def apply(src,out):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Hole Cube'];before=sig(o);bm=__import__('bmesh').new();bm.from_mesh(o.data);bm.edges.ensure_lookup_table();bm.edges.index_update();ids=[e.index for e in bm.edges if len(e.link_faces)==1];bm.free();r=mod().apply_fill_holes(o,{'mode':'e','ids':ids,'sides':4},editable=lambda _:True,selectable=True);after=sig(o);assert r['before']==before['c'] and r['after']==after['c'] and after['c']==[8,12,6,24] and len(after['uv'])==24 and len(after['a'])==8;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('MESH90_APPLY_PASS '+json.dumps(r))
def guards(src):
 bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Hole Cube'];bm=__import__('bmesh').new();bm.from_mesh(o.data);bm.edges.ensure_lookup_table();bm.edges.index_update();ids=[e.index for e in bm.edges if len(e.link_faces)==1];bm.free();bad=[]
 for d in ({'mode':'v','ids':ids,'sides':4},{'mode':'e','ids':ids[:-1],'sides':4},{'mode':'e','ids':ids,'sides':2}):
  try:mod().apply_fill_holes(o,d,editable=lambda _:True);bad.append(None)
  except Exception as e:bad.append(str(e))
 assert all(isinstance(x,str) for x in bad);print('MESH90_GUARDS_PASS '+json.dumps(bad,ensure_ascii=False))
a=sys.argv[sys.argv.index('--')+1:]
if a[0]=='create':make(Path(a[1]))
elif a[0]=='inspect':inspect(Path(a[1]))
elif a[0]=='apply':apply(Path(a[1]),Path(a[2]))
elif a[0]=='guards':guards(Path(a[1]))
