"""QA-20: native Select All (FACE/SELECT) -> Hide Selected chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH137 = ROOT / "server/modules/mesh-137/native_select_all.py"
MESH138 = ROOT / "server/modules/mesh-138/native_hide.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA20 Select Hide Target"
UNRELATED = "QA20 Unrelated Object"
MODE = "f"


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
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA20_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA20_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA20 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA20 Material B"))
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
    mesh.edges[4].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                                (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(bpy.data.materials.new("QA20 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA20_FIXTURE_CREATED", json.dumps({
        "mode": MODE, "select_all_action": "SELECT", "hide_unselected": False,
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def _native_select_all_faces(target):
    mesh = target.data
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    bmesh.update_edit_mesh(mesh, destructive=False)
    result = bpy.ops.mesh.select_all(action="SELECT")
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def _native_hide_selected(target):
    mesh = target.data
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    result = bpy.ops.mesh.hide(unselected=False)
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh137 = _load(MESH137, "qa20_mesh137_chain")
    mesh138 = _load(MESH138, "qa20_mesh138_chain")

    select_result = mesh137.apply_select_all(
        target, {"mode": MODE, "ids": [], "action": "SELECT"},
        editable=lambda _: True, selectable=True,
    )
    middle = _full(target)
    expected_faces = before["structural"]["faces"]
    assert select_result["selected"] == list(range(6))
    assert middle["structural"] == before["structural"]
    assert middle["hidden"] == before["hidden"]
    assert middle["selection"] == {"v": (), "e": (), "f": expected_faces}
    assert _full(unrelated) == before_unrelated

    hide_result = mesh138.apply_hide(
        target, {"mode": MODE, "ids": select_result["selected"], "unselected": False},
        editable=lambda _: True, selectable=True,
    )
    after = _full(target)
    assert hide_result["counts"] == [8, 12, 6, 24]
    assert after["structural"] == before["structural"]
    assert after["selection"] == {"v": (), "e": (), "f": ()}
    assert len(after["hidden"]["v"]) == 8
    assert len(after["hidden"]["e"]) == 12
    assert len(after["hidden"]["f"]) == 6
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA20_CHAIN_PASS", json.dumps({
        "counts": after["structural"]["counts"],
        "selected_face_ids": select_result["selected"],
        "hidden_vertex_count": len(after["hidden"]["v"]),
        "hidden_edge_count": len(after["hidden"]["e"]),
        "hidden_face_count": len(after["hidden"]["f"]),
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "seam_count": len(after["structural"]["seams"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_select_all_faces(target)
    _native_hide_selected(target)
    after = _full(target)
    assert after["structural"]["counts"] == [8, 12, 6, 24]
    assert len(after["hidden"]["v"]) == 8
    assert len(after["hidden"]["e"]) == 12
    assert len(after["hidden"]["f"]) == 6
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA20_ORACLE_PASS", json.dumps({
        "counts": after["structural"]["counts"],
        "hidden_counts": [len(after["hidden"][key]) for key in ("v", "e", "f")],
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
    print("QA20_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/UV/material/seam/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh137 = _load(MESH137, "qa20_mesh137_stale")
    mesh138 = _load(MESH138, "qa20_mesh138_stale")
    frozen = _full(target)
    errors = []
    for data in (
        {"mode": MODE, "ids": [999], "action": "SELECT"},
        {"mode": MODE, "ids": [0, 0], "action": "SELECT"},
    ):
        try:
            mesh137.apply_select_all(target, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid/duplicate Select All seed accepted")
        assert _full(target) == frozen
    mesh137.apply_select_all(
        target, {"mode": MODE, "ids": [], "action": "SELECT"},
        editable=lambda _: True, selectable=True,
    )
    after_select = _full(target)
    for data in (
        {"mode": MODE, "ids": [999], "unselected": False},
        {"mode": MODE, "ids": [0, 0], "unselected": False},
    ):
        try:
            mesh138.apply_hide(target, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid/duplicate Hide seed accepted")
        assert _full(target) == after_select
    print("QA20_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "errors": errors, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural = _structural(target)
    hidden = _hidden_by_coord(target.data, _coords(target.data))
    print("QA20_REOPEN_PASS", json.dumps({
        "target_counts": structural["counts"],
        "hidden_counts": [len(hidden[key]) for key in ("v", "e", "f")],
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
