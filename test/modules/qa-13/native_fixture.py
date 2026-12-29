"""QA-13 chain fixture for MESH-147 Select Sharp -> MESH-148 Delete Edges."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH147 = ROOT / "server/modules/mesh-147/native_select_sharp.py"
MESH148 = ROOT / "server/modules/mesh-148/native_delete_edges.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA13 Folded Sharp Mesh"
UNRELATED = "QA13 Unrelated Object"


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def _mesh(value):
    return value.data if hasattr(value, "type") and value.type == "MESH" else value


def _key(value):
    return tuple(round(float(item), 8) for item in value)


def _selection(value):
    mesh = _mesh(value)
    return {"v": [item.index for item in mesh.vertices if item.select],
            "e": [item.index for item in mesh.edges if item.select],
            "f": [item.index for item in mesh.polygons if item.select]}


def _hidden(value):
    mesh = _mesh(value)
    return {"v": [item.index for item in mesh.vertices if item.hide],
            "e": [item.index for item in mesh.edges if item.hide],
            "f": [item.index for item in mesh.polygons if item.hide]}


def _uv_state(mesh):
    state = {}
    for layer in mesh.uv_layers:
        entries = []
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                entries.append((int(poly.index), int(mesh.loops[li].vertex_index),
                                _key(layer.data[li].uv)))
        state[layer.name] = tuple(sorted(entries))
    return state


def _uv_corners(state, exclude_faces=None):
    excluded = set(exclude_faces or ())
    return {name: tuple(sorted((item[1], item[2]) for item in entries
                               if item[0] not in excluded))
            for name, entries in state.items()}


def _face_material(mesh):
    return tuple(sorted((tuple(sorted(int(i) for i in poly.vertices)),
                         int(poly.material_index)) for poly in mesh.polygons))


def _structural(mesh_object):
    mesh = mesh_object.data
    return {"counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
            "coords": tuple(_key(v.co) for v in mesh.vertices),
            "edges": tuple(tuple(sorted(int(i) for i in e.vertices)) for e in mesh.edges),
            "faces": tuple(tuple(sorted(int(i) for i in p.vertices)) for p in mesh.polygons),
            "uv_names": tuple(layer.name for layer in mesh.uv_layers),
            "uv": _uv_state(mesh),
            "materials": tuple(slot.name if slot else None for slot in mesh.materials),
            "face_material": _face_material(mesh),
            "seam_indices": tuple(i for i,e in enumerate(mesh.edges) if e.use_seam)}


def _full(obj):
    return {"structural": _structural(obj), "selection": _selection(obj), "hidden": _hidden(obj)}


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [(0,0,0),(1,0,0),(1,1,0),(0,1,1),(3,0,0),(4,0,0),(4,1,0),(3,1,0)]
    faces = [(0,1,2),(0,2,3),(4,5,6,7)]
    mesh = bpy.data.meshes.new(TARGET + " Mesh")
    mesh.from_pydata(verts, [], faces); mesh.update()
    mesh.uv_layers.new(name="QA13_UV_Main"); mesh.uv_layers.new(name="QA13_UV_Alt"); mesh.uv_layers.active_index=0
    for li,loop in enumerate(mesh.loops):
        v=mesh.vertices[loop.vertex_index]; u=(float(v.co.x)+1)/5; w=(float(v.co.y)+1)/3
        mesh.uv_layers[0].data[li].uv=(u,w); mesh.uv_layers[1].data[li].uv=(u*.5,w*.5)
    mesh.materials.append(bpy.data.materials.new("QA13 Material A")); mesh.materials.append(bpy.data.materials.new("QA13 Material B"))
    for p in mesh.polygons: p.material_index=p.index%2; p.select=False; p.hide=False
    for x in list(mesh.vertices)+list(mesh.edges): x.select=False; x.hide=False
    mesh.edges[0].use_seam=True
    target=bpy.data.objects.new(TARGET,mesh); bpy.context.collection.objects.link(target)
    om=bpy.data.meshes.new(UNRELATED+" Mesh"); om.from_pydata([(8,8,0),(9,8,0),(8,9,0)],[],[(0,1,2)]); other=bpy.data.objects.new(UNRELATED,om); bpy.context.collection.objects.link(other); other.location=(4,5,6); other.select_set(False)
    target.select_set(True); bpy.context.view_layer.objects.active=target; bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


def create(path):
    _make_fixture(path); print("QA13_FIXTURE_CREATED",json.dumps({"sharpness":0.5,"target":TARGET,"unrelated":UNRELATED},ensure_ascii=False))


def chain(path,output):
    target,unrelated=_open(path); before=_full(target); before_other=_full(unrelated); m147=_load(MESH147,"qa13_m147"); m148=_load(MESH148,"qa13_m148")
    sharp=m147.apply_select_sharp(target,{"sharpness":0.5},editable=lambda _:True,selectable=True); mid=_full(target)
    selected=sharp["selected_edges"]; assert selected, "sharp selection unexpectedly empty"; assert mid["structural"]==before["structural"]; assert mid["selection"]["e"]==selected
    deleted=m148.apply_delete_edges(target,{"edge_ids":selected},editable=lambda _:True,selectable=True); after=_full(target)
    removed=set(deleted["removed_face_ids"]); assert removed=={0,1}; assert after["structural"]["coords"]==before["structural"]["coords"]; assert after["structural"]["edges"] != before["structural"]["edges"]; assert after["structural"]["counts"]==[8,8,1,4]
    assert after["structural"]["faces"]==before["structural"]["faces"][2:]; assert after["structural"]["uv_names"]==before["structural"]["uv_names"]; assert _uv_corners(after["structural"]["uv"])==_uv_corners(before["structural"]["uv"],removed); assert after["structural"]["materials"]==before["structural"]["materials"]; assert after["structural"]["face_material"]==tuple(item for item in before["structural"]["face_material"] if item[0] not in {before["structural"]["faces"][i] for i in removed}); assert not after["structural"]["seam_indices"]; assert _full(unrelated)==before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True); print("QA13_CHAIN_PASS",json.dumps({"before_counts":before["structural"]["counts"],"selected_edges":selected,"removed_faces":sorted(removed),"after_counts":after["structural"]["counts"],"remaining_face":list(after["structural"]["faces"][0]),"uv_layers":list(after["structural"]["uv_names"]),"materials":list(after["structural"]["materials"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))


def stale(path):
    target,_=_open(path);m148=_load(MESH148,"qa13_m148_stale");frozen=_full(target)
    try:m148.apply_delete_edges(target,{"edge_ids":[999]},editable=lambda _:True,selectable=True)
    except ValueError as e: msg=str(e)
    else: raise AssertionError("invalid edge seed accepted")
    assert _full(target)==frozen; print("QA13_STALE_SEED_PASS",json.dumps({"zero_write":True,"error":msg,"dot_id":DOT_ID},ensure_ascii=False))


def inspect(path):
    target,unrelated=_open(path); print("QA13_REOPEN_PASS",json.dumps({"target_counts":_structural(target)["counts"],"target_faces":[list(f) for f in _structural(target)["faces"]],"unrelated_counts":_structural(unrelated)["counts"]},ensure_ascii=False))

args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create":create(args[1])
elif args[0]=="chain":chain(args[1],args[2])
elif args[0]=="stale":stale(args[1])
elif args[0]=="inspect":inspect(args[1])
else:raise SystemExit(args[0])
