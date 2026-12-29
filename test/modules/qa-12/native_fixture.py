"""QA-12 chain fixture for MESH-144 Fill -> MESH-145 Delete Faces."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH144 = ROOT / "server/modules/mesh-144/native_fill.py"
MESH145 = ROOT / "server/modules/mesh-145/native_delete_faces.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA12 Boundary Ring"
UNRELATED = "QA12 Unrelated Object"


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
    return {
        "v": [item.index for item in mesh.vertices if item.select],
        "e": [item.index for item in mesh.edges if item.select],
        "f": [item.index for item in mesh.polygons if item.select],
    }


def _hidden(value):
    mesh = _mesh(value)
    return {
        "v": [item.index for item in mesh.vertices if item.hide],
        "e": [item.index for item in mesh.edges if item.hide],
        "f": [item.index for item in mesh.polygons if item.hide],
    }


def _uv_state(mesh):
    state = {}
    for layer in mesh.uv_layers:
        entries = []
        for poly in mesh.polygons:
            for loop_index in poly.loop_indices:
                vertex_index = mesh.loops[loop_index].vertex_index
                entries.append((int(poly.index), int(vertex_index),
                                _key(layer.data[loop_index].uv)))
        state[layer.name] = tuple(sorted(entries, key=lambda item:
                                         (item[0], item[1], item[2])))
    return state


def _uv_corners(state, exclude_face=None):
    return {
        name: tuple(sorted((item[1], item[2]) for item in entries
                          if exclude_face is None or item[0] != exclude_face))
        for name, entries in state.items()
    }


def _face_material(mesh):
    return tuple(sorted((tuple(int(index) for index in poly.vertices),
                        int(poly.material_index))
                       for poly in mesh.polygons))


def _structural(mesh_object):
    mesh = mesh_object.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "coords": tuple(_key(vertex.co) for vertex in mesh.vertices),
        "edges": tuple(tuple(int(index) for index in edge.vertices)
                       for edge in mesh.edges),
        "faces": tuple(tuple(int(index) for index in poly.vertices)
                       for poly in mesh.polygons),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv": _uv_state(mesh),
        "materials": tuple(slot.name if slot else None
                           for slot in mesh.materials),
        "face_material": _face_material(mesh),
        "seam_indices": tuple(index for index, edge in enumerate(mesh.edges)
                              if edge.use_seam),
    }


def _full(mesh_object):
    return {"structural": _structural(mesh_object),
            "selection": _selection(mesh_object),
            "hidden": _hidden(mesh_object)}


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
    mesh.uv_layers.new(name="QA12_UV_Main")
    mesh.uv_layers.new(name="QA12_UV_Alt")
    mesh.uv_layers.active_index = 0
    mesh.materials.append(bpy.data.materials.new("QA12 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA12 Material B"))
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
    other_mesh.materials.append(bpy.data.materials.new("QA12 Unrelated Mat"))
    other.location = (4.0, 5.0, 6.0)
    other.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA12_FIXTURE_CREATED", json.dumps({"edge_ids": [0, 1, 2, 3],
                                               "target": TARGET,
                                               "unrelated": UNRELATED},
                                              ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh144 = _load(MESH144, "qa12_mesh144")
    mesh145 = _load(MESH145, "qa12_mesh145")
    fill_result = mesh144.apply_fill(
        target, {"edge_ids": [0, 1, 2, 3]},
        editable=lambda _: True, selectable=True)
    mid = _full(target)
    assert fill_result["before_counts"] == before["structural"]["counts"] == [4, 4, 0, 0]
    assert fill_result["after_counts"] == mid["structural"]["counts"] == [4, 5, 2, 6]
    assert mid["structural"]["coords"] == before["structural"]["coords"]
    assert mid["structural"]["edges"][:4] == before["structural"]["edges"]
    assert mid["structural"]["uv_names"] == before["structural"]["uv_names"]
    assert mid["structural"]["materials"] == before["structural"]["materials"]
    assert mid["structural"]["seam_indices"] == before["structural"]["seam_indices"]

    delete_result = mesh145.apply_delete_faces(
        target, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert delete_result["before_counts"] == mid["structural"]["counts"]
    assert delete_result["after_counts"] == after["structural"]["counts"] == [4, 5, 1, 3]
    assert after["structural"]["coords"] == mid["structural"]["coords"]
    assert after["structural"]["edges"] == mid["structural"]["edges"]
    assert after["structural"]["faces"] == mid["structural"]["faces"][1:]
    assert after["structural"]["uv_names"] == mid["structural"]["uv_names"]
    assert after["structural"]["materials"] == mid["structural"]["materials"]
    assert after["structural"]["seam_indices"] == mid["structural"]["seam_indices"]
    assert _uv_corners(after["structural"]["uv"]) == _uv_corners(
        mid["structural"]["uv"], exclude_face=0)
    assert after["structural"]["face_material"] == tuple(
        item for item in mid["structural"]["face_material"]
        if item[0] != mid["structural"]["faces"][0]
    )
    assert _full(unrelated) == before_unrelated
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA12_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_fill_counts": mid["structural"]["counts"],
        "after_delete_counts": after["structural"]["counts"],
        "deleted_face": list(mid["structural"]["faces"][0]),
        "remaining_face": list(after["structural"]["faces"][0]),
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh145 = _load(MESH145, "qa12_mesh145_stale")
    frozen = _full(target)
    try:
        mesh145.apply_delete_faces(
            target, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError as error:
        message = str(error)
    else:
        raise AssertionError("stale face seed accepted")
    assert _full(target) == frozen
    print("QA12_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "error": message, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    print("QA12_REOPEN_PASS", json.dumps({
        "target_counts": _structural(target)["counts"],
        "target_faces": [list(face) for face in _structural(target)["faces"]],
        "unrelated_counts": _structural(unrelated)["counts"],
    }, ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    create(args[1])
elif args[0] == "chain":
    chain(args[1], args[2])
elif args[0] == "stale":
    stale(args[1])
elif args[0] == "inspect":
    inspect(args[1])
else:
    raise SystemExit(f"unknown action: {args[0]}")
