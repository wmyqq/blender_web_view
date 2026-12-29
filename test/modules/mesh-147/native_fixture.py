import importlib.util,json,sys
from pathlib import Path
import bpy
ROOT=Path(sys.argv[sys.argv.index("--")+1]);MODULE=ROOT/"server/modules/mesh-147/native_select_sharp.py"
def module():
 s=importlib.util.spec_from_file_location("mesh147",MODULE);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def make(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2);o=bpy.context.object;o.name="Sharp Fixture";o.data.name="Sharp Fixture Mesh";mat=bpy.data.materials.new("Sharp Material");o.data.materials.append(mat)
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
 m=o.data;return {"counts":[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],"coords":coords(m),"edges":edges(m),"faces":faces(m),"uv":uv(m),"materials":[s.name if s else None for s in m.materials],"face_material":mats(m),"sharp":[bool(e.use_edge_sharp) for e in m.edges],"selection":{"v":[v.index for v in m.vertices if v.select],"e":[e.index for e in m.edges if e.select],"f":[p.index for p in m.polygons if p.select]},"hidden":{"v":[v.index for v in m.vertices if v.hide],"e":[e.index for e in m.edges if e.hide],"f":[p.index for p in m.polygons if p.hide]}}
def openo(path):bpy.ops.wm.open_mainfile(filepath=str(path));return bpy.data.objects["Sharp Fixture"]
def guards(path):
 o=openo(path);op=module().apply_select_sharp;frozen=sig(o);bad=[{}, {"sharpness":"0.5"},{"sharpness":float("nan")},{"sharpness":float("inf")},{"sharpness":-0.1},{"sharpness":4.0},{"sharpness":True},{"sharpness":0.5,"extra":1}];errs=[]
 for d in bad:
  try:op(o,d,editable=lambda _:True,selectable=True)
  except ValueError as e:errs.append(str(e))
  else:raise AssertionError("invalid sharpness accepted")
  assert sig(o)==frozen
 o.data.edges[0].hide=True
 try:op(o,{"sharpness":.5},editable=lambda _:True,selectable=True)
 except ValueError:pass
 else:raise AssertionError("hidden edge accepted")
 o.data.edges[0].hide=False;assert sig(o)==frozen;mod=o.modifiers.new("Active test","SUBSURF");mod.show_viewport=True
 try:op(o,{"sharpness":.5},editable=lambda _:True,selectable=True)
 except ValueError:pass
 else:raise AssertionError("modifier accepted")
 assert sig(o)==frozen;o.modifiers.remove(mod);print("MESH147_GUARDS_PASS",json.dumps(errs,ensure_ascii=False))
def matrix(path,out):
 rec=[]
 for angle in (0.1,0.523598,1.0,3.14):
  o=openo(path);before=sig(o);r=module().apply_select_sharp(o,{"sharpness":angle},editable=lambda _:True,selectable=True);after=sig(o);assert r["counts"]==before["counts"]==after["counts"];assert before["coords"]==after["coords"] and before["edges"]==after["edges"] and before["faces"]==after["faces"];assert before["uv"]==after["uv"] and before["face_material"]==after["face_material"];assert before["sharp"]==after["sharp"];assert len(after["selection"]["e"])<=len(after["edges"]);rec.append(r)
  if angle==0.523598:bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
 print("MESH147_MATRIX_PASS",len(rec),json.dumps(rec,ensure_ascii=False))
def inspect(path):print("MESH147_STATE",json.dumps(sig(openo(path)),ensure_ascii=False))
a=sys.argv[sys.argv.index("--")+2:]
if a[0]=="create":make(Path(a[1]))
elif a[0]=="guards":guards(Path(a[1]))
elif a[0]=="matrix":matrix(Path(a[1]),Path(a[2]))
elif a[0]=="inspect":inspect(Path(a[1]))
else:raise SystemExit(a[0])
