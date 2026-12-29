"""QA-14 chain fixture for MESH-153 UV Reverse -> MESH-154 UV Rotate."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH153 = ROOT / "server/modules/mesh-153/native_uvs_reverse.py"
MESH154 = ROOT / "server/modules/mesh-154/native_uvs_rotate.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA14 UV Chain Grid"
UNRELATED = "QA14 Unrelated Object"
FACE_IDS = [0, 2]


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def _key(value):
    return tuple(round(float(item), 8) for item in value)


def _selection(mesh):
    return {"v": [x.index for x in mesh.vertices if x.select],
            "e": [x.index for x in mesh.edges if x.select],
            "f": [x.index for x in mesh.polygons if x.select]}


def _hidden(mesh):
    return {"v": [x.index for x in mesh.vertices if x.hide],
            "e": [x.index for x in mesh.edges if x.hide],
            "f": [x.index for x in mesh.polygons if x.hide]}


def _topology(mesh):
    return {"counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
            "coords": tuple(_key(v.co) for v in mesh.vertices),
            "edges": tuple(tuple(sorted(int(i) for i in e.vertices)) for e in mesh.edges),
            "faces": tuple(tuple(sorted(int(i) for i in p.vertices)) for p in mesh.polygons)}


def _uv_state(mesh):
    state = {}
    for layer in mesh.uv_layers:
        entries = []
        for p in mesh.polygons:
            for li in p.loop_indices:
                entries.append((int(p.index), int(mesh.loops[li].vertex_index), _key(layer.data[li].uv)))
        state[layer.name] = tuple(sorted(entries))
    return state


def _structural(obj):
    mesh = obj.data
    return {"topology": _topology(mesh), "uv": _uv_state(mesh),
            "uv_names": tuple(layer.name for layer in mesh.uv_layers),
            "active_uv": int(mesh.uv_layers.active_index),
            "materials": tuple(slot.name if slot else None for slot in mesh.materials),
            "face_material": tuple(int(p.material_index) for p in mesh.polygons),
            "seams": tuple(i for i,e in enumerate(mesh.edges) if e.use_seam)}


def _full(obj):
    return {"structural": _structural(obj), "selection": _selection(obj.data), "hidden": _hidden(obj.data)}


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=3, y_subdivisions=3, size=2.0)
    target=bpy.context.object; target.name=TARGET; mesh=target.data; mesh.name=TARGET+" Mesh"
    while mesh.uv_layers: mesh.uv_layers.remove(mesh.uv_layers[0])
    uv=mesh.uv_layers.new(name="QA14_UV_Main"); alt=mesh.uv_layers.new(name="QA14_UV_Alt"); mesh.uv_layers.active_index=0
    for li,loop in enumerate(mesh.loops):
        v=mesh.vertices[loop.vertex_index]; u=(float(v.co.x)+1)/2; w=(float(v.co.y)+1)/2
        uv.data[li].uv=(u,w); alt.data[li].uv=(u*.5,w*.5)
    mesh.materials.append(bpy.data.materials.new("QA14 Material A")); mesh.materials.append(bpy.data.materials.new("QA14 Material B"))
    for p in mesh.polygons: p.material_index=p.index%2; p.select=False; p.hide=False
    for x in list(mesh.vertices)+list(mesh.edges): x.select=False; x.hide=False
    mesh.edges[0].use_seam=True
    other_mesh=bpy.data.meshes.new(UNRELATED+" Mesh"); other_mesh.from_pydata([(6,6,0),(7,6,0),(6,7,0)],[],[(0,1,2)]); other=bpy.data.objects.new(UNRELATED,other_mesh); bpy.context.collection.objects.link(other); other.location=(4,5,6); other.select_set(False)
    target.select_set(True); bpy.context.view_layer.objects.active=target; bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


def create(path):
    _make_fixture(path); print("QA14_FIXTURE_CREATED",json.dumps({"face_ids":FACE_IDS,"target":TARGET,"unrelated":UNRELATED},ensure_ascii=False))


def chain(path,output):
    target,unrelated=_open(path); before=_full(target); before_other=_full(unrelated); m153=_load(MESH153,"qa14_m153");m154=_load(MESH154,"qa14_m154")
    rev=m153.apply_uvs_reverse(target,{"face_ids":FACE_IDS},editable=lambda _:True,selectable=True); mid=_full(target)
    assert rev["topology_counts"]==before["structural"]["topology"]["counts"]; assert mid["structural"]["topology"]==before["structural"]["topology"]; assert mid["structural"]["uv_names"]==before["structural"]["uv_names"]; assert mid["structural"]["active_uv"]==before["structural"]["active_uv"]; assert mid["structural"]["materials"]==before["structural"]["materials"]; assert mid["structural"]["seams"]==before["structural"]["seams"]
    # Reverse changes active UV only on selected faces and leaves secondary layer untouched.
    for name in ("QA14_UV_Main",): assert any(a!=b for a,b in zip(before["structural"]["uv"][name],mid["structural"]["uv"][name]))
    assert mid["structural"]["uv"]["QA14_UV_Alt"]==before["structural"]["uv"]["QA14_UV_Alt"]
    rot=m154.apply_uvs_rotate(target,{"face_ids":FACE_IDS,"use_ccw":True},editable=lambda _:True,selectable=True); after=_full(target)
    assert rot["topology_counts"]==before["structural"]["topology"]["counts"]; assert after["structural"]["topology"]==before["structural"]["topology"]; assert after["structural"]["uv_names"]==before["structural"]["uv_names"]; assert after["structural"]["active_uv"]==before["structural"]["active_uv"]; assert after["structural"]["materials"]==before["structural"]["materials"]; assert after["structural"]["face_material"]==before["structural"]["face_material"]; assert after["structural"]["seams"]==before["structural"]["seams"]; assert after["structural"]["uv"]["QA14_UV_Alt"]==before["structural"]["uv"]["QA14_UV_Alt"]; assert after["structural"]["uv"]["QA14_UV_Main"]!=mid["structural"]["uv"]["QA14_UV_Main"]; assert _full(unrelated)==before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True); print("QA14_CHAIN_PASS",json.dumps({"counts":after["structural"]["topology"]["counts"],"face_ids":FACE_IDS,"uv_layers":list(after["structural"]["uv_names"]),"active_uv":after["structural"]["active_uv"],"materials":list(after["structural"]["materials"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))


def stale(path):
    target,_=_open(path);m154=_load(MESH154,"qa14_m154_stale");frozen=_full(target)
    try:m154.apply_uvs_rotate(target,{"face_ids":[999],"use_ccw":True},editable=lambda _:True,selectable=True)
    except ValueError as e:msg=str(e)
    else:raise AssertionError("invalid face seed accepted")
    assert _full(target)==frozen;print("QA14_STALE_SEED_PASS",json.dumps({"zero_write":True,"error":msg,"dot_id":DOT_ID},ensure_ascii=False))


def inspect(path):
    target,unrelated=_open(path);print("QA14_REOPEN_PASS",json.dumps({"counts":_structural(target)["topology"]["counts"],"uv_layers":list(_structural(target)["uv_names"]),"unrelated_counts":_structural(unrelated)["topology"]["counts"]},ensure_ascii=False))

args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create":create(args[1])
elif args[0]=="chain":chain(args[1],args[2])
elif args[0]=="stale":stale(args[1])
elif args[0]=="inspect":inspect(args[1])
else:raise SystemExit(args[0])
