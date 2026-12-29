"""QA-09 chain fixture for MESH-141 Edge Ring -> MESH-156 Subdivide Edge Ring."""
from collections import Counter
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH141 = ROOT / "server/modules/mesh-141/native_edge_ring.py"
MESH156 = ROOT / "server/modules/mesh-156/native_subdivide_edgering.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA09 Open Quad Strip"
UNRELATED = "QA09 Unrelated Object"
SEED = 5
SEAM_EDGE = 6


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def _mesh(value):
    return value.data if hasattr(value, "type") and value.type == "MESH" else value


def _key(value):
    return tuple(round(float(item), 8) for item in value)


def _edge_key(mesh, edge):
    return tuple(sorted(_key(mesh.vertices[index].co) for index in edge.vertices))


def _uv_key(layer, loop_index):
    return _key(layer.data[loop_index].uv)


def _corner_counter(mesh):
    layers = list(mesh.uv_layers)
    result = Counter()
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv_values = tuple(_uv_key(layer, loop_index) for layer in layers)
            result[(_key(mesh.vertices[vertex_index].co), uv_values,
                    int(poly.material_index))] += 1
    return result


def _seam_edges(mesh):
    return tuple(sorted(_edge_key(mesh, edge)
                        for edge in mesh.edges if edge.use_seam))


def _seam_vertices(mesh):
    return {vertex for edge in _seam_edges(mesh) for vertex in edge}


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


def _structural(mesh_object):
    mesh = mesh_object.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "vertices": tuple(_key(vertex.co) for vertex in mesh.vertices),
        "faces": tuple(tuple(int(index) for index in poly.vertices)
                       for poly in mesh.polygons),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "active_uv_index": int(mesh.uv_layers.active_index)
        if mesh.uv_layers else None,
        "materials": tuple(slot.name if slot else None
                           for slot in mesh.materials),
        "face_material": tuple(int(poly.material_index)
                               for poly in mesh.polygons),
        "seam_edges": _seam_edges(mesh),
        "hidden": _hidden(mesh),
    }


def _full(mesh_object):
    return {"structural": _structural(mesh_object),
            "selection": _selection(mesh_object)}


def _assert_counter_subset(before, after):
    for key, count in before.items():
        if after[key] < count:
            raise AssertionError(
                f"face-corner identity lost: {key!r} before={count} after={after[key]}"
            )


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_strip(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=5, y_subdivisions=3,
                                    size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv = mesh.uv_layers.new(name="QA09_UV_Seam")
    alt = mesh.uv_layers.new(name="QA09_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        uv.data[loop_index].uv = (u, v)
        alt.data[loop_index].uv = (0.25 + u * 0.5, 0.125 + v * 0.5)

    mesh.materials.append(bpy.data.materials.new("QA09 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA09 Material B"))
    for poly in mesh.polygons:
        poly.material_index = poly.index % 2
        poly.select = False
        poly.hide = False
    for item in list(mesh.vertices) + list(mesh.edges):
        item.select = False
        item.hide = False

    seam = mesh.edges[SEAM_EDGE]
    seam.use_seam = True
    adjacent = [poly for poly in mesh.polygons
                if set(seam.vertices).issubset(set(poly.vertices))]
    if len(adjacent) < 2:
        raise AssertionError("QA09 fixture seam edge is not shared by two faces")
    for loop_index in adjacent[-1].loop_indices:
        uv.data[loop_index].uv.x += 0.37
        uv.data[loop_index].uv.y += 0.19
        alt.data[loop_index].uv.x += 0.17
        alt.data[loop_index].uv.y += 0.11

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(10.0, 10.0, 0.0), (11.0, 10.0, 0.0),
                            (10.0, 11.0, 0.0)], [], [(0, 1, 2)])
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other_mesh.materials.append(bpy.data.materials.new("QA09 Unrelated Mat"))
    other_mesh.polygons[0].material_index = 0
    other.location = (3.0, 4.0, 5.0)
    other.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_strip(path)
    print("QA09_FIXTURE_CREATED", json.dumps({"seed": SEED,
                                               "seam_edge": SEAM_EDGE,
                                               "target": TARGET,
                                               "unrelated": UNRELATED},
                                              ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _structural(target)
    before_corners = _corner_counter(target.data)
    before_unrelated = _full(unrelated)
    before_counts = before["counts"]
    before_seam_vertices = _seam_vertices(target.data)
    mesh141 = _load(MESH141, "qa09_mesh141")
    mesh156 = _load(MESH156, "qa09_mesh156")
    ring_result = mesh141.apply_edge_ring(
        target, {"ids": [SEED]}, editable=lambda _: True, selectable=True)
    mid = _structural(target)
    mid_selection = _selection(target.data)
    assert mid["counts"] == before_counts
    assert ring_result["selected"] == mid_selection
    assert SEED in mid_selection["e"] and len(mid_selection["e"]) > 1
    mode_after_ring = target.mode

    subdivide_result = mesh156.apply_subdivide_edgering(
        target,
        {"edge_ids": ring_result["ids"], "number_cuts": 2,
         "interpolation": "PATH", "smoothness": 1.0,
         "profile_shape_factor": 0.0, "profile_shape": "SMOOTH"},
        editable=lambda _: True, selectable=True,
    )
    after = _structural(target)
    after_selection = _selection(target.data)
    after_corners = _corner_counter(target.data)
    assert subdivide_result["edge_ids"] == [SEED]
    assert all(after["counts"][index] > before_counts[index]
               for index in range(4)), (before_counts, after["counts"])
    assert after["counts"] == [36, 60, 25, 100], after["counts"]
    assert SEED in after_selection["e"]
    assert any(index >= before_counts[1] for index in after_selection["e"])
    assert after["uv_names"] == before["uv_names"]
    assert after["active_uv_index"] == before["active_uv_index"]
    assert after["materials"] == before["materials"]
    _assert_counter_subset(before_corners, after_corners)
    assert len(after["seam_edges"]) >= len(before["seam_edges"]) >= 1
    assert before_seam_vertices.issubset(_seam_vertices(target.data))
    assert _full(unrelated) == before_unrelated

    if mode_after_ring != "EDIT":
        print("QA09_ACTIVE_HISTORY_PREREQUISITE", json.dumps({
            "after_mesh141_mode": mode_after_ring,
            "after_mesh156_mode": target.mode,
            "active_edge_history_transferred": False,
            "note": "leaf contracts pass the explicit seed, not persistent BMesh history",
        }, ensure_ascii=False))
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA09_CHAIN_PASS", json.dumps({
        "before_counts": before_counts,
        "after_counts": after["counts"],
        "ring_selected_edges": len(mid_selection["e"]),
        "subdivide_selected_edges": len(after_selection["e"]),
        "uv_layers": list(after["uv_names"]),
        "material_slots": list(after["materials"]),
        "seam_edges_before": len(before["seam_edges"]),
        "seam_edges_after": len(after["seam_edges"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh156 = _load(MESH156, "qa09_mesh156_stale")
    frozen = _full(target)
    stale_seed = len(target.data.edges)
    data = {"edge_ids": [stale_seed], "number_cuts": 2,
            "interpolation": "PATH", "smoothness": 1.0,
            "profile_shape_factor": 0.0, "profile_shape": "SMOOTH"}
    try:
        mesh156.apply_subdivide_edgering(
            target, data, editable=lambda _: True, selectable=True)
    except ValueError as error:
        message = str(error)
    else:
        raise AssertionError("out-of-range stale edge seed was accepted")
    assert _full(target) == frozen
    print("QA09_STALE_SEED_PASS", json.dumps({
        "stale_seed": stale_seed, "zero_write": True, "error": message,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    print("QA09_REOPEN_PASS", json.dumps({
        "target_counts": _structural(target)["counts"],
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
