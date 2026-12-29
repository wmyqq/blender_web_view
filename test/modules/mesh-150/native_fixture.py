import importlib.util,json,sys
from pathlib import Path
import bpy
ROOT=Path(sys.argv[sys.argv.index("--")+1]); MODULE=ROOT/"server/modules/mesh-150/native_delete_edge_face.py"
def module():
 s=importlib.util.spec_from_file_location("mesh150",MODULE); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.mesh.primitive_cube_add(size=2); o=bpy.context.object; o.name="Delete Edge Face Fixture"; o.data.name="Delete Edge Face Fixture Mesh"; mat=bpy.data.materials.new("Delete Edge Face Material"); o.data.materials.append(mat)
 for p in o.data.polygons: p.material_index=0; p.use_smooth=p.index%2==0
 for x in list(o.data.vertices)+list(o.data.edges)+list(o.data.polygons): x.select=False; x.hide=False
 o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def _vs(m): return [tuple(float(v) for v in x.co) for x in m.vertices]
def _es(m,vs): return [tuple(sorted((vs[int(e.vertices[0])],vs[int(e.vertices[1])]))) for e in m.edges]
def _fk(p,vs): return tuple(sorted(vs[int(i)] for i in p.vertices))
def _fek(p,vs): return {tuple(sorted((vs[int(a)],vs[int(b)]))) for a,b in p.edge_keys}
def _uv(m,vs):
 st=[]
 for p in m.polygons:
  ls=[]
  for layer in m.uv_layers: ls.append(tuple(sorted((vs[int(m.loops[i].vertex_index)],tuple(round(float(v),8) for v in layer.data[i].uv)) for i in p.loop_indices)))
  st.append((_fk(p,vs),tuple(ls)))
 return sorted(st)
def _fm(m,vs): return sorted((_fk(p,vs),int(p.material_index)) for p in m.polygons)
def sig(o):
 m=o.data; vs=_vs(m); return {"counts":[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],"vertices":vs,"edges":_es(m,vs),"faces":[_fk(p,vs) for p in m.polygons],"selection":{"v":[x.index for x in m.vertices if x.select],"e":[x.index for x in m.edges if x.select],"f":[x.index for x in m.polygons if x.select]},"hidden":{"v":[x.index for x in m.vertices if x.hide],"e":[x.index for x in m.edges if x.hide],"f":[x.index for x in m.polygons if x.hide]},"uv_layers":[x.name for x in m.uv_layers],"uv":_uv(m,vs),"materials":[s.name if s else None for s in m.materials],"face_material":_fm(m,vs)}
def openo(path): bpy.ops.wm.open_mainfile(filepath=str(path)); return bpy.data.objects["Delete Edge Face Fixture"]
def guards(path):
 o=openo(path); op=module().apply_delete_edge_face; fr=sig(o); bad=[{"face_ids":[]},{"face_ids":[0,0]},{"face_ids":[99]},{"face_ids":["0"]},{"face_ids":[0],"extra":True}]; es=[]
 for d in bad:
  try: op(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e: es.append(str(e))
  else: raise AssertionError("invalid EDGE_FACE request accepted")
  assert sig(o)==fr
 o.data.polygons[0].hide=True
 try: op(o,{"face_ids":[0]},editable=lambda _:True,selectable=True)
 except ValueError: pass
 else: raise AssertionError("hidden face accepted")
 o.data.polygons[0].hide=False; assert sig(o)==fr; mod=o.modifiers.new("Active test","SUBSURF"); mod.show_viewport=True
 try: op(o,{"face_ids":[0]},editable=lambda _:True,selectable=True)
 except ValueError: pass
 else: raise AssertionError("active modifier accepted")
 assert sig(o)==fr; o.modifiers.remove(mod); print("MESH150_GUARDS_PASS",json.dumps(es,ensure_ascii=False))
def apply(path,out):
 o=openo(path); b=sig(o); vs=b["vertices"]; fe=[_fek(p,vs) for p in o.data.polygons]; boundary=set(fe[0]); remf={b["faces"][i] for i,x in enumerate(fe) if x.intersection(boundary)}; reme={e for e in b["edges"] if e in boundary}; remloops=sum(len(face) for face in remf); r=module().apply_delete_edge_face(o,{"face_ids":[0]},editable=lambda _:True,selectable=True); a=sig(o); assert r["delete_mode"]=="EDGE_FACE"; assert r["before_counts"]==b["counts"]==[8,12,6,24]; assert r["after_counts"]==a["counts"]==[8,8,1,4]; assert len(r["removed_edge_ids"])==len(reme)==4; assert len(r["removed_face_ids"])==len(remf)==5; assert r["removed_loops"]==remloops==20; assert sorted(a["vertices"])==sorted(b["vertices"]); assert sorted(a["edges"])==sorted(e for e in b["edges"] if e not in boundary); assert sorted(a["faces"])==sorted(f for f in b["faces"] if f not in remf); assert b["uv_layers"]==a["uv_layers"]; assert b["materials"]==a["materials"]; assert a["uv"]==sorted(x for x in b["uv"] if x[0] not in remf); assert a["face_material"]==sorted(x for x in b["face_material"] if x[0] not in remf); bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True); print("MESH150_APPLY_PASS",json.dumps(r,ensure_ascii=False))
def inspect(path): print("MESH150_STATE",json.dumps(sig(openo(path)),ensure_ascii=False))
args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create": make(Path(args[1]))
elif args[0]=="guards": guards(Path(args[1]))
elif args[0]=="apply": apply(Path(args[1]),Path(args[2]))
elif args[0]=="inspect": inspect(Path(args[1]))
else: raise SystemExit(f"unknown fixture command: {args[0]}")
