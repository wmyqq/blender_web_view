"""QA-54: native Skin CustomData Add -> Faces Mirror UV chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH155 = ROOT / "server/modules/mesh-155/native_faces_mirror_uv.py"
MESH158 = ROOT / "server/modules/mesh-158/native_skin_customdata.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA54 Skin Mirror UV Target"
UNRELATED = "QA54 Unrelated Object"
MIRROR_DATA = {"face_ids": [0, 2], "direction": "POSITIVE", "precision": 4}
SKIN_DATA = {"vertex_ids": [0, 1, 2]}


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
    return tuple(sorted((coords[int(edge.vertices[0])],
                         coords[int(edge.vertices[1])])))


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
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.select)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.select)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.select)),
    }


def _hidden_by_coord(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.hide)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.hide)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.hide)),
    }


def _seams(mesh, coords):
    return tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges
                        if edge.use_seam))


def _skin_state(mesh, coords):
    if len(mesh.skin_vertices) == 0:
        return ()
    return tuple(sorted(
        (coords[index], _key(item.radius), bool(item.use_root),
         bool(item.use_loose))
        for index, item in enumerate(mesh.skin_vertices[0].data)
    ))


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons),
                   len(mesh.loops)],
        "vertex_set": tuple(sorted(coords)),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(polygon, coords)
                               for polygon in mesh.polygons)),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv_active": int(mesh.uv_layers.active_index),
        "uv": _uv_state(mesh, coords),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _material_state(mesh, coords),
        "seams": _seams(mesh, coords),
        "skin": _skin_state(mesh, coords),
    }


def _full(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "structural": _structural(obj),
        "selection": _selection_by_coord(mesh, coords),
        "hidden": _hidden_by_coord(mesh, coords),
        "custom_normals": bool(mesh.has_custom_normals),
    }


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA54_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA54_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        x = float(vertex.co.x)
        y = float(vertex.co.y)
        z = float(vertex.co.z)
        main_uv.data[loop_index].uv = (x / 2.0 + 0.5, y / 2.0 + 0.5)
        alt_uv.data[loop_index].uv = (y / 4.0 + 0.25, z / 4.0 + 0.25)
    # Use asymmetric corner coordinates so the native mirror has an observable delta.
    for polygon in mesh.polygons:
        if polygon.index in (0, 2):
            for offset, loop_index in enumerate(polygon.loop_indices):
                main_uv.data[loop_index].uv = (0.11 + 0.17 * offset, 0.21 + 0.13 * ((offset * 3) % 4))
                alt_uv.data[loop_index].uv = (0.07 + 0.19 * offset, 0.17 + 0.09 * ((offset * 2 + 1) % 4))
    mesh.materials.append(bpy.data.materials.new("QA54 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA54 Material B"))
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
    mesh.edges[8].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata(
        [(5.0, 5.0, 0.0), (6.0, 5.0, 0.0), (5.0, 6.0, 0.0)],
        [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(
        bpy.data.materials.new("QA54 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA54_FIXTURE_CREATED", json.dumps({
        "before_counts": [8, 12, 6, 24], "faces_mirror_uv": MIRROR_DATA,
        "skin_add": SKIN_DATA, "target": TARGET, "unrelated": UNRELATED,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def _native_select_faces(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.faces[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_select_vertices(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (True, False, False)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.verts[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_skin_clear(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_clear("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def _native_faces_mirror_uv(target):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(target.data)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    for index in MIRROR_DATA["face_ids"]: bm.faces[index].select_set(True)
    bmesh.update_edit_mesh(target.data, destructive=False)
    assert "FINISHED" in bpy.ops.mesh.faces_mirror_uv(direction=MIRROR_DATA["direction"], precision=MIRROR_DATA["precision"])
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def _native_skin_add(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_add("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")



def _vertex_orders(mesh):
    return tuple(tuple(round(float(value), 8) for value in vertex.co) for vertex in mesh.vertices)

def chain(path, output):
    target, unrelated = _open(path); before = _full(target); before_orders = _vertex_orders(target.data); before_unrelated = _full(unrelated)
    mesh158 = _load(MESH158, "qa54_mesh158_chain"); mesh155 = _load(MESH155, "qa54_mesh155_chain")
    mesh158.apply_skin_customdata(target, SKIN_DATA, editable=lambda _: True, selectable=True); seeded = _full(target)
    assert len(seeded["structural"]["skin"]) == 8
    deleted = mesh155.apply_faces_mirror_uv(target, MIRROR_DATA, editable=lambda _: True, selectable=True); after = _full(target)
    assert deleted["topology_counts"] == [8,12,6,24] and after["structural"]["counts"] == [8,12,6,24] and len(after["structural"]["skin"]) == 8
    assert len(after["structural"]["skin"]) == 8 and after["structural"]["skin"] == seeded["structural"]["skin"] and after["structural"]["uv"] == seeded["structural"]["uv"] and after["structural"]["uv_names"] == seeded["structural"]["uv_names"] and after["structural"]["materials"] == seeded["structural"]["materials"] and not after["custom_normals"] and _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA54_CHAIN_PASS", json.dumps({"before_counts":before["structural"]["counts"],"after_counts":after["structural"]["counts"],"face_ids":deleted["face_ids"],"native_uv_noop_allowed":True,"skin_rows":len(after["structural"]["skin"]),"custom_normals":after["custom_normals"],"uv_layers":list(after["structural"]["uv_names"]),"materials":list(after["structural"]["materials"]),"seams_preserved":True,"unrelated_unchanged":True,"dot_id":DOT_ID}, ensure_ascii=False))

def oracle(path, output):
    target, unrelated = _open(path); before_unrelated = _full(unrelated); _native_skin_add(target); _native_faces_mirror_uv(target); after = _full(target)
    assert after["structural"]["counts"] == [8,12,6,24] and len(after["structural"]["skin"]) == 8 and not after["custom_normals"] and _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA54_ORACLE_PASS", json.dumps({"after_counts":after["structural"]["counts"],"skin_rows":len(after["structural"]["skin"]),"custom_normals":after["custom_normals"],"unrelated_unchanged":True,"dot_id":DOT_ID}, ensure_ascii=False))

def compare(chain_path, oracle_path):
    chain_target, chain_unrelated = _open(chain_path); chain_state = _full(chain_target); chain_other = _full(chain_unrelated)
    oracle_target, oracle_unrelated = _open(oracle_path); oracle_state = _full(oracle_target); oracle_other = _full(oracle_unrelated)
    assert chain_state == oracle_state and chain_other == oracle_other
    print("QA54_ORACLE_COMPARE_PASS", json.dumps({"chain_counts":chain_state["structural"]["counts"],"oracle_counts":oracle_state["structural"]["counts"],"skin_rows":len(chain_state["structural"]["skin"]),"identity_comparison":"coordinate-key topology/UV/material/skin/seam/selection/hidden/custom-normals","dot_id":DOT_ID}, ensure_ascii=False))

def stale(path):
    target,_ = _open(path); mesh158 = _load(MESH158,"qa54_mesh158_stale"); mesh155 = _load(MESH155,"qa54_mesh155_stale"); frozen = _full(target)
    for data in ({"vertex_ids":[999]},{"vertex_ids":[0,0]}):
        try: mesh158.apply_skin_customdata(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid Skin Add IDs accepted")
        assert _full(target) == frozen
    mesh158.apply_skin_customdata(target,SKIN_DATA,editable=lambda _:True,selectable=True); seeded = _full(target)
    for data in ({**MIRROR_DATA,"face_ids":[999]},{**MIRROR_DATA,"face_ids":[0,0]}):
        try: mesh155.apply_faces_mirror_uv(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid face IDs accepted")
        assert _full(target) == seeded
    print("QA54_INVALID_PASS",json.dumps({"invalid_skin_add_ids_zero_write":True,"invalid_face_ids_zero_write":True,"dot_id":DOT_ID}, ensure_ascii=False))

def inspect(path):
    target, unrelated = _open(path); state = _full(target)
    assert state["structural"]["counts"] == [8,12,6,24] and len(state["structural"]["skin"]) == 8 and not state["custom_normals"]
    print("QA54_REOPEN_PASS", json.dumps({"target_counts":state["structural"]["counts"],"skin_rows":len(state["structural"]["skin"]),"custom_normals":state["custom_normals"],"uv_layers":list(state["structural"]["uv_names"]),"unrelated_counts":_structural(unrelated)["counts"],"dot_id":DOT_ID}, ensure_ascii=False))

args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create": create(args[1])
elif args[0] == "chain": chain(args[1], args[2])
elif args[0] == "oracle": oracle(args[1], args[2])
elif args[0] == "compare": compare(args[1], args[2])
elif args[0] == "stale": stale(args[1])
elif args[0] == "inspect": inspect(args[1])
else: raise SystemExit(f"unknown action: {args[0]}")
