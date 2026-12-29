"""QA-25: native Merge by Distance -> Select More chain."""
from __future__ import annotations
import importlib.util, json, sys
from pathlib import Path
import bpy, bmesh
ROOT=Path(sys.argv[sys.argv.index("--")+1]); MESH128=ROOT/"server/modules/mesh-128/native_merge_by_distance.py"; MESH129=ROOT/"server/modules/mesh-129/native_select_more.py"
DOT_ID="f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"; TARGET="QA25 Merge More Target"; UNRELATED="QA25 Unrelated Object"
MERGE_DATA={"mode":"v","ids":[0,4],"threshold":0.001,"use_unselected":False,"use_sharp_edge_from_normals":False}; MORE_DATA={"mode":"v","use_face_step":False}
def _load(path,name):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def _key(v):return tuple(round(float(x),8) for x in v)
def _coords(m):return [_key(v.co) for v in m.vertices]
def _edge_key(e,c):return tuple(sorted((c[int(e.vertices[0])],c[int(e.vertices[1])])))
def _face_key(p,c):return tuple(sorted(c[int(i)] for i in p.vertices))
def _uv_state(m,c):
 out={layer.name:[] for layer in m.uv_layers}
 for p in m.polygons:
  fk=_face_key(p,c)
  for layer in m.uv_layers:out[layer.name].append((fk,tuple(sorted((c[int(m.loops[i].vertex_index)],_key(layer.data[i].uv)) for i in p.loop_indices))))
 return {n:tuple(sorted(v)) for n,v in out.items()}
def _mat_state(m,c):return tuple(sorted((_face_key(p,c),int(p.material_index)) for p in m.polygons))
def _sel(m,c):return {"v":tuple(sorted(c[x.index] for x in m.vertices if x.select)),"e":tuple(sorted(_edge_key(x,c) for x in m.edges if x.select)),"f":tuple(sorted(_face_key(x,c) for x in m.polygons if x.select))}
def _hid(m,c):return {"v":tuple(sorted(c[x.index] for x in m.vertices if x.hide)),"e":tuple(sorted(_edge_key(x,c) for x in m.edges if x.hide)),"f":tuple(sorted(_face_key(x,c) for x in m.polygons if x.hide))}
def _seams(m,c):return tuple(sorted(_edge_key(e,c) for e in m.edges if e.use_seam))
def _struct(obj):
 m=obj.data;c=_coords(m);return {"counts":[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],"vertex_set":tuple(sorted(c)),"edges":tuple(sorted(_edge_key(e,c) for e in m.edges)),"faces":tuple(sorted(_face_key(p,c) for p in m.polygons)),"uv_names":tuple(l.name for l in m.uv_layers),"uv_active":int(m.uv_layers.active_index),"uv":_uv_state(m,c),"materials":tuple(s.name if s else None for s in m.materials),"face_material":_mat_state(m,c),"seams":_seams(m,c)}
def _full(obj):m=obj.data;c=_coords(m);return {"structural":_struct(obj),"selection":_sel(m,c),"hidden":_hid(m,c)}
def _open(path):bpy.ops.wm.open_mainfile(filepath=str(path));return bpy.data.objects[TARGET],bpy.data.objects[UNRELATED]
def _make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True); verts=[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(-1,-1,0.0001)]; edges=[(0,1),(1,2),(2,3),(3,0),(4,1)]; faces=[(0,1,2,3)];m=bpy.data.meshes.new(TARGET+" Mesh");m.from_pydata(verts,edges,faces);m.update();o=bpy.data.objects.new(TARGET,m);bpy.context.collection.objects.link(o)
 while m.uv_layers:m.uv_layers.remove(m.uv_layers[0])
 a=m.uv_layers.new(name="QA25_UV_Main");b=m.uv_layers.new(name="QA25_UV_Alt");m.uv_layers.active_index=0
 for i,l in enumerate(m.loops):v=m.vertices[l.vertex_index];u=(v.co.x+1)/2;w=(v.co.y+1)/2;a.data[i].uv=(u,w);b.data[i].uv=(u*.25+.125,w*.25+.375)
 m.materials.append(bpy.data.materials.new("QA25 Material A"));m.materials.append(bpy.data.materials.new("QA25 Material B"));m.edges[0].use_seam=True
 for p in m.polygons:p.select=False;p.hide=False
 for e in m.edges:e.select=False;e.hide=False
 for v in m.vertices:v.select=False;v.hide=False
 om=bpy.data.meshes.new(UNRELATED+" Mesh");om.from_pydata([(5,5,0),(6,5,0),(5,6,0)],[],[(0,1,2)]);om.update();om.materials.append(bpy.data.materials.new("QA25 Unrelated Material"));other=bpy.data.objects.new(UNRELATED,om);bpy.context.collection.objects.link(other);other.location=(3,4,5);other.select_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def create(path):_make(path);print("QA25_FIXTURE_CREATED",json.dumps({"before_counts":[5,5,1,4],"merge":MERGE_DATA,"more":{**MORE_DATA,"seed_ids":"MESH128.selected"},"dot_id":DOT_ID},ensure_ascii=False))
def _native_select_vertices(m,ids):
 bpy.ops.object.mode_set(mode="EDIT");bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False);bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
 for seq in (bm.verts,bm.edges,bm.faces):
  for x in seq:x.select_set(False)
 for i in ids:bm.verts[i].select_set(True)
 bm.select_flush_mode();bmesh.update_edit_mesh(m,destructive=False)
def _clear_non_v(m):
 for e in m.edges:e.select=False
 for p in m.polygons:p.select=False
def _native_merge(o):
 _native_select_vertices(o.data,[0,4]);r=bpy.ops.mesh.remove_doubles(threshold=.001,use_unselected=False,use_sharp_edge_from_normals=False);assert "FINISHED" in r;bpy.ops.object.mode_set(mode="OBJECT")
def _native_more(o,ids):
 _native_select_vertices(o.data,ids);r=bpy.ops.mesh.select_more(use_face_step=False);assert "FINISHED" in r;bpy.ops.object.mode_set(mode="OBJECT");_clear_non_v(o.data)
def chain(path,out):
 o,other=_open(path);before=_full(o);bo=_full(other);m128=_load(MESH128,"qa25_m128_chain");m129=_load(MESH129,"qa25_m129_chain");r1=m128.apply_merge_by_distance(o,MERGE_DATA,editable=lambda _:True,selectable=True);mid=_full(o);assert r1["before"]==before["structural"]["counts"]==[5,5,1,4];assert r1["after"]==mid["structural"]["counts"]==[4,4,1,4];assert r1["selected"]==[3];assert _full(other)==bo;r2=m129.apply_select_more(o,{**MORE_DATA,"ids":r1["selected"]},editable=lambda _:True,selectable=True);after=_full(o);assert r2["selected"]==[0,2,3];assert after["structural"]==mid["structural"];assert after["hidden"]==mid["hidden"];assert _full(other)==bo;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print("QA25_CHAIN_PASS",json.dumps({"before_counts":before["structural"]["counts"],"after_merge_counts":mid["structural"]["counts"],"selected_after_merge":r1["selected"],"selected_after_more":r2["selected"],"uv_layers":list(after["structural"]["uv_names"]),"materials":list(after["structural"]["materials"]),"seam_count":len(after["structural"]["seams"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))
def oracle(path,out):
 o,other=_open(path);bo=_full(other);_native_merge(o);mid=_full(o);ids=[v.index for v in o.data.vertices if v.select];assert mid["structural"]["counts"]==[4,4,1,4] and ids==[3];_native_more(o,ids);after=_full(o);assert [v.index for v in o.data.vertices if v.select]==[0,2,3];assert _full(other)==bo;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True);print("QA25_ORACLE_PASS",json.dumps({"after_counts":after["structural"]["counts"],"selected_after_merge":ids,"selected_after_more":[0,2,3],"seam_count":len(after["structural"]["seams"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))
def compare(cp,op):
 ct,co=_open(cp);cs=_full(ct);cos=_full(co);ot,oo=_open(op);os=_full(ot);oos=_full(oo);assert cs==os and cos==oos;print("QA25_ORACLE_COMPARE_PASS",json.dumps({"chain_counts":cs["structural"]["counts"],"oracle_counts":os["structural"]["counts"],"identity_comparison":"coordinate-key topology/UV/material/seam/selection/hidden","dot_id":DOT_ID},ensure_ascii=False))
def stale(path):
 o,_=_open(path);m128=_load(MESH128,"qa25_m128_stale");m129=_load(MESH129,"qa25_m129_stale");frozen=_full(o);errors=[]
 for d in ({**MERGE_DATA,"ids":[999]},{**MERGE_DATA,"ids":[0,0]}):
  try:m128.apply_merge_by_distance(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errors.append(str(e))
  else:raise AssertionError("invalid/duplicate merge seed accepted")
  assert _full(o)==frozen
 m128.apply_merge_by_distance(o,MERGE_DATA,editable=lambda _:True,selectable=True);after_merge=_full(o)
 for d in ({**MORE_DATA,"ids":[999]},{**MORE_DATA,"ids":[3,3]}):
  try:m129.apply_select_more(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errors.append(str(e))
  else:raise AssertionError("invalid/duplicate more seed accepted")
  assert _full(o)==after_merge
 print("QA25_STALE_SEED_PASS",json.dumps({"zero_write":True,"errors":errors,"dot_id":DOT_ID},ensure_ascii=False))

def inspect(path):
 o,other=_open(path);s=_struct(o);print("QA25_REOPEN_PASS",json.dumps({"target_counts":s["counts"],"selected_vertices":[v.index for v in o.data.vertices if v.select],"uv_layers":list(s["uv_names"]),"seam_count":len(s["seams"]),"unrelated_counts":_struct(other)["counts"],"dot_id":DOT_ID},ensure_ascii=False))
args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create":create(args[1])
elif args[0]=="chain":chain(args[1],args[2])
elif args[0]=="oracle":oracle(args[1],args[2])
elif args[0]=="compare":compare(args[1],args[2])
elif args[0]=="stale":stale(args[1])
elif args[0]=="inspect":inspect(args[1])
else:raise SystemExit(args[0])
