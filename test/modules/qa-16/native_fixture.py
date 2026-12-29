import importlib.util, json, sys
from pathlib import Path
import bpy
ROOT=Path(sys.argv[sys.argv.index('--')+1]); MESH155=ROOT/'server/modules/mesh-155/native_faces_mirror_uv.py'; MESH154=ROOT/'server/modules/mesh-154/native_uvs_rotate.py'; DOT_ID='f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379'; TARGET='QA16 UV Mirror Grid'; UNRELATED='QA16 Unrelated Object'; IDS=[0,2]
def load(path,name):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def key(v):return tuple(round(float(x),8) for x in v)
def sel(m):return {'v':[x.index for x in m.vertices if x.select],'e':[x.index for x in m.edges if x.select],'f':[x.index for x in m.polygons if x.select]}
def hid(m):return {'v':[x.index for x in m.vertices if x.hide],'e':[x.index for x in m.edges if x.hide],'f':[x.index for x in m.polygons if x.hide]}
def topo(m):return {'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],'coords':tuple(key(v.co) for v in m.vertices),'edges':tuple(tuple(sorted(int(i) for i in e.vertices)) for e in m.edges),'faces':tuple(tuple(sorted(int(i) for i in p.vertices)) for p in m.polygons)}
def uv(m):
 out={}
 for layer in m.uv_layers:
  out[layer.name]=tuple(sorted((int(p.index),int(m.loops[li].vertex_index),key(layer.data[li].uv)) for p in m.polygons for li in p.loop_indices))
 return out
def struct(obj):
 m=obj.data;return {'topo':topo(m),'uv':uv(m),'names':tuple(l.name for l in m.uv_layers),'active':int(m.uv_layers.active_index),'mats':tuple(s.name if s else None for s in m.materials),'face_mats':tuple(int(p.material_index) for p in m.polygons),'seams':tuple(i for i,e in enumerate(m.edges) if e.use_seam)}
def full(obj):return {'struct':struct(obj),'sel':sel(obj.data),'hid':hid(obj.data)}
def openo(path):bpy.ops.wm.open_mainfile(filepath=str(path));return bpy.data.objects[TARGET],bpy.data.objects[UNRELATED]
def make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_grid_add(x_subdivisions=3,y_subdivisions=3,size=2);o=bpy.context.object;o.name=TARGET;m=o.data;m.name=TARGET+' Mesh'
 while m.uv_layers:m.uv_layers.remove(m.uv_layers[0])
 a=m.uv_layers.new(name='QA16_UV_Main');b=m.uv_layers.new(name='QA16_UV_Alt');m.uv_layers.active_index=0
 for li,loop in enumerate(m.loops):
  v=m.vertices[loop.vertex_index];u=(float(v.co.x)+1)/2;w=(float(v.co.y)+1)/2;a.data[li].uv=(u,w);b.data[li].uv=(u*.5,w*.5)
 m.materials.append(bpy.data.materials.new('QA16 Material A'));m.materials.append(bpy.data.materials.new('QA16 Material B'));m.edges[0].use_seam=True
 for p in m.polygons:p.material_index=p.index%2;p.select=False;p.hide=False
 for x in list(m.vertices)+list(m.edges):x.select=False;x.hide=False
 om=bpy.data.meshes.new(UNRELATED+' Mesh');om.from_pydata([(6,6,0),(7,6,0),(6,7,0)],[],[(0,1,2)]);other=bpy.data.objects.new(UNRELATED,om);bpy.context.collection.objects.link(other);other.location=(4,5,6);other.select_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def create(path):make(path);print('QA16_FIXTURE_CREATED',json.dumps({'face_ids':IDS,'target':TARGET,'unrelated':UNRELATED},ensure_ascii=False))
def chain(path,out):
 o,other=openo(path);before=full(o);bo=full(other);m155=load(MESH155,'qa16_m155');m154=load(MESH154,'qa16_m154')
 r1=m155.apply_faces_mirror_uv(o,{'face_ids':IDS,'direction':'POSITIVE','precision':4},editable=lambda _:True,selectable=True);mid=full(o);assert r1['topology_counts']==before['struct']['topo']['counts'];assert mid['struct']['topo']==before['struct']['topo'];assert mid['struct']['names']==before['struct']['names'];assert mid['struct']['active']==before['struct']['active'];assert mid['struct']['mats']==before['struct']['mats'];assert mid['struct']['seams']==before['struct']['seams'];assert mid['struct']['uv']['QA16_UV_Alt']==before['struct']['uv']['QA16_UV_Alt']
 r2=m154.apply_uvs_rotate(o,{'face_ids':IDS,'use_ccw':True},editable=lambda _:True,selectable=True);after=full(o);assert r2['topology_counts']==before['struct']['topo']['counts'];assert after['struct']['topo']==before['struct']['topo'];assert after['struct']['names']==before['struct']['names'];assert after['struct']['active']==before['struct']['active'];assert after['struct']['mats']==before['struct']['mats'];assert after['struct']['face_mats']==before['struct']['face_mats'];assert after['struct']['seams']==before['struct']['seams'];assert after['struct']['uv']['QA16_UV_Alt']==before['struct']['uv']['QA16_UV_Alt'];assert after['struct']['uv']['QA16_UV_Main']!=mid['struct']['uv']['QA16_UV_Main'];assert full(other)==bo;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('QA16_CHAIN_PASS',json.dumps({'counts':after['struct']['topo']['counts'],'face_ids':IDS,'uv_layers':list(after['struct']['names']),'active_uv':after['struct']['active'],'materials':list(after['struct']['mats']),'unrelated_unchanged':True,'dot_id':DOT_ID},ensure_ascii=False))
def stale(path):
 o,_=openo(path);m154=load(MESH154,'qa16_m154_stale');frozen=full(o)
 try:m154.apply_uvs_rotate(o,{'face_ids':[999],'use_ccw':True},editable=lambda _:True,selectable=True)
 except ValueError as e:msg=str(e)
 else:raise AssertionError('invalid face seed accepted')
 assert full(o)==frozen;print('QA16_STALE_SEED_PASS',json.dumps({'zero_write':True,'error':msg,'dot_id':DOT_ID},ensure_ascii=False))
def inspect(path):
 o,other=openo(path);print('QA16_REOPEN_PASS',json.dumps({'counts':struct(o)['topo']['counts'],'uv_layers':list(struct(o)['names']),'unrelated_counts':struct(other)['topo']['counts']},ensure_ascii=False))
a=sys.argv[sys.argv.index('--')+2:]
if a[0]=='create':create(a[1])
elif a[0]=='chain':chain(a[1],a[2])
elif a[0]=='stale':stale(a[1])
elif a[0]=='inspect':inspect(a[1])
else:raise SystemExit(a[0])
