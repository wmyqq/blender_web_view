"""QA-39: native Skin CustomData Add -> UV Rotate chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH158 = ROOT / "server/modules/mesh-158/native_skin_customdata.py"
MESH154 = ROOT / "server/modules/mesh-154/native_uvs_rotate.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA39 Skin Rotate Target"
UNRELATED = "QA39 Unrelated Object"
SKIN_DATA = {"vertex_ids": [0, 1, 2]}
ROTATE_DATA = {"face_ids": [0], "use_ccw": True}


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
    main_uv = mesh.uv_layers.new(name="QA39_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA39_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        x = float(vertex.co.x)
        y = float(vertex.co.y)
        z = float(vertex.co.z)
        main_uv.data[loop_index].uv = (x / 2.0 + 0.5, y / 2.0 + 0.5)
        alt_uv.data[loop_index].uv = (y / 4.0 + 0.25, z / 4.0 + 0.25)
    mesh.materials.append(bpy.data.materials.new("QA39 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA39 Material B"))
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
    unrelated_mesh.from_pydata(
        [(5.0, 5.0, 0.0), (6.0, 5.0, 0.0), (5.0, 6.0, 0.0)],
        [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(
        bpy.data.materials.new("QA39 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA39_FIXTURE_CREATED", json.dumps({
        "before_counts": [8, 12, 6, 24], "skin_add": SKIN_DATA,
        "rotate": ROTATE_DATA, "target": TARGET, "unrelated": UNRELATED,
        "dot_id": DOT_ID,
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
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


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


def _native_skin_add(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_add("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def _native_uv_rotate(target):
    _native_select_faces(target.data, ROTATE_DATA["face_ids"])
    assert "FINISHED" in bpy.ops.mesh.uvs_rotate(
        use_ccw=ROTATE_DATA["use_ccw"])
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh158 = _load(MESH158, "qa39_mesh158_chain")
    mesh154 = _load(MESH154, "qa39_mesh154_chain")
    added = mesh158.apply_skin_customdata(
        target, SKIN_DATA, editable=lambda _: True, selectable=True)
    middle = _full(target)
    assert added["before_skin_layers"] == 0
    assert added["after_skin_layers"] == 1
    assert middle["structural"]["counts"] == [8, 12, 6, 24]
    assert len(middle["structural"]["skin"]) == 8
    assert middle["structural"]["uv"] == before["structural"]["uv"]
    assert middle["structural"]["materials"] == before["structural"]["materials"]
    assert middle["structural"]["seams"] == before["structural"]["seams"]
    assert not middle["custom_normals"]
    assert _full(unrelated) == before_unrelated
    rotated = mesh154.apply_uvs_rotate(
        target, ROTATE_DATA, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert rotated["topology_counts"] == [8, 12, 6, 24]
    assert after["structural"]["counts"] == middle["structural"]["counts"]
    assert after["structural"]["vertex_set"] == middle["structural"]["vertex_set"]
    assert after["structural"]["edges"] == middle["structural"]["edges"]
    assert after["structural"]["faces"] == middle["structural"]["faces"]
    assert after["structural"]["skin"] == middle["structural"]["skin"]
    assert after["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert after["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert after["structural"]["uv"]["QA39_UV_Main"] != middle["structural"]["uv"]["QA39_UV_Main"]
    assert after["structural"]["uv"]["QA39_UV_Alt"] == middle["structural"]["uv"]["QA39_UV_Alt"]
    assert after["structural"]["materials"] == middle["structural"]["materials"]
    assert after["structural"]["seams"] == middle["structural"]["seams"]
    assert after["hidden"] == middle["hidden"]
    assert not after["custom_normals"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA39_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_skin_add_counts": middle["structural"]["counts"],
        "after_uv_rotate_counts": after["structural"]["counts"],
        "skin_rows": len(after["structural"]["skin"]),
        "uv_changed": True, "custom_normals": after["custom_normals"],
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_skin_add(target)
    middle = _full(target)
    assert len(middle["structural"]["skin"]) == 8
    _native_uv_rotate(target)
    after = _full(target)
    assert after["structural"]["counts"] == [8, 12, 6, 24]
    assert len(after["structural"]["skin"]) == 8
    assert after["structural"]["uv"]["QA39_UV_Main"] != middle["structural"]["uv"]["QA39_UV_Main"]
    assert not after["custom_normals"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA39_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "skin_rows": len(after["structural"]["skin"]),
        "uv_changed": True, "custom_normals": after["custom_normals"],
        "unrelated_unchanged": True, "dot_id": DOT_ID,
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
    print("QA39_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "skin_rows": len(chain_state["structural"]["skin"]),
        "uv_changed": True,
        "identity_comparison": "coordinate-key topology/UV/material/skin/seam/selection/hidden/custom-normals",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh158 = _load(MESH158, "qa39_mesh158_stale")
    mesh154 = _load(MESH154, "qa39_mesh154_stale")
    frozen = _full(target)
    for data in ({"vertex_ids": [999]}, {"vertex_ids": [0, 0]}):
        try:
            mesh158.apply_skin_customdata(target, data, editable=lambda _: True,
                                          selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid Skin IDs accepted")
        assert _full(target) == frozen
    mesh158.apply_skin_customdata(target, SKIN_DATA, editable=lambda _: True,
                                  selectable=True)
    middle = _full(target)
    for data in ({"face_ids": [999], "use_ccw": True},
                 {"face_ids": [0, 0], "use_ccw": True}):
        try:
            mesh154.apply_uvs_rotate(target, data, editable=lambda _: True,
                                     selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid UV Rotate IDs accepted")
        assert _full(target) == middle
    print("QA39_INVALID_PASS", json.dumps({
        "invalid_skin_ids_zero_write": True,
        "invalid_uv_rotate_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    state = _full(target)
    assert state["structural"]["counts"] == [8, 12, 6, 24]
    assert len(state["structural"]["skin"]) == 8
    assert not state["custom_normals"]
    print("QA39_REOPEN_PASS", json.dumps({
        "target_counts": state["structural"]["counts"],
        "skin_rows": len(state["structural"]["skin"]),
        "custom_normals": state["custom_normals"],
        "uv_layers": list(state["structural"]["uv_names"]),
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
