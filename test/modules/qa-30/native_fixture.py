"""QA-30 chain fixture for MESH-144 Fill -> MESH-150 EDGE_FACE deletion."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH144 = ROOT / "server/modules/mesh-144/native_fill.py"
MESH150 = ROOT / "server/modules/mesh-150/native_delete_edge_face.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA30 Boundary Ring"
UNRELATED = "QA30 Unrelated Object"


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


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "coords": tuple(coords),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(polygon, coords)
                              for polygon in mesh.polygons)),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv": _uv_state(mesh, coords),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _material_state(mesh, coords),
        "seams": tuple(sorted(_edge_key(edge, coords)
                              for edge in mesh.edges if edge.use_seam)),
    }


def _full(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {"structural": _structural(obj),
            "selection": _selection_by_coord(mesh, coords),
            "hidden": _hidden_by_coord(mesh, coords)}


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vertices = [(-1.0, -1.0, 0.0), (1.0, -1.0, 0.0),
                (1.0, 1.0, 0.0), (-1.0, 1.0, 0.0)]
    edges = [(0, 1), (1, 2), (2, 3), (3, 0)]
    mesh = bpy.data.meshes.new(TARGET + " Mesh")
    mesh.from_pydata(vertices, edges, [])
    mesh.update()
    mesh.uv_layers.new(name="QA30_UV_Main")
    mesh.uv_layers.new(name="QA30_UV_Alt")
    mesh.uv_layers.active_index = 0
    mesh.materials.append(bpy.data.materials.new("QA30 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA30 Material B"))
    mesh.edges[0].use_seam = True
    target = bpy.data.objects.new(TARGET, mesh)
    bpy.context.collection.objects.link(target)
    for item in list(mesh.vertices) + list(mesh.edges) + list(mesh.polygons):
        item.select = False
        item.hide = False

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(5.0, 5.0, 0.0), (6.0, 5.0, 0.0),
                            (5.0, 6.0, 0.0)], [], [(0, 1, 2)])
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other_mesh.materials.append(
        bpy.data.materials.new("QA30 Unrelated Material"))
    other.location = (4.0, 5.0, 6.0)
    other.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def _native_select_edges(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.edges[index].select_set(True)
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
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_chain(path, output):
    target, unrelated = _open(path)
    before_unrelated = _full(unrelated)
    _native_select_edges(target.data, [0, 1, 2, 3])
    assert "FINISHED" in bpy.ops.mesh.fill()
    bpy.ops.object.mode_set(mode="OBJECT")
    _native_select_faces(target.data, [0])
    assert "FINISHED" in bpy.ops.mesh.delete(type="EDGE_FACE")
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _full(target)
    assert after["structural"]["counts"] == [4, 2, 0, 0]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA30_ORACLE_PASS", json.dumps({
        "after_counts": after["structural"]["counts"],
        "deleted_face_id": 0, "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def create(path):
    _make_fixture(path)
    print("QA30_FIXTURE_CREATED", json.dumps({
        "fill_edge_ids": [0, 1, 2, 3], "delete_face_id_after_fill": 0,
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    m144 = _load(MESH144, "qa30_m144_chain")
    m150 = _load(MESH150, "qa30_m150_chain")

    filled = m144.apply_fill(
        target, {"edge_ids": [0, 1, 2, 3]},
        editable=lambda _: True, selectable=True)
    middle = _full(target)
    assert filled["before_counts"] == [4, 4, 0, 0]
    assert filled["after_counts"] == [4, 5, 2, 6]
    assert middle["structural"]["counts"] == [4, 5, 2, 6]
    assert middle["structural"]["coords"] == before["structural"]["coords"]
    before_edges = set(before["structural"]["edges"])
    middle_edges = set(middle["structural"]["edges"])
    assert before_edges.issubset(middle_edges)
    assert len(middle_edges - before_edges) == 1
    assert middle["structural"]["uv_names"] == before["structural"]["uv_names"]
    assert middle["structural"]["materials"] == before["structural"]["materials"]
    assert middle["structural"]["seams"] == before["structural"]["seams"]
    assert _full(unrelated) == before_unrelated

    deleted = m150.apply_delete_edge_face(
        target, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert deleted["before_counts"] == [4, 5, 2, 6]
    assert deleted["after_counts"] == [4, 2, 0, 0]
    assert after["structural"]["counts"] == [4, 2, 0, 0]
    assert after["structural"]["coords"] == before["structural"]["coords"]
    assert after["structural"]["uv_names"] == before["structural"]["uv_names"]
    assert after["structural"]["uv"] == ()
    assert after["structural"]["materials"] == before["structural"]["materials"]
    assert after["structural"]["face_material"] == ()
    assert after["structural"]["seams"] == before["structural"]["seams"]
    assert after["selection"] == {"v": (), "e": (), "f": ()}
    assert after["hidden"] == before["hidden"]
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA30_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_fill_counts": middle["structural"]["counts"],
        "after_edge_face_delete_counts": after["structural"]["counts"],
        "deleted_face_id": 0,
        "remaining_edges": len(after["structural"]["edges"]),
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "seam_preserved": True, "unrelated_unchanged": True,
        "dot_id": DOT_ID,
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
    print("QA30_ORACLE_COMPARE_PASS", json.dumps({
        "chain_counts": chain_state["structural"]["counts"],
        "oracle_counts": oracle_state["structural"]["counts"],
        "identity_comparison": "coordinate-key topology/UV/material/selection/hidden",
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def invalid(path):
    target, _ = _open(path)
    m144 = _load(MESH144, "qa30_m144_invalid")
    m150 = _load(MESH150, "qa30_m150_invalid")
    frozen = _full(target)
    for payload in ({"edge_ids": [999]}, {"edge_ids": [0, 0]}):
        try:
            m144.apply_fill(
                target, payload, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid edge IDs accepted")
        assert _full(target) == frozen
    for payload in ({"face_ids": [999]}, {"face_ids": [0, 0]}):
        try:
            m150.apply_delete_edge_face(
                target, payload, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid face IDs accepted")
        assert _full(target) == frozen
    print("QA30_INVALID_PASS", json.dumps({
        "invalid_edge_ids_zero_write": True,
        "invalid_face_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural = _structural(target)
    print("QA30_REOPEN_PASS", json.dumps({
        "target_counts": structural["counts"],
        "target_edges": [list(edge) for edge in structural["edges"]],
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
