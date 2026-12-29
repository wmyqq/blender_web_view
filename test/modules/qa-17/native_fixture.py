"""QA-17: native Sort Elements (VERT+REVERSE) -> Delete Vertices chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH146 = ROOT / "server/modules/mesh-146/native_sort_elements.py"
MESH149 = ROOT / "server/modules/mesh-149/native_delete_vertices.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA17 Sort Delete Target"
UNRELATED = "QA17 Unrelated Object"
SORT_IDS = [0, 1, 2]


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
    main_uv = mesh.uv_layers.new(name="QA17_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA17_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA17 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA17 Material B"))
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
    unrelated_mesh.materials.append(bpy.data.materials.new("QA17 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA17_FIXTURE_CREATED", json.dumps({
        "sort_vertex_ids": SORT_IDS, "delete_vertex_id_after_sort": 0,
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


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
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_sort(target):
    mesh = target.data
    _native_select_vertices(mesh, SORT_IDS)
    result = bpy.ops.mesh.sort_elements(type="REVERSE", elements={"VERT"},
                                        reverse=False, seed=7)
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def _native_delete(target):
    mesh = target.data
    _native_select_vertices(mesh, [0])
    result = bpy.ops.mesh.delete(type="VERT")
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh146 = _load(MESH146, "qa17_mesh146_chain")
    mesh149 = _load(MESH149, "qa17_mesh149_chain")

    sorted_result = mesh146.apply_sort_elements(
        target,
        {"elements": "VERT", "ids": SORT_IDS, "type": "REVERSE",
         "reverse": False, "seed": 7},
        editable=lambda _: True, selectable=True,
    )
    middle = _full(target)
    before_order = before["structural"]["ordered_coords"]
    middle_order = middle["structural"]["ordered_coords"]
    expected_selected_before = [before_order[index] for index in SORT_IDS]
    assert sorted_result["selected_before"] == expected_selected_before
    assert sorted_result["selected_after"] == list(reversed(expected_selected_before))
    assert before["structural"]["counts"] == middle["structural"]["counts"] == [8, 12, 6, 24]
    assert before["structural"]["vertex_set"] == middle["structural"]["vertex_set"]
    assert before["structural"]["edges"] == middle["structural"]["edges"]
    assert before["structural"]["faces"] == middle["structural"]["faces"]
    assert before["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert before["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert before["structural"]["uv"] == middle["structural"]["uv"]
    assert before["structural"]["materials"] == middle["structural"]["materials"]
    assert before["structural"]["face_material"] == middle["structural"]["face_material"]
    assert before["structural"]["seams"] == middle["structural"]["seams"]
    assert before["hidden"] == middle["hidden"] == {"v": (), "e": (), "f": ()}
    assert set(middle["selection"]["v"]) == set(expected_selected_before)
    assert _full(unrelated) == before_unrelated
    assert middle_order != before_order

    deleted_key = middle_order[0]
    delete_result = mesh149.apply_delete_vertices(
        target, {"vertex_ids": [0]}, editable=lambda _: True, selectable=True,
    )
    after = _full(target)
    after_structural = after["structural"]
    assert delete_result["selected_vertex_keys"] == [deleted_key]
    assert delete_result["before_counts"] == [8, 12, 6, 24]
    assert delete_result["after_counts"] == [7, 9, 3, 12]
    assert after_structural["counts"] == [7, 9, 3, 12]
    assert deleted_key not in after_structural["vertex_set"]
    assert after_structural["vertex_set"] == tuple(key for key in middle["structural"]["vertex_set"]
                                                   if key != deleted_key)
    assert after_structural["edges"] == tuple(
        edge for edge in middle["structural"]["edges"]
        if deleted_key not in edge
    )
    assert after_structural["faces"] == tuple(
        face for face in middle["structural"]["faces"]
        if deleted_key not in face
    )
    assert after_structural["uv_names"] == middle["structural"]["uv_names"]
    assert after_structural["uv_active"] == middle["structural"]["uv_active"]
    assert after_structural["uv"] == tuple(
        record for record in middle["structural"]["uv"]
        if deleted_key not in record[0]
    )
    assert after_structural["materials"] == middle["structural"]["materials"]
    assert after_structural["face_material"] == tuple(
        record for record in middle["structural"]["face_material"]
        if deleted_key not in record[0]
    )
    assert after_structural["seams"] == tuple(
        edge for edge in middle["structural"]["seams"]
        if deleted_key not in edge
    )
    assert after["selection"] == {"v": (), "e": (), "f": ()}
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA17_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_sort_counts": middle["structural"]["counts"],
        "after_delete_counts": after_structural["counts"],
        "selected_before": expected_selected_before,
        "selected_after_sort": sorted_result["selected_after"],
        "deleted_coordinate": deleted_key,
        "uv_layers": list(after_structural["uv_names"]),
        "materials": list(after_structural["materials"]),
        "seam_count_after": len(after_structural["seams"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_sort(target)
    middle = _full(target)
    deleted_key = middle["structural"]["ordered_coords"][0]
    _native_delete(target)
    after = _full(target)
    assert after["structural"]["counts"] == [7, 9, 3, 12]
    assert deleted_key not in after["structural"]["vertex_set"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA17_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "deleted_coordinate": deleted_key,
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
    print("QA17_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/UV/material/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh146 = _load(MESH146, "qa17_mesh146_stale")
    mesh149 = _load(MESH149, "qa17_mesh149_stale")
    frozen = _full(target)
    try:
        mesh146.apply_sort_elements(
            target,
            {"elements": "VERT", "ids": [999], "type": "REVERSE",
             "reverse": False, "seed": 7},
            editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        sort_error = str(error)
    else:
        raise AssertionError("invalid sort seed accepted")
    assert _full(target) == frozen
    mesh146.apply_sort_elements(
        target,
        {"elements": "VERT", "ids": SORT_IDS, "type": "REVERSE",
         "reverse": False, "seed": 7},
        editable=lambda _: True, selectable=True,
    )
    after_sort = _full(target)
    try:
        mesh149.apply_delete_vertices(
            target, {"vertex_ids": [999]}, editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        delete_error = str(error)
    else:
        raise AssertionError("stale delete seed accepted")
    assert _full(target) == after_sort
    print("QA17_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "sort_error": sort_error,
        "delete_error": delete_error, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    print("QA17_REOPEN_PASS", json.dumps({
        "target_counts": _structural(target)["counts"],
        "target_vertices": len(target.data.vertices),
        "target_uv_layers": list(_structural(target)["uv_names"]),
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
