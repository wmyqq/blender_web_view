"""QA-29 chain fixture for MESH-145 Delete Faces -> MESH-149 Delete Vertices."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH145 = ROOT / "server/modules/mesh-145/native_delete_faces.py"
MESH149 = ROOT / "server/modules/mesh-149/native_delete_vertices.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA29 Delete Cascade Target"
UNRELATED = "QA29 Unrelated Object"


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def _key(value):
    return tuple(round(float(item), 8) for item in value)


def _coords(mesh):
    return [_key(vertex.co) for vertex in mesh.vertices]


def _edge_key(edge, coords):
    return tuple(sorted((coords[int(edge.vertices[0])],
                         coords[int(edge.vertices[1])])))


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
    return tuple(sorted(_edge_key(edge, coords)
                        for edge in mesh.edges if edge.use_seam))


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "coords": tuple(coords),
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
    main_uv = mesh.uv_layers.new(name="QA29_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA29_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        main_uv.data[loop_index].uv = (u, v)
        alt_uv.data[loop_index].uv = (u * 0.25 + 0.125, v * 0.25 + 0.375)
    mesh.materials.append(bpy.data.materials.new("QA29 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA29 Material B"))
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

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                            (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    other_mesh.update()
    other_mesh.materials.append(
        bpy.data.materials.new("QA29 Unrelated Material"))
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other.location = (3.0, 4.0, 5.0)
    other.select_set(False)

    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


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


def _native_chain(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_select_faces(target.data, [0])
    assert "FINISHED" in bpy.ops.mesh.delete(type="ONLY_FACE")
    bpy.ops.object.mode_set(mode="OBJECT")
    _native_select_vertices(target.data, [0])
    assert "FINISHED" in bpy.ops.mesh.delete(type="VERT")
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _full(target)
    assert after["structural"]["counts"] == [7, 9, 3, 12]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA29_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "deleted_face_id": 0, "deleted_vertex_id": 0,
        "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def create(path):
    _make_fixture(path)
    print("QA29_FIXTURE_CREATED", json.dumps({
        "delete_face_ids": [0], "delete_vertex_ids_after_face_delete": [0],
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    m145 = _load(MESH145, "qa29_m145_chain")
    m149 = _load(MESH149, "qa29_m149_chain")

    deleted_face = m145.apply_delete_faces(
        target, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    middle = _full(target)
    assert deleted_face["before_counts"] == [8, 12, 6, 24]
    assert deleted_face["after_counts"] == [8, 12, 5, 20]
    assert middle["structural"]["counts"] == [8, 12, 5, 20]
    assert middle["structural"]["coords"] == before["structural"]["coords"]
    assert middle["structural"]["edges"] == before["structural"]["edges"]
    assert middle["structural"]["vertex_set"] == before["structural"]["vertex_set"]
    assert middle["structural"]["uv_names"] == before["structural"]["uv_names"]
    assert middle["structural"]["uv_active"] == before["structural"]["uv_active"]
    assert middle["structural"]["materials"] == before["structural"]["materials"]
    assert middle["structural"]["seams"] == before["structural"]["seams"]
    assert middle["hidden"] == before["hidden"]
    assert middle["selection"] == {"v": (), "e": (), "f": ()}
    assert _full(unrelated) == before_unrelated

    deleted_vertex = m149.apply_delete_vertices(
        target, {"vertex_ids": [0]}, editable=lambda _: True, selectable=True)
    after = _full(target)
    deleted_key = middle["structural"]["coords"][0]
    assert deleted_vertex["before_counts"] == [8, 12, 5, 20]
    assert deleted_vertex["after_counts"] == [7, 9, 3, 12]
    assert deleted_vertex["selected_vertex_keys"] == [deleted_key]
    assert after["structural"]["counts"] == [7, 9, 3, 12]
    assert deleted_key not in after["structural"]["vertex_set"]
    assert after["structural"]["vertex_set"] == tuple(
        key for key in middle["structural"]["vertex_set"] if key != deleted_key)
    assert after["structural"]["edges"] == tuple(
        edge for edge in middle["structural"]["edges"]
        if deleted_key not in edge)
    assert after["structural"]["faces"] == tuple(
        face for face in middle["structural"]["faces"]
        if deleted_key not in face)
    assert after["structural"]["uv_names"] == middle["structural"]["uv_names"]
    assert after["structural"]["uv_active"] == middle["structural"]["uv_active"]
    assert after["structural"]["uv"] == tuple(
        record for record in middle["structural"]["uv"]
        if deleted_key not in record[0])
    assert after["structural"]["materials"] == middle["structural"]["materials"]
    assert after["structural"]["face_material"] == tuple(
        record for record in middle["structural"]["face_material"]
        if deleted_key not in record[0])
    assert after["structural"]["seams"] == tuple(
        edge for edge in middle["structural"]["seams"]
        if deleted_key not in edge)
    assert after["selection"] == {"v": (), "e": (), "f": ()}
    assert after["hidden"] == middle["hidden"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA29_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_face_delete_counts": middle["structural"]["counts"],
        "after_vertex_delete_counts": after["structural"]["counts"],
        "deleted_face_id": 0, "deleted_vertex_id": 0,
        "deleted_coordinate": deleted_key,
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "seam_count_after": len(after["structural"]["seams"]),
        "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    _native_chain(path, output)


def compare(chain_path, oracle_path):
    chain_target, chain_unrelated = _open(chain_path)
    chain_state = _full(chain_target)
    chain_other = _full(chain_unrelated)
    oracle_target, oracle_unrelated = _open(oracle_path)
    oracle_state = _full(oracle_target)
    oracle_other = _full(oracle_unrelated)
    assert chain_state == oracle_state
    assert chain_other == oracle_other
    print("QA29_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/UV/material/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def invalid(path):
    target, _ = _open(path)
    m145 = _load(MESH145, "qa29_m145_invalid")
    m149 = _load(MESH149, "qa29_m149_invalid")
    frozen = _full(target)
    for payload in ({"face_ids": [999]}, {"face_ids": [0, 0]}):
        try:
            m145.apply_delete_faces(
                target, payload, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid face IDs accepted")
        assert _full(target) == frozen
    for payload in ({"vertex_ids": [999]}, {"vertex_ids": [0, 0]}):
        try:
            m149.apply_delete_vertices(
                target, payload, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid vertex IDs accepted")
        assert _full(target) == frozen
    print("QA29_INVALID_PASS", json.dumps({
        "invalid_face_ids_zero_write": True,
        "invalid_vertex_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural = _structural(target)
    print("QA29_REOPEN_PASS", json.dumps({
        "target_counts": structural["counts"],
        "target_faces": [list(face) for face in structural["faces"]],
        "target_uv_layers": list(structural["uv_names"]),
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
elif args[0] == "invalid":
    invalid(args[1])
elif args[0] == "inspect":
    inspect(args[1])
else:
    raise SystemExit(args[0])
