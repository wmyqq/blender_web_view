"""QA-18: native Delete EDGE_FACE -> Flip Quad Tessellation chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH150 = ROOT / "server/modules/mesh-150/native_delete_edge_face.py"
MESH143 = ROOT / "server/modules/mesh-143/native_flip_quad.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA18 Delete Flip Target"
UNRELATED = "QA18 Unrelated Object"
DELETE_FACE_IDS = [0]
FLIP_FACE_IDS = [0]
SEAM_EDGE_INDEX = 4  # outside cube face 0 boundary; survives EDGE_FACE deletion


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
    records = []
    for polygon in mesh.polygons:
        layers = []
        for layer in mesh.uv_layers:
            corners = tuple(sorted(
                (coords[int(mesh.loops[loop_index].vertex_index)],
                 _key(layer.data[loop_index].uv))
                for loop_index in polygon.loop_indices
            ))
            layers.append(corners)
        records.append((_face_key(polygon, coords), tuple(layers)))
    return tuple(sorted(records))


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
        "ordered_coords": tuple(coords),
        "vertex_set": tuple(sorted(coords)),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(polygon, coords) for polygon in mesh.polygons)),
        "ordered_faces": tuple(tuple(int(index) for index in polygon.vertices)
                                for polygon in mesh.polygons),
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
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA18_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA18_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA18 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA18 Material B"))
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
    mesh.edges[SEAM_EDGE_INDEX].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                                (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(bpy.data.materials.new("QA18 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA18_FIXTURE_CREATED", json.dumps({
        "delete_face_ids": DELETE_FACE_IDS, "flip_face_ids": FLIP_FACE_IDS,
        "seam_edge_index": SEAM_EDGE_INDEX, "target": TARGET,
        "unrelated": UNRELATED, "dot_id": DOT_ID,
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
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_delete_edge_face(target):
    _native_select_faces(target.data, DELETE_FACE_IDS)
    result = bpy.ops.mesh.delete(type="EDGE_FACE")
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def _native_flip_quad(target):
    _native_select_faces(target.data, FLIP_FACE_IDS)
    result = bpy.ops.mesh.flip_quad_tessellation("EXEC_DEFAULT")
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh150 = _load(MESH150, "qa18_mesh150_chain")
    mesh143 = _load(MESH143, "qa18_mesh143_chain")

    delete_result = mesh150.apply_delete_edge_face(
        target, {"face_ids": DELETE_FACE_IDS}, editable=lambda _: True, selectable=True,
    )
    middle = _full(target)
    assert delete_result["before_counts"] == before["structural"]["counts"] == [8, 12, 6, 24]
    assert delete_result["after_counts"] == middle["structural"]["counts"] == [8, 8, 1, 4]
    assert len(delete_result["removed_edge_ids"]) == 4
    assert len(delete_result["removed_face_ids"]) == 5
    assert before["structural"]["vertex_set"] == middle["structural"]["vertex_set"]
    assert before["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert before["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert before["structural"]["materials"] == middle["structural"]["materials"]
    assert before["structural"]["seams"] == middle["structural"]["seams"]
    assert len(middle["structural"]["seams"]) == 1
    assert middle["selection"] == {"v": (), "e": (), "f": ()}
    assert _full(unrelated) == before_unrelated

    before_face_order = middle["structural"]["ordered_faces"]
    flip_result = mesh143.apply_flip_quad(
        target, {"ids": FLIP_FACE_IDS}, editable=lambda _: True, selectable=True,
    )
    after = _full(target)
    assert flip_result["before_counts"] == flip_result["after_counts"] == [8, 8, 1, 4]
    assert before_face_order != after["structural"]["ordered_faces"]
    assert after["structural"]["counts"] == middle["structural"]["counts"]
    assert after["structural"]["vertex_set"] == middle["structural"]["vertex_set"]
    assert after["structural"]["edges"] == middle["structural"]["edges"]
    assert after["structural"]["faces"] == middle["structural"]["faces"]
    assert after["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert after["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert after["structural"]["uv"] == middle["structural"]["uv"]
    assert after["structural"]["materials"] == middle["structural"]["materials"]
    assert after["structural"]["face_material"] == middle["structural"]["face_material"]
    assert after["structural"]["seams"] == middle["structural"]["seams"]
    assert after["selection"]["f"] == after["structural"]["faces"]
    assert len(after["selection"]["v"]) == 4 and len(after["selection"]["e"]) == 4
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA18_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_edge_face_counts": middle["structural"]["counts"],
        "after_flip_counts": after["structural"]["counts"],
        "removed_edges": len(delete_result["removed_edge_ids"]),
        "removed_faces": len(delete_result["removed_face_ids"]),
        "flip_before_face": list(before_face_order[0]),
        "flip_after_face": list(after["structural"]["ordered_faces"][0]),
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "seam_count": len(after["structural"]["seams"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_delete_edge_face(target)
    middle = _full(target)
    assert middle["structural"]["counts"] == [8, 8, 1, 4]
    _native_flip_quad(target)
    after = _full(target)
    assert after["structural"]["counts"] == [8, 8, 1, 4]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA18_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "face_order": [list(face) for face in after["structural"]["ordered_faces"]],
        "seam_count": len(after["structural"]["seams"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def compare(chain_path, oracle_path):
    chain_target, chain_unrelated = _open(chain_path)
    chain_state = _full(chain_target)
    chain_other = _full(chain_unrelated)
    oracle_target, oracle_unrelated = _open(oracle_path)
    oracle_state = _full(oracle_target)
    oracle_other = _full(oracle_unrelated)
    assert chain_state == oracle_state
    assert chain_other == oracle_other
    print("QA18_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/face-corner UV/material/seam/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh150 = _load(MESH150, "qa18_mesh150_stale")
    mesh143 = _load(MESH143, "qa18_mesh143_stale")
    frozen = _full(target)
    try:
        mesh150.apply_delete_edge_face(
            target, {"face_ids": [999]}, editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        delete_error = str(error)
    else:
        raise AssertionError("invalid EDGE_FACE face seed accepted")
    assert _full(target) == frozen
    mesh150.apply_delete_edge_face(
        target, {"face_ids": DELETE_FACE_IDS}, editable=lambda _: True, selectable=True,
    )
    after_delete = _full(target)
    try:
        mesh143.apply_flip_quad(
            target, {"ids": [999]}, editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        flip_error = str(error)
    else:
        raise AssertionError("stale Flip Quad seed accepted")
    assert _full(target) == after_delete
    print("QA18_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "delete_error": delete_error,
        "flip_error": flip_error, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural = _structural(target)
    print("QA18_REOPEN_PASS", json.dumps({
        "target_counts": structural["counts"],
        "face_order": [list(face) for face in structural["ordered_faces"]],
        "uv_layers": list(structural["uv_names"]),
        "seam_count": len(structural["seams"]),
        "unrelated_counts": _structural(unrelated)["counts"],
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    create(args[1])
elif args[0] == "chain":
    chain(args[1], args[2])
elif args[0] == "oracle":
    oracle(args[1], args[2])
elif args[0] == "compare":
    compare(args[1], args[2])
elif args[0] == "stale":
    stale(args[1])
elif args[0] == "inspect":
    inspect(args[1])
else:
    raise SystemExit(f"unknown action: {args[0]}")
