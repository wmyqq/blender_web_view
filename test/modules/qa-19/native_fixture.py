"""QA-19: native Decimate -> UVs Reverse chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH152 = ROOT / "server/modules/mesh-152/native_decimate.py"
MESH153 = ROOT / "server/modules/mesh-153/native_uvs_reverse.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA19 Decimate UV Target"
UNRELATED = "QA19 Unrelated Object"
RATIO = 0.5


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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA19_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA19_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA19 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA19 Material B"))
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
    mesh.edges[1].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                                (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(bpy.data.materials.new("QA19 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA19_FIXTURE_CREATED", json.dumps({
        "ratio": RATIO, "initial_faces": 96, "target": TARGET,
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


def _native_decimate(target):
    mesh = target.data
    _native_select_faces(mesh, list(range(len(mesh.polygons))))
    result = bpy.ops.mesh.decimate(ratio=RATIO)
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def _native_uv_reverse(target):
    mesh = target.data
    _native_select_faces(mesh, list(range(len(mesh.polygons))))
    result = bpy.ops.mesh.uvs_reverse()
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh152 = _load(MESH152, "qa19_mesh152_chain")
    mesh153 = _load(MESH153, "qa19_mesh153_chain")
    initial_face_ids = list(range(len(target.data.polygons)))

    decimate_result = mesh152.apply_decimate(
        target, {"face_ids": initial_face_ids, "ratio": RATIO},
        editable=lambda _: True, selectable=True,
    )
    middle = _full(target)
    assert decimate_result["before_counts"] == before["structural"]["counts"] == [86, 180, 96, 360]
    assert decimate_result["after_counts"] == middle["structural"]["counts"] == [44, 107, 65, 214]
    assert all(len(coordinate) == 3 for coordinate in middle["structural"]["vertex_set"])
    assert middle["structural"]["uv_names"] == before["structural"]["uv_names"]
    assert middle["structural"]["uv_active"] == before["structural"]["uv_active"]
    assert middle["structural"]["materials"] == before["structural"]["materials"]
    assert all(len(edge) == 2 for edge in middle["structural"]["seams"])
    assert _full(unrelated) == before_unrelated
    surviving_face_ids = list(range(len(target.data.polygons)))
    reverse_result = mesh153.apply_uvs_reverse(
        target, {"face_ids": surviving_face_ids},
        editable=lambda _: True, selectable=True,
    )
    after = _full(target)
    assert reverse_result["topology_counts"] == middle["structural"]["counts"]
    assert after["structural"]["counts"] == middle["structural"]["counts"]
    assert after["structural"]["ordered_coords"] == middle["structural"]["ordered_coords"]
    assert after["structural"]["edges"] == middle["structural"]["edges"]
    assert after["structural"]["faces"] == middle["structural"]["faces"]
    assert after["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert after["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert after["structural"]["uv"]["QA19_UV_Alt"] == middle["structural"]["uv"]["QA19_UV_Alt"]
    assert after["structural"]["uv"]["QA19_UV_Main"] != middle["structural"]["uv"]["QA19_UV_Main"]
    assert after["structural"]["materials"] == middle["structural"]["materials"]
    assert after["structural"]["face_material"] == middle["structural"]["face_material"]
    assert after["structural"]["seams"] == middle["structural"]["seams"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA19_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_decimate_counts": middle["structural"]["counts"],
        "after_uv_reverse_counts": after["structural"]["counts"],
        "reverse_face_count": len(surviving_face_ids),
        "uv_layers": list(after["structural"]["uv_names"]),
        "active_uv": after["structural"]["uv_active"],
        "materials": list(after["structural"]["materials"]),
        "seam_count_after_decimate": len(middle["structural"]["seams"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_decimate(target)
    middle = _full(target)
    assert middle["structural"]["counts"] == [44, 107, 65, 214]
    _native_uv_reverse(target)
    after = _full(target)
    assert after["structural"]["counts"] == [44, 107, 65, 214]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA19_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "reverse_face_count": len(target.data.polygons),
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
    print("QA19_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/face-corner UV/material/seam/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh152 = _load(MESH152, "qa19_mesh152_stale")
    mesh153 = _load(MESH153, "qa19_mesh153_stale")
    frozen = _full(target)
    try:
        mesh152.apply_decimate(
            target, {"face_ids": [9999], "ratio": RATIO},
            editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        decimate_error = str(error)
    else:
        raise AssertionError("invalid Decimate face seed accepted")
    assert _full(target) == frozen
    mesh152.apply_decimate(
        target, {"face_ids": list(range(len(target.data.polygons))), "ratio": RATIO},
        editable=lambda _: True, selectable=True,
    )
    after_decimate = _full(target)
    try:
        mesh153.apply_uvs_reverse(
            target, {"face_ids": [9999]}, editable=lambda _: True, selectable=True,
        )
    except ValueError as error:
        reverse_error = str(error)
    else:
        raise AssertionError("stale UV Reverse face seed accepted")
    assert _full(target) == after_decimate
    print("QA19_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "decimate_error": decimate_error,
        "reverse_error": reverse_error, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural = _structural(target)
    print("QA19_REOPEN_PASS", json.dumps({
        "target_counts": structural["counts"],
        "uv_layers": list(structural["uv_names"]),
        "active_uv": structural["uv_active"],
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
