"""QA-15 chain fixture for MESH-158 Skin Add -> MESH-159 Skin Clear."""
import importlib.util
import json
import sys
from pathlib import Path
import bpy

ROOT=Path(sys.argv[sys.argv.index("--")+1]); MESH158=ROOT/"server/modules/mesh-158/native_skin_customdata.py"; MESH159=ROOT/"server/modules/mesh-159/native_skin_customdata_clear.py"
DOT_ID="f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"; TARGET="QA15 Skin Grid"; UNRELATED="QA15 Unrelated Object"; IDS=[0,1,2]

def _load(path,name):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def _key(v):return tuple(round(float(x),8) for x in v)
def _selection(mesh):return {"v":[x.index for x in mesh.vertices if x.select],"e":[x.index for x in mesh.edges if x.select],"f":[x.index for x in mesh.polygons if x.select]}
def _hidden(mesh):return {"v":[x.index for x in mesh.vertices if x.hide],"e":[x.index for x in mesh.edges if x.hide],"f":[x.index for x in mesh.polygons if x.hide]}
def _uv(mesh):return tuple((layer.name,tuple(_key(item.uv) for item in layer.data)) for layer in mesh.uv_layers)
def _structural(obj):
 m=obj.data;return {"counts":[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],"coords":tuple(_key(v.co) for v in m.vertices),"edges":tuple(tuple(sorted(int(i) for i in e.vertices)) for e in m.edges),"faces":tuple(tuple(sorted(int(i) for i in p.vertices)) for p in m.polygons),"uv":_uv(m),"uv_active":int(m.uv_layers.active_index),"materials":tuple(slot.name if slot else None for slot in m.materials),"face_material":tuple(int(p.material_index) for p in m.polygons),"seams":tuple(i for i,e in enumerate(m.edges) if e.use_seam),"skin_layers":len(m.skin_vertices)}
def _full(obj):return {"structural":_structural(obj),"selection":_selection(obj.data),"hidden":_hidden(obj.data)}
def _open(path):bpy.ops.wm.open_mainfile(filepath=str(path));return bpy.data.objects[TARGET],bpy.data.objects[UNRELATED]
def _make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_grid_add(x_subdivisions=3,y_subdivisions=3,size=2);target=bpy.context.object;target.name=TARGET;mesh=target.data;mesh.name=TARGET+" Mesh"
 while mesh.uv_layers:mesh.uv_layers.remove(mesh.uv_layers[0])
 uv=mesh.uv_layers.new(name="QA15_UV_Main");alt=mesh.uv_layers.new(name="QA15_UV_Alt");mesh.uv_layers.active_index=0
 for li,loop in enumerate(mesh.loops):
  v=mesh.vertices[loop.vertex_index];u=(float(v.co.x)+1)/2;w=(float(v.co.y)+1)/2;uv.data[li].uv=(u,w);alt.data[li].uv=(u*.5,w*.5)
 mesh.materials.append(bpy.data.materials.new("QA15 Material A"));mesh.materials.append(bpy.data.materials.new("QA15 Material B"));mesh.edges[0].use_seam=True
 for p in mesh.polygons:p.material_index=p.index%2;p.select=False;p.hide=False
 for x in list(mesh.vertices)+list(mesh.edges):x.select=False;x.hide=False
 other_mesh=bpy.data.meshes.new(UNRELATED+" Mesh");other_mesh.from_pydata([(6,6,0),(7,6,0),(6,7,0)],[],[(0,1,2)]);other=bpy.data.objects.new(UNRELATED,other_mesh);bpy.context.collection.objects.link(other);other.location=(4,5,6);other.select_set(False);target.select_set(True);bpy.context.view_layer.objects.active=target;bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def create(path):_make(path);print("QA15_FIXTURE_CREATED",json.dumps({"vertex_ids":IDS,"target":TARGET,"unrelated":UNRELATED},ensure_ascii=False))
def chain(path,output):
 target,unrelated=_open(path);before=_full(target);before_other=_full(unrelated);m158=_load(MESH158,"qa15_m158");m159=_load(MESH159,"qa15_m159")
 add=m158.apply_skin_customdata(target,{"vertex_ids":IDS},editable=lambda _:True,selectable=True);mid=_full(target);assert add["before_skin_layers"]==0 and add["after_skin_layers"]==1;assert mid["structural"]["skin_layers"]==1;assert mid["structural"]["counts"]==before["structural"]["counts"];assert mid["structural"]["coords"]==before["structural"]["coords"];assert mid["structural"]["uv"]==before["structural"]["uv"];assert mid["structural"]["materials"]==before["structural"]["materials"];assert mid["structural"]["seams"]==before["structural"]["seams"]
 clear=m159.apply_skin_customdata_clear(target,{"vertex_ids":IDS},editable=lambda _:True,selectable=True);after=_full(target);assert clear["before_skin_layers"]==1 and clear["after_skin_layers"]==0;assert after["structural"]==before["structural"];assert after["hidden"]==before["hidden"];assert _full(unrelated)==before_other;bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True);print("QA15_CHAIN_PASS",json.dumps({"counts":after["structural"]["counts"],"skin_layers_before":0,"after_add":1,"after_clear":0,"uv_layers":[x[0] for x in after["structural"]["uv"]],"materials":list(after["structural"]["materials"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))
def stale(path):
 target,_=_open(path);m158=_load(MESH158,"qa15_m158_stale");m159=_load(MESH159,"qa15_m159_stale");frozen=_full(target)
 try:m158.apply_skin_customdata(target,{"vertex_ids":[999]},editable=lambda _:True,selectable=True)
 except ValueError as e:err_add=str(e)
 else:raise AssertionError("invalid skin add seed accepted")
 try:m159.apply_skin_customdata_clear(target,{"vertex_ids":[0]},editable=lambda _:True,selectable=True)
 except ValueError as e:err_clear=str(e)
 else:raise AssertionError("skin clear accepted without layer")
 assert _full(target)==frozen;print("QA15_STALE_SEED_PASS",json.dumps({"zero_write":True,"add_error":err_add,"clear_error":err_clear,"dot_id":DOT_ID},ensure_ascii=False))
def inspect(path):
 target,unrelated=_open(path);print("QA15_REOPEN_PASS",json.dumps({"counts":_structural(target)["counts"],"skin_layers":_structural(target)["skin_layers"],"unrelated_counts":_structural(unrelated)["counts"]},ensure_ascii=False))
args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create":create(args[1])
elif args[0]=="chain":chain(args[1],args[2])
elif args[0]=="stale":stale(args[1])
elif args[0]=="inspect":inspect(args[1])
else:raise SystemExit(args[0])
