"""QA-10 chain fixture for MESH-138 Hide -> MESH-139 Reveal."""
from collections import Counter
import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH138 = ROOT / "server/modules/mesh-138/native_hide.py"
MESH139 = ROOT / "server/modules/mesh-139/native_reveal.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA10 Visibility Cube"
UNRELATED = "QA10 Unrelated Object"
SEED = 0
SEAM_EDGE = 0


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
        "uv_data": tuple(tuple(_uv_key(layer, index)
                               for index in range(len(layer.data)))
                         for layer in mesh.uv_layers),
        "active_uv_index": int(mesh.uv_layers.active_index)
        if mesh.uv_layers else None,
        "materials": tuple(slot.name if slot else None
                           for slot in mesh.materials),
        "face_material": tuple(int(poly.material_index)
                               for poly in mesh.polygons),
        "seam_edges": tuple(sorted(_edge_key(mesh, edge)
                                   for edge in mesh.edges if edge.use_seam)),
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
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv = mesh.uv_layers.new(name="QA10_UV_Seam")
    alt = mesh.uv_layers.new(name="QA10_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1.0) / 2.0
        v = (float(vertex.co.y) + 1.0) / 2.0
        uv.data[loop_index].uv = (u, v)
        alt.data[loop_index].uv = (0.25 + u * 0.5, 0.125 + v * 0.5)
    mesh.materials.append(bpy.data.materials.new("QA10 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA10 Material B"))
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
        raise AssertionError("QA10 seam edge is not shared by two faces")
    for loop_index in adjacent[-1].loop_indices:
        uv.data[loop_index].uv.x += 0.31
        uv.data[loop_index].uv.y += 0.17
        alt.data[loop_index].uv.x += 0.13
        alt.data[loop_index].uv.y += 0.07

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(8.0, 8.0, 0.0), (9.0, 8.0, 0.0),
                            (8.0, 9.0, 0.0)], [], [(0, 1, 2)])
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other_mesh.materials.append(bpy.data.materials.new("QA10 Unrelated Mat"))
    other.location = (5.0, 6.0, 7.0)
    other.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA10_FIXTURE_CREATED", json.dumps({"seed": SEED,
                                               "seam_edge": SEAM_EDGE,
                                               "target": TARGET,
                                               "unrelated": UNRELATED},
                                              ensure_ascii=False))


def chain(path, output, select):
    target, unrelated = _open(path)
    before = _full(target)
    before_unrelated = _full(unrelated)
    mesh138 = _load(MESH138, "qa10_mesh138")
    mesh139 = _load(MESH139, "qa10_mesh139")
    hide_result = mesh138.apply_hide(
        target, {"mode": "v", "ids": [SEED], "unselected": False},
        editable=lambda _: True, selectable=True)
    hidden_state = _hidden(target)
    assert hide_result["counts"] == before["structural"]["counts"]
    assert hidden_state["v"] == [SEED]
    assert hidden_state["e"] and hidden_state["f"]
    assert _structural(target) == before["structural"]
    mid = _full(target)
    reveal_result = mesh139.apply_reveal(
        target, {"select": select}, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert reveal_result["counts"] == before["structural"]["counts"]
    assert not any(after["hidden"].values())
    expected_selection = {"v": [SEED], "e": [], "f": []} if select \
        else {"v": [], "e": [], "f": []}
    assert after["selection"] == expected_selection, after["selection"]
    assert after["structural"] == before["structural"]
    assert _full(unrelated) == before_unrelated

    # A second reveal is a stale/repeat request and must be rejected without write.
    frozen = _full(target)
    try:
        mesh139.apply_reveal(
            target, {"select": select}, editable=lambda _: True, selectable=True)
    except ValueError as error:
        repeat_error = str(error)
    else:
        raise AssertionError("repeat Reveal accepted with no hidden elements")
    assert _full(target) == frozen
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA10_REPEAT_REVEAL_PASS", json.dumps({
        "select": select, "zero_write": True, "error": repeat_error,
    }, ensure_ascii=False))
    print("QA10_CHAIN_PASS", json.dumps({
        "select": select,
        "before_counts": before["structural"]["counts"],
        "after_counts": after["structural"]["counts"],
        "hidden_after_hide": hidden_state,
        "selected_after_reveal": after["selection"],
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    mesh139 = _load(MESH139, "qa10_mesh139_stale")
    frozen = _full(target)
    try:
        mesh139.apply_reveal(
            target, {"select": False}, editable=lambda _: True, selectable=True)
    except ValueError as error:
        message = str(error)
    else:
        raise AssertionError("Reveal accepted a mesh with no hidden elements")
    assert _full(target) == frozen
    print("QA10_STALE_PLAIN_PASS", json.dumps({
        "zero_write": True, "error": message, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    print("QA10_REOPEN_PASS", json.dumps({
        "target_counts": _structural(target)["counts"],
        "target_hidden": _hidden(target),
        "target_selection": _selection(target),
        "unrelated_counts": _structural(unrelated)["counts"],
    }, ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    create(args[1])
elif args[0] == "chain":
    chain(args[1], args[2], args[3] == "true")
elif args[0] == "stale":
    stale(args[1])
elif args[0] == "inspect":
    inspect(args[1])
else:
    raise SystemExit(f"unknown action: {args[0]}")
