import importlib.util,json,sys
from pathlib import Path
import bpy
ROOT=Path(sys.argv[sys.argv.index("--")+1]); MODULE=ROOT/"server/modules/mesh-146/native_sort_elements.py"
def module():
 s=importlib.util.spec_from_file_location("mesh146",MODULE);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2);o=bpy.context.object;o.name="Sort Elements Fixture";o.data.name="Sort Elements Fixture Mesh";mat=bpy.data.materials.new("Sort Elements Material");o.data.materials.append(mat)
 for e in list(o.data.vertices)+list(o.data.edges)+list(o.data.polygons):e.select=False;e.hide=False
 o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def coords(m):return [tuple(round(float(x),8) for x in v.co) for v in m.vertices]
def edges(m):
 c=coords(m);return sorted(tuple(sorted((c[e.vertices[0]],c[e.vertices[1]]))) for e in m.edges)
def faces(m):
 c=coords(m);return sorted(tuple(sorted(c[i] for i in p.vertices)) for p in m.polygons)
def uv(m):
 c=coords(m);out=[]
 for p in m.polygons:
  ls=[]
  for layer in m.uv_layers:ls.append(tuple(sorted((c[m.loops[l].vertex_index],tuple(round(float(v),8) for v in layer.data[l].uv)) for l in p.loop_indices)))
  out.append(tuple(ls))
 return sorted(out)
def mats(m):
 c=coords(m);return sorted((tuple(sorted(c[i] for i in p.vertices)),int(p.material_index)) for p in m.polygons)
def sig(o):
 m=o.data;return {"counts":[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],"coords":coords(m),"edges":edges(m),"faces":faces(m),"uv":uv(m),"materials":[s.name if s else None for s in m.materials],"face_material":mats(m),"selection":{"v":[x.index for x in m.vertices if x.select],"e":[x.index for x in m.edges if x.select],"f":[x.index for x in m.polygons if x.select]},"hidden":{"v":[x.index for x in m.vertices if x.hide],"e":[x.index for x in m.edges if x.hide],"f":[x.index for x in m.polygons if x.hide]}}
def openo(path):bpy.ops.wm.open_mainfile(filepath=str(path));return bpy.data.objects["Sort Elements Fixture"]
def base():return {"elements":"VERT","ids":[0,1,2],"type":"REVERSE","reverse":False,"seed":7}
def guards(path):
 o=openo(path);op=module().apply_sort_elements;frozen=sig(o);b=base();bad=[{**b,"ids":[]},{**b,"ids":[0,0]},{**b,"ids":[99]},{**b,"ids":["0",1,2]},{**b,"elements":"VERT,EDGE"},{**b,"type":"VIEW_ZAXIS"},{**b,"seed":-1},{**b,"reverse":1},{**b,"extra":True}];errs=[]
 for d in bad:
  try:op(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errs.append(str(e))
  else:raise AssertionError("invalid request accepted")
  assert sig(o)==frozen
 o.data.vertices[0].hide=True
 try:op(o,b,editable=lambda _:True,selectable=True)
 except ValueError:pass
 else:raise AssertionError("hidden element accepted")
 o.data.vertices[0].hide=False;assert sig(o)==frozen;mod=o.modifiers.new("Active test","SUBSURF");mod.show_viewport=True
 try:op(o,b,editable=lambda _:True,selectable=True)
 except ValueError:pass
 else:raise AssertionError("modifier accepted")
 assert sig(o)==frozen;o.modifiers.remove(mod);print("MESH146_GUARDS_PASS",json.dumps(errs,ensure_ascii=False))
def matrix(path,out):
 rec=[]
 for typ in ("REVERSE","RANDOMIZE","SELECTED","MATERIAL"):
  o=openo(path);before=sig(o);d={"elements":"VERT","ids":[0,1,2],"type":typ,"reverse":False,"seed":7};r=module().apply_sort_elements(o,d,editable=lambda _:True,selectable=True);after=sig(o);assert r["before_counts"]==r["after_counts"]==before["counts"]==after["counts"];assert before["edges"]==after["edges"];assert before["faces"]==after["faces"];assert before["uv"]==after["uv"];assert before["face_material"]==after["face_material"]
  if typ in ("REVERSE","RANDOMIZE"):assert before["coords"]!=after["coords"]
  rec.append(r)
  if typ=="REVERSE":bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
 print("MESH146_MATRIX_PASS",len(rec),json.dumps(rec,ensure_ascii=False))
def inspect(path):print("MESH146_STATE",json.dumps(sig(openo(path)),ensure_ascii=False))
a=sys.argv[sys.argv.index("--")+2:]
if a[0]=="create":make(Path(a[1]))
elif a[0]=="guards":guards(Path(a[1]))
elif a[0]=="matrix":matrix(Path(a[1]),Path(a[2]))
elif a[0]=="inspect":inspect(Path(a[1]))
else:raise SystemExit(a[0])
