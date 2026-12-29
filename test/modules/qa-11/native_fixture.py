"""QA-11 chain fixture for MESH-142 Symmetry Snap -> MESH-143 Flip Quad."""
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH142 = ROOT / "server/modules/mesh-142/native_symmetry_snap.py"
MESH143 = ROOT / "server/modules/mesh-143/native_flip_quad.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA11 Symmetry Flip Cube"
UNRELATED = "QA11 Unrelated Object"
SEED_VERTEX = 0
FACE_ID = 0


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


def _structural(mesh_object):
    mesh = mesh_object.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "coords": tuple(_key(vertex.co) for vertex in mesh.vertices),
        "faces": tuple(tuple(int(index) for index in poly.vertices)
                       for poly in mesh.polygons),
        "uv": _uv_state(mesh),
        "materials": tuple(slot.name if slot else None
                           for slot in mesh.materials),
        "face_material": tuple(int(poly.material_index)
                               for poly in mesh.polygons),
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
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    mesh.vertices[SEED_VERTEX].co.x = -0.8
    mesh.update()
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv = mesh.uv_layers.new(name="QA11_UV_Seam")
    alt = mesh.uv_layers.new(name="QA11_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        uv.data[loop_index].uv = (u, v)
        alt.data[loop_index].uv = (0.25 + u * 0.5, 0.125 + v * 0.5)
    mesh.materials.append(bpy.data.materials.new("QA11 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA11 Material B"))
    for poly in mesh.polygons:
        poly.material_index = poly.index % 2
        poly.select = False
        poly.hide = False
    for item in list(mesh.vertices) + list(mesh.edges):
        item.select = False
        item.hide = False
    mesh.edges[0].use_seam = True

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(8.0, 8.0, 0.0), (9.0, 8.0, 0.0),
                            (8.0, 9.0, 0.0)], [], [(0, 1, 2)])
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other_mesh.materials.append(bpy.data.materials.new("QA11 Unrelated Mat"))
    other.location = (5.0, 6.0, 7.0)
    other.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA11_FIXTURE_CREATED", json.dumps({"vertex_seed": SEED_VERTEX,
                                               "face_id": FACE_ID,
                                               "target": TARGET,
                                               "unrelated": UNRELATED},
                                              ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh142 = _load(MESH142, "qa11_mesh142")
    mesh143 = _load(MESH143, "qa11_mesh143")
    snap_result = mesh142.apply_symmetry_snap(
        target,
        {"ids": [SEED_VERTEX], "direction": "NEGATIVE_X",
         "threshold": 10.0, "factor": 0.5, "use_center": True},
        editable=lambda _: True, selectable=True,
    )
    mid = _full(target)
    assert snap_result["before_counts"] == snap_result["after_counts"] == before["structural"]["counts"]
    assert mid["structural"]["faces"] == before["structural"]["faces"]
    assert abs(mid["structural"]["coords"][0][0] + 0.9) < 1e-5
    assert abs(mid["structural"]["coords"][4][0] - 0.9) < 1e-5
    assert mid["structural"]["uv"] == before["structural"]["uv"]
    assert mid["structural"]["materials"] == before["structural"]["materials"]
    assert mid["structural"]["seam_indices"] == before["structural"]["seam_indices"]

    flip_result = mesh143.apply_flip_quad(
        target, {"ids": [FACE_ID]}, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert flip_result["before_counts"] == flip_result["after_counts"] == before["structural"]["counts"]
    assert after["structural"]["coords"] == mid["structural"]["coords"]
    assert after["structural"]["faces"][FACE_ID] != mid["structural"]["faces"][FACE_ID]
    assert after["structural"]["faces"][1:] == mid["structural"]["faces"][1:]
    assert after["structural"]["uv"] == mid["structural"]["uv"]
    assert after["structural"]["materials"] == mid["structural"]["materials"]
    assert after["structural"]["face_material"] == mid["structural"]["face_material"]
    assert after["structural"]["seam_indices"] == mid["structural"]["seam_indices"]
    assert after["selection"]["f"] == [FACE_ID]
    assert not any(after["hidden"].values())
    assert _full(unrelated) == before_unrelated

    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA11_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_counts": after["structural"]["counts"],
        "snap_x_before": before["structural"]["coords"][0][0],
        "snap_x_after": mid["structural"]["coords"][0][0],
        "flip_face_before": list(mid["structural"]["faces"][FACE_ID]),
        "flip_face_after": list(after["structural"]["faces"][FACE_ID]),
        "selected_face": FACE_ID,
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh142 = _load(MESH142, "qa11_mesh142_stale")
    frozen = _full(target)
    try:
        mesh142.apply_symmetry_snap(
            target,
            {"ids": [999], "direction": "NEGATIVE_X",
             "threshold": 10.0, "factor": 0.5, "use_center": True},
            editable=lambda _: True, selectable=True)
    except ValueError as error:
        message = str(error)
    else:
        raise AssertionError("invalid symmetry seed accepted")
    assert _full(target) == frozen
    print("QA11_STALE_SEED_PASS", json.dumps({
        "zero_write": True, "error": message, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    print("QA11_REOPEN_PASS", json.dumps({
        "target_counts": _structural(target)["counts"],
        "target_faces": [list(face) for face in _structural(target)["faces"]],
        "target_selection": _selection(target),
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
