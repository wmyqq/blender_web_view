import importlib.util,json,sys
from pathlib import Path
import bpy
ROOT=Path(sys.argv[sys.argv.index("--")+1]); MODULE=ROOT/"server/modules/mesh-148/native_delete_edges.py"
def module():
 spec=importlib.util.spec_from_file_location("mesh148",MODULE); loaded=importlib.util.module_from_spec(spec); spec.loader.exec_module(loaded); return loaded
def make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.mesh.primitive_cube_add(size=2); ob=bpy.context.object; ob.name="Delete Edges Fixture"; ob.data.name="Delete Edges Fixture Mesh"; material=bpy.data.materials.new("Delete Edges Material"); ob.data.materials.append(material)
 for poly in ob.data.polygons: poly.material_index=0; poly.use_smooth=(poly.index%2==0)
 for element in list(ob.data.vertices)+list(ob.data.edges)+list(ob.data.polygons): element.select=False; element.hide=False
 ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def _face_uv(mesh):
 state=[]
 for polygon in mesh.polygons:
  layers=[]
  for layer in mesh.uv_layers: layers.append(tuple(sorted((int(mesh.loops[i].vertex_index),tuple(round(float(v),8) for v in layer.data[i].uv)) for i in polygon.loop_indices)))
  state.append((tuple(sorted(polygon.vertices)),tuple(layers)))
 return sorted(state)
def _face_material(mesh): return sorted((tuple(sorted(poly.vertices)),int(poly.material_index)) for poly in mesh.polygons)
def _edge_key(edge): return tuple(sorted(int(i) for i in edge.vertices))
def _face_edge_keys(poly): return {tuple(sorted(int(i) for i in pair)) for pair in poly.edge_keys}
def signature(ob):
 mesh=ob.data
 return {"counts":[len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops)],"coords":[tuple(round(v,8) for v in vert.co) for vert in mesh.vertices],"edges":[_edge_key(e) for e in mesh.edges],"faces":[tuple(sorted(p.vertices)) for p in mesh.polygons],"selection":{"v":[v.index for v in mesh.vertices if v.select],"e":[e.index for e in mesh.edges if e.select],"f":[p.index for p in mesh.polygons if p.select]},"hidden":{"v":[v.index for v in mesh.vertices if v.hide],"e":[e.index for e in mesh.edges if e.hide],"f":[p.index for p in mesh.polygons if p.hide]},"uv_layers":[layer.name for layer in mesh.uv_layers],"uv":_face_uv(mesh),"materials":[slot.name if slot else None for slot in mesh.materials],"face_material":_face_material(mesh)}
def open_object(path): bpy.ops.wm.open_mainfile(filepath=str(path)); return bpy.data.objects["Delete Edges Fixture"]
def guards(path):
 ob=open_object(path); operation=module().apply_delete_edges; frozen=signature(ob); bad=[{"edge_ids":[]},{"edge_ids":[0,0]},{"edge_ids":[99]},{"edge_ids":["0"]},{"edge_ids":[0],"extra":True}]; errors=[]
 for data in bad:
  try: operation(ob,data,editable=lambda _:True,selectable=True)
  except ValueError as error: errors.append(str(error))
  else: raise AssertionError("invalid Delete Edges request accepted")
  assert signature(ob)==frozen
 ob.data.edges[0].hide=True
 try: operation(ob,{"edge_ids":[0]},editable=lambda _:True,selectable=True)
 except ValueError: pass
 else: raise AssertionError("hidden edge accepted")
 ob.data.edges[0].hide=False; assert signature(ob)==frozen; modifier=ob.modifiers.new("Active test","SUBSURF"); modifier.show_viewport=True
 try: operation(ob,{"edge_ids":[0]},editable=lambda _:True,selectable=True)
 except ValueError: pass
 else: raise AssertionError("active modifier accepted")
 assert signature(ob)==frozen; ob.modifiers.remove(modifier); print("MESH148_GUARDS_PASS",json.dumps(errors,ensure_ascii=False))
def apply(path,output):
 ob=open_object(path); before=signature(ob); selected_key=before["edges"][0]; removed_face_keys={tuple(sorted(before["faces"][i])) for i,poly in enumerate(ob.data.polygons) if selected_key in _face_edge_keys(poly)}; removed_loops=sum(len(before["faces"][i]) for i,poly in enumerate(ob.data.polygons) if selected_key in _face_edge_keys(poly)); result=module().apply_delete_edges(ob,{"edge_ids":[0]},editable=lambda _:True,selectable=True); after=signature(ob)
 assert result["before_counts"]==before["counts"]==[8,12,6,24]; assert result["after_counts"]==after["counts"]==[8,11,4,16]; assert {before["faces"][i] for i in result["removed_face_ids"]}==removed_face_keys; assert result["removed_loops"]==removed_loops==8; assert before["coords"]==after["coords"]; assert sorted(after["edges"])==sorted(before["edges"][1:]); assert before["uv_layers"]==after["uv_layers"]; assert before["materials"]==after["materials"]; assert len(after["faces"])==4; assert after["uv"]==sorted(state for state in before["uv"] if state[0] not in removed_face_keys); assert after["face_material"]==sorted(state for state in before["face_material"] if state[0] not in removed_face_keys); bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True); print("MESH148_APPLY_PASS",json.dumps(result,ensure_ascii=False))
def inspect(path): print("MESH148_STATE",json.dumps(signature(open_object(path)),ensure_ascii=False))
args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create": make(Path(args[1]))
elif args[0]=="guards": guards(Path(args[1]))
elif args[0]=="apply": apply(Path(args[1]),Path(args[2]))
elif args[0]=="inspect": inspect(Path(args[1]))
else: raise SystemExit(f"unknown fixture command: {args[0]}")
