"""QA-24: native Select Linked Flat Faces -> Limited Dissolve chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH140 = ROOT / "server/modules/mesh-140/native_select_flat.py"
MESH151 = ROOT / "server/modules/mesh-151/native_limited_dissolve.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA24 Flat Dissolve Target"
UNRELATED = "QA24 Unrelated Object"
FLAT_DATA = {"ids": [0], "sharpness": 0.01}
DISSOLVE_TEMPLATE = {
    "angle_degrees": 180.0, "use_dissolve_boundaries": False,
    "delimit": ["NORMAL"],
}


def _load(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _key(values):
    return tuple(round(float(value), 8) for value in values)


def _coords(mesh):
    return [_key(vertex.co) for vertex in mesh.vertices]


def _edge_key(edge, coords):
    return tuple(sorted((coords[int(edge.vertices[0])], coords[int(edge.vertices[1])])))


def _face_key(polygon, coords):
    return tuple(sorted(coords[int(index)] for index in polygon.vertices))


def _uv_state(mesh, coords):
    records = {layer.name: [] for layer in mesh.uv_layers}
    for polygon in mesh.polygons:
        face_key = _face_key(polygon, coords)
        for layer in mesh.uv_layers:
            corners = tuple(sorted(
                (coords[int(mesh.loops[loop_index].vertex_index)],
                 _key(layer.data[loop_index].uv))
                for loop_index in polygon.loop_indices
            ))
            records[layer.name].append((face_key, corners))
    return {name: tuple(sorted(values)) for name, values in records.items()}


def _material_state(mesh, coords):
    return tuple(sorted(
        (_face_key(polygon, coords), int(polygon.material_index))
        for polygon in mesh.polygons
    ))


def _selection_by_coord(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices if item.select)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges if item.select)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons if item.select)),
    }


def _hidden_by_coord(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices if item.hide)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges if item.hide)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons if item.hide)),
    }


def _seams(mesh, coords):
    return tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges if edge.use_seam))


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "vertex_set": tuple(sorted(coords)),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(polygon, coords) for polygon in mesh.polygons)),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv_active": int(mesh.uv_layers.active_index),
        "uv": _uv_state(mesh, coords),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _material_state(mesh, coords),
        "seams": _seams(mesh, coords),
    }


def _full(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "structural": _structural(obj),
        "selection": _selection_by_coord(mesh, coords),
        "hidden": _hidden_by_coord(mesh, coords),
    }


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=3, y_subdivisions=3, size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA24_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA24_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA24 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA24 Material B"))
    for polygon in mesh.polygons:
        polygon.material_index = polygon.index % 2
        polygon.select = False
        polygon.hide = False
    for edge in mesh.edges:
        edge.select = False
        edge.hide = False
    for vertex in mesh.vertices:
        vertex.select = False
        vertex.hide = False
    mesh.edges[0].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                                (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(bpy.data.materials.new("QA24 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA24_FIXTURE_CREATED", json.dumps({
        "before_counts": [16, 24, 9, 36], "flat": FLAT_DATA,
        "dissolve": {**DISSOLVE_TEMPLATE, "face_ids": list(range(9))},
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def _native_select_face_seed(mesh, index):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence: item.select_set(False)
    bm.faces[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_select_flat(target):
    _native_select_face_seed(target.data, 0)
    result = bpy.ops.mesh.faces_select_linked_flat(sharpness=0.01)
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def _native_dissolve(target, ids):
    _native_select_face_seed(target.data, ids[0])
    # Re-establish all selected face IDs explicitly for the native oracle.
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(target.data); bm.faces.ensure_lookup_table()
    for face in bm.faces: face.select_set(False)
    for index in ids: bm.faces[index].select_set(True)
    bm.select_flush_mode(); bmesh.update_edit_mesh(target.data, destructive=False)
    result = bpy.ops.mesh.dissolve_limited(angle_limit=3.141592653589793,
                                           use_dissolve_boundaries=False,
                                           delimit={"NORMAL"})
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target); before_unrelated = _full(unrelated)
    mesh140 = _load(MESH140, "qa24_mesh140_chain")
    mesh151 = _load(MESH151, "qa24_mesh151_chain")
    flat_result = mesh140.apply_select_flat(target, FLAT_DATA, editable=lambda _: True, selectable=True)
    middle = _full(target)
    face_ids = flat_result["selected"]["f"]
    assert face_ids == list(range(9))
    assert flat_result["counts"] == middle["structural"]["counts"] == before["structural"]["counts"] == [16,24,9,36]
    assert middle["structural"] == before["structural"] and middle["hidden"] == before["hidden"]
    assert _full(unrelated) == before_unrelated
    dissolve_result = mesh151.apply_limited_dissolve(target, {**DISSOLVE_TEMPLATE,"face_ids":face_ids}, editable=lambda _:True, selectable=True)
    after = _full(target)
    assert dissolve_result["after_counts"] == after["structural"]["counts"] == [4,4,1,4]
    assert all(len(coord)==3 for coord in after["structural"]["vertex_set"])
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA24_CHAIN_PASS", json.dumps({"before_counts":before["structural"]["counts"],"selected_faces":face_ids,"after_counts":after["structural"]["counts"],"uv_layers":list(after["structural"]["uv_names"]),"materials":list(after["structural"]["materials"]),"seam_count":len(after["structural"]["seams"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path); before_unrelated=_full(unrelated)
    _native_select_flat(target); selected=[p.index for p in target.data.polygons if p.select]; assert selected==list(range(9))
    _native_dissolve(target, selected); after=_full(target); assert after["structural"]["counts"]==[4,4,1,4]; assert _full(unrelated)==before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
    print("QA24_ORACLE_PASS",json.dumps({"selected_faces":selected,"after_counts":after["structural"]["counts"],"seam_count":len(after["structural"]["seams"]),"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))


def compare(chain_path,oracle_path):
    ct,co=_open(chain_path); cs=_full(ct); cos=_full(co); ot,oo=_open(oracle_path); os=_full(ot); oos=_full(oo); assert cs==os and cos==oos
    print("QA24_ORACLE_COMPARE_PASS",json.dumps({"chain_counts":cs["structural"]["counts"],"oracle_counts":os["structural"]["counts"],"identity_comparison":"coordinate-key topology/UV/material/seam/selection/hidden","dot_id":DOT_ID},ensure_ascii=False))


def stale(path):
    target,_=_open(path); mesh140=_load(MESH140,"qa24_mesh140_stale");mesh151=_load(MESH151,"qa24_mesh151_stale");frozen=_full(target);errors=[]
    for data in ({"ids":[999],"sharpness":0.01},{"ids":[0,0],"sharpness":0.01}):
        try: mesh140.apply_select_flat(target,data,editable=lambda _:True,selectable=True)
        except ValueError as error: errors.append(str(error))
        else: raise AssertionError("invalid/duplicate flat seed accepted")
        assert _full(target)==frozen
    flat=mesh140.apply_select_flat(target,FLAT_DATA,editable=lambda _:True,selectable=True); after_flat=_full(target); ids=flat["selected"]["f"]
    for data in ({**DISSOLVE_TEMPLATE,"face_ids":[999]},{**DISSOLVE_TEMPLATE,"face_ids":[0,0]}):
        try: mesh151.apply_limited_dissolve(target,data,editable=lambda _:True,selectable=True)
        except ValueError as error: errors.append(str(error))
        else: raise AssertionError("invalid/duplicate dissolve seed accepted")
        assert _full(target)==after_flat
    print("QA24_STALE_SEED_PASS",json.dumps({"zero_write":True,"errors":errors,"dot_id":DOT_ID},ensure_ascii=False))


def inspect(path):
    target,unrelated=_open(path);state=_full(target);print("QA24_REOPEN_PASS",json.dumps({"target_counts":state["structural"]["counts"],"uv_layers":list(state["structural"]["uv_names"]),"seam_count":len(state["structural"]["seams"]),"unrelated_counts":_structural(unrelated)["counts"],"dot_id":DOT_ID},ensure_ascii=False))

args=sys.argv[sys.argv.index("--")+2:]
if args[0]=="create":create(args[1])
elif args[0]=="chain":chain(args[1],args[2])
elif args[0]=="oracle":oracle(args[1],args[2])
elif args[0]=="compare":compare(args[1],args[2])
elif args[0]=="stale":stale(args[1])
elif args[0]=="inspect":inspect(args[1])
else:raise SystemExit(args[0])
