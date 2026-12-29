"""QA-27: Select Next legal headless no-op -> Select Previous."""
import importlib.util,json,sys
from pathlib import Path
import bpy,bmesh
ROOT=Path(sys.argv[sys.argv.index('--')+1]);MESH134=ROOT/'server/modules/mesh-134/native_select_next.py';MESH135=ROOT/'server/modules/mesh-135/native_select_previous.py';DOT_ID='f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379';TARGET='QA27 Next Previous Target';UNRELATED='QA27 Unrelated Object';IDS=[0,1,4]
def load(p,n):s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def key(v):return tuple(round(float(x),8) for x in v)
def coords(m):return [key(v.co) for v in m.vertices]
def ek(e,c):return tuple(sorted((c[int(e.vertices[0])],c[int(e.vertices[1])])))
def fk(p,c):return tuple(sorted(c[int(i)] for i in p.vertices))
def uv(m,c):
 out={l.name:[] for l in m.uv_layers}
 for p in m.polygons:
  k=fk(p,c)
  for l in m.uv_layers:out[l.name].append((k,tuple(sorted((c[int(m.loops[i].vertex_index)],key(l.data[i].uv)) for i in p.loop_indices))))
 return {n:tuple(sorted(v)) for n,v in out.items()}
def struct(o):
 m=o.data;c=coords(m);return {'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],'verts':tuple(sorted(c)),'edges':tuple(sorted(ek(e,c) for e in m.edges)),'faces':tuple(sorted(fk(p,c) for p in m.polygons)),'uv_names':tuple(l.name for l in m.uv_layers),'uv':uv(m,c),'materials':tuple(s.name if s else None for s in m.materials),'seams':tuple(sorted(ek(e,c) for e in m.edges if e.use_seam))}
def full(o):m=o.data;c=coords(m);return {'structural':struct(o),'sel':{'v':tuple(sorted(c[v.index] for v in m.vertices if v.select)),'e':tuple(sorted(ek(e,c) for e in m.edges if e.select)),'f':tuple(sorted(fk(p,c) for p in m.polygons if p.select))},'hidden':{'v':tuple(sorted(c[v.index] for v in m.vertices if v.hide)),'e':tuple(sorted(ek(e,c) for e in m.edges if e.hide)),'f':tuple(sorted(fk(p,c) for p in m.polygons if p.hide))}}
def openo(p):bpy.ops.wm.open_mainfile(filepath=str(p));return bpy.data.objects[TARGET],bpy.data.objects[UNRELATED]
def make(p):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_grid_add(x_subdivisions=3,y_subdivisions=3,size=2);o=bpy.context.object;o.name=TARGET;m=o.data
 while m.uv_layers:m.uv_layers.remove(m.uv_layers[0])
 a=m.uv_layers.new(name='QA27_UV_Main');b=m.uv_layers.new(name='QA27_UV_Alt')
 for i,l in enumerate(m.loops):v=m.vertices[l.vertex_index];a.data[i].uv=((v.co.x+1)/2,(v.co.y+1)/2);b.data[i].uv=((v.co.x+1)/4+.2,(v.co.y+1)/4+.3)
 m.materials.append(bpy.data.materials.new('QA27 Material A'));m.materials.append(bpy.data.materials.new('QA27 Material B'));m.edges[0].use_seam=True
 for poly in m.polygons:poly.select=False;poly.hide=False
 for e in m.edges:e.select=False;e.hide=False
 for v in m.vertices:v.select=False;v.hide=False
 om=bpy.data.meshes.new(UNRELATED+' Mesh');om.from_pydata([(5,5,0),(6,5,0),(5,6,0)],[],[(0,1,2)]);other=bpy.data.objects.new(UNRELATED,om);bpy.context.collection.objects.link(other);other.location=(3,4,5);other.select_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)
def create(p):make(p);print('QA27_FIXTURE_CREATED',json.dumps({'counts':[16,24,9,36],'ids':IDS,'headless_next':'legal pair-history no-op','dot_id':DOT_ID},ensure_ascii=False))
def selectv(m,ids):
 bpy.ops.object.mode_set(mode='EDIT');bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False);bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
 for seq in (bm.verts,bm.edges,bm.faces):
  for x in seq:x.select_set(False)
 for i in ids:bm.verts[i].select_set(True)
 bm.select_history.clear();bm.select_history.add(bm.verts[ids[-1]]);bm.select_flush_mode();bmesh.update_edit_mesh(m,destructive=False)
def clearne(m):
 for e in m.edges:e.select=False
 for p in m.polygons:p.select=False
def natnext(o):selectv(o.data,IDS);r=bpy.ops.mesh.select_next_item();assert 'FINISHED' in r;bpy.ops.object.mode_set(mode='OBJECT');clearne(o.data)
def natprev(o):selectv(o.data,IDS);r=bpy.ops.mesh.select_prev_item();assert 'FINISHED' in r;bpy.ops.object.mode_set(mode='OBJECT');clearne(o.data)
def chain(p,out):
 o,other=openo(p);before=full(o);bo=full(other);m134=load(MESH134,'qa27_m134');m135=load(MESH135,'qa27_m135');r1=m134.apply_select_next(o,{'mode':'v','ids':IDS},editable=lambda _:True,selectable=True);mid=full(o);assert r1['selected']==IDS and mid['structural']==before['structural'] and mid['hidden']==before['hidden'];r2=m135.apply_select_prev(o,{'mode':'v','ids':r1['selected']},editable=lambda _:True,selectable=True);after=full(o);assert r2['selected']==[0,1] and after['structural']==before['structural'] and after['hidden']==before['hidden'] and full(other)==bo;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('QA27_CHAIN_PASS',json.dumps({'counts':after['structural']['counts'],'next_noop_selected':r1['selected'],'previous_selected':r2['selected'],'no_op_prerequisite':'headless pair history missing; not full Next support','dot_id':DOT_ID},ensure_ascii=False))
def oracle(p,out):
 o,other=openo(p);bo=full(other);natnext(o);assert [v.index for v in o.data.vertices if v.select]==IDS;natprev(o);after=full(o);assert [v.index for v in o.data.vertices if v.select]==[0,1] and full(other)==bo;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print('QA27_ORACLE_PASS',json.dumps({'counts':after['structural']['counts'],'next_noop_selected':IDS,'previous_selected':[0,1],'unrelated_unchanged':True,'dot_id':DOT_ID},ensure_ascii=False))
def compare(cp,op):
 ct,co=openo(cp);cs=full(ct);cos=full(co);ot,oo=openo(op);os=full(ot);oos=full(oo);assert cs==os and cos==oos;print('QA27_ORACLE_COMPARE_PASS',json.dumps({'chain_counts':cs['structural']['counts'],'oracle_counts':os['structural']['counts'],'identity_comparison':'coordinate-key topology/UV/material/seam/selection/hidden','dot_id':DOT_ID},ensure_ascii=False))
def stale(p):
 o,_=openo(p);m134=load(MESH134,'qa27_m134_stale');m135=load(MESH135,'qa27_m135_stale');frozen=full(o);errors=[]
 for d in ({'mode':'v','ids':[999]},{'mode':'v','ids':[0,0]}):
  try:m134.apply_select_next(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errors.append(str(e))
  else:raise AssertionError('invalid/duplicate next seed accepted')
  assert full(o)==frozen
 m134.apply_select_next(o,{'mode':'v','ids':IDS},editable=lambda _:True,selectable=True);after_next=full(o)
 for d in ({'mode':'v','ids':[999]},{'mode':'v','ids':[0,0]}):
  try:m135.apply_select_prev(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errors.append(str(e))
  else:raise AssertionError('invalid/duplicate previous seed accepted')
  assert full(o)==after_next
 print('QA27_STALE_SEED_PASS',json.dumps({'zero_write':True,'errors':errors,'dot_id':DOT_ID},ensure_ascii=False))

def inspect(p):
 o,other=openo(p);s=struct(o);print('QA27_REOPEN_PASS',json.dumps({'target_counts':s['counts'],'selected_vertices':[v.index for v in o.data.vertices if v.select],'unrelated_counts':struct(other)['counts'],'dot_id':DOT_ID},ensure_ascii=False))
args=sys.argv[sys.argv.index('--')+2:]
if args[0]=='create':create(args[1])
elif args[0]=='chain':chain(args[1],args[2])
elif args[0]=='oracle':oracle(args[1],args[2])
elif args[0]=='compare':compare(args[1],args[2])
elif args[0]=='stale':stale(args[1])
elif args[0]=='inspect':inspect(args[1])
else:raise SystemExit(args[0])
