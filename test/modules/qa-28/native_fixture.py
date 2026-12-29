"""QA-28 chain fixture for MESH-147 Select Sharp -> MESH-145 Delete Faces."""
import importlib.util
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH147 = ROOT / "server/modules/mesh-147/native_select_sharp.py"
MESH145 = ROOT / "server/modules/mesh-145/native_delete_faces.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA28 Folded Sharp Mesh"
UNRELATED = "QA28 Unrelated Object"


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
    return {"v": [item.index for item in mesh.vertices if item.select],
            "e": [item.index for item in mesh.edges if item.select],
            "f": [item.index for item in mesh.polygons if item.select]}


def _hidden(value):
    mesh = _mesh(value)
    return {"v": [item.index for item in mesh.vertices if item.hide],
            "e": [item.index for item in mesh.edges if item.hide],
            "f": [item.index for item in mesh.polygons if item.hide]}


def _edge_key(coords, edge):
    return tuple(sorted((coords[edge.vertices[0]], coords[edge.vertices[1]])))


def _face_key(coords, polygon):
    return tuple(sorted(coords[index] for index in polygon.vertices))


def _face_edge_keys(coords, polygon):
    indices = list(polygon.vertices)
    return {
        tuple(sorted((coords[indices[offset]],
                      coords[indices[(offset + 1) % len(indices)]])))
        for offset in range(len(indices))
    }


def _uv_state(mesh):
    coords = [_key(vertex.co) for vertex in mesh.vertices]
    state = {}
    for layer in mesh.uv_layers:
        entries = []
        for polygon in mesh.polygons:
            corners = []
            for loop_index in polygon.loop_indices:
                vertex_index = mesh.loops[loop_index].vertex_index
                corners.append((coords[vertex_index],
                                _key(layer.data[loop_index].uv)))
            entries.append((_face_key(coords, polygon), tuple(sorted(corners))))
        state[layer.name] = tuple(sorted(entries))
    return state


def _face_material(mesh):
    coords = [_key(vertex.co) for vertex in mesh.vertices]
    return tuple(sorted((_face_key(coords, polygon), int(polygon.material_index))
                        for polygon in mesh.polygons))


def _structural(mesh_object):
    mesh = mesh_object.data
    coords = [_key(vertex.co) for vertex in mesh.vertices]
    return {
        "counts": [len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops)],
        "coords": tuple(coords),
        "edges": tuple(sorted(_edge_key(coords, edge) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(coords, polygon)
                              for polygon in mesh.polygons)),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv": _uv_state(mesh),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _face_material(mesh),
        "seams": tuple(sorted(_edge_key(coords, edge)
                              for edge in mesh.edges if edge.use_seam)),
        "sharp": tuple(sorted((_edge_key(coords, edge), bool(edge.use_edge_sharp))
                             for edge in mesh.edges)),
    }


def _full(obj):
    return {"structural": _structural(obj),
            "selection": _selection(obj),
            "hidden": _hidden(obj)}


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [
        (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 1),
        (3, 0, 0), (4, 0, 0), (4, 1, 0), (3, 1, 0),
    ]
    faces = [(0, 1, 2), (0, 2, 3), (4, 5, 6, 7)]
    mesh = bpy.data.meshes.new(TARGET + " Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.uv_layers.new(name="QA28_UV_Main")
    mesh.uv_layers.new(name="QA28_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        u = (float(vertex.co.x) + 1) / 5
        v = (float(vertex.co.y) + 1) / 3
        mesh.uv_layers[0].data[loop_index].uv = (u, v)
        mesh.uv_layers[1].data[loop_index].uv = (u * 0.5, v * 0.5)
    mesh.materials.append(bpy.data.materials.new("QA28 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA28 Material B"))
    for polygon in mesh.polygons:
        polygon.material_index = polygon.index % 2
        polygon.select = False
        polygon.hide = False
    for element in list(mesh.vertices) + list(mesh.edges):
        element.select = False
        element.hide = False
    mesh.edges[0].use_seam = True
    target = bpy.data.objects.new(TARGET, mesh)
    bpy.context.collection.objects.link(target)

    other_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    other_mesh.from_pydata([(8, 8, 0), (9, 8, 0), (8, 9, 0)], [],
                           [(0, 1, 2)])
    other = bpy.data.objects.new(UNRELATED, other_mesh)
    bpy.context.collection.objects.link(other)
    other.location = (4, 5, 6)
    other.select_set(False)

    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def _incident_faces(mesh, edge_ids):
    if (not isinstance(edge_ids, list) or not edge_ids
            or len(edge_ids) != len(set(edge_ids))
            or any(type(index) is not int for index in edge_ids)
            or any(index < 0 or index >= len(mesh.edges) for index in edge_ids)):
        raise ValueError("edge seed is stale or invalid")
    coords = [_key(vertex.co) for vertex in mesh.vertices]
    edge_keys = {_edge_key(coords, mesh.edges[index]) for index in edge_ids}
    face_ids = [
        polygon.index for polygon in mesh.polygons
        if _face_edge_keys(coords, polygon) & edge_keys
    ]
    if not face_ids:
        raise ValueError("edge seed has no incident visible face")
    return sorted(face_ids)


def create(path):
    _make_fixture(path)
    print("QA28_FIXTURE_CREATED", json.dumps({
        "sharpness": 0.5, "target": TARGET, "unrelated": UNRELATED,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_other = _full(unrelated)
    m147 = _load(MESH147, "qa28_m147")
    m145 = _load(MESH145, "qa28_m145")

    sharp = m147.apply_select_sharp(
        target, {"sharpness": 0.5}, editable=lambda _: True, selectable=True
    )
    middle = _full(target)
    selected_edges = sharp["selected_edges"]
    assert selected_edges == [0], selected_edges
    assert middle["structural"] == before["structural"]
    assert middle["selection"]["e"] == selected_edges
    assert middle["selection"]["f"] == []

    face_ids = _incident_faces(target.data, selected_edges)
    assert face_ids == [0, 1], face_ids
    deleted = m145.apply_delete_faces(
        target, {"face_ids": face_ids}, editable=lambda _: True, selectable=True
    )
    after = _full(target)
    assert deleted["before_counts"] == [8, 9, 3, 10]
    assert deleted["after_counts"] == [8, 9, 1, 4]
    assert after["structural"]["counts"] == [8, 9, 1, 4]
    assert after["structural"]["coords"] == before["structural"]["coords"]
    assert after["structural"]["edges"] == before["structural"]["edges"]
    assert after["structural"]["faces"] == before["structural"]["faces"][2:]
    assert after["structural"]["uv_names"] == before["structural"]["uv_names"]
    expected_uv = {
        name: tuple(entry for entry in entries
                    if entry[0] == before["structural"]["faces"][2])
        for name, entries in before["structural"]["uv"].items()
    }
    assert after["structural"]["uv"] == expected_uv
    expected_material = tuple(
        entry for entry in before["structural"]["face_material"]
        if entry[0] == before["structural"]["faces"][2]
    )
    assert after["structural"]["face_material"] == expected_material
    assert after["structural"]["materials"] == before["structural"]["materials"]
    assert after["structural"]["seams"] == before["structural"]["seams"]
    assert after["structural"]["sharp"] == before["structural"]["sharp"]
    assert after["hidden"] == before["hidden"]
    assert _full(unrelated) == before_other

    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA28_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "selected_edges": selected_edges,
        "incident_faces": face_ids,
        "after_counts": after["structural"]["counts"],
        "remaining_face": list(after["structural"]["faces"][0]),
        "uv_layers": list(after["structural"]["uv_names"]),
        "materials": list(after["structural"]["materials"]),
        "seam_preserved": True,
        "unrelated_unchanged": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def invalid(path):
    target, _ = _open(path)
    m147 = _load(MESH147, "qa28_m147_invalid")
    m145 = _load(MESH145, "qa28_m145_invalid")
    frozen = _full(target)
    for payload in ({"sharpness": 99.0}, {"sharpness": math.nan}):
        try:
            m147.apply_select_sharp(
                target, payload, editable=lambda _: True, selectable=True
            )
        except ValueError:
            pass
        else:
            raise AssertionError("invalid sharpness accepted")
        assert _full(target) == frozen
    try:
        _incident_faces(target.data, [999])
    except ValueError:
        pass
    else:
        raise AssertionError("stale edge seed accepted")
    assert _full(target) == frozen
    for payload in ({"face_ids": [999]}, {"face_ids": [0, 0]}):
        try:
            m145.apply_delete_faces(
                target, payload, editable=lambda _: True, selectable=True
            )
        except ValueError:
            pass
        else:
            raise AssertionError("invalid face IDs accepted")
        assert _full(target) == frozen
    print("QA28_INVALID_PASS", json.dumps({
        "invalid_sharpness_zero_write": True,
        "stale_edge_seed_zero_write": True,
        "invalid_face_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path):
    target, unrelated = _open(path)
    structural_target = _structural(target)
    print("QA28_REOPEN_PASS", json.dumps({
        "target_counts": structural_target["counts"],
        "target_faces": [list(face) for face in structural_target["faces"]],
        "target_uv_layers": list(structural_target["uv_names"]),
        "unrelated_counts": _structural(unrelated)["counts"],
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    create(args[1])
elif args[0] == "chain":
    chain(args[1], args[2])
elif args[0] == "invalid":
    invalid(args[1])
elif args[0] == "inspect":
    inspect(args[1])
else:
    raise SystemExit(args[0])
