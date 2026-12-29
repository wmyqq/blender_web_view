import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-149/native_delete_vertices.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh149", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2)
    ob = bpy.context.object
    ob.name = "Delete Vertices Fixture"
    ob.data.name = "Delete Vertices Fixture Mesh"
    material = bpy.data.materials.new("Delete Vertices Material")
    ob.data.materials.append(material)
    for poly in ob.data.polygons:
        poly.material_index = 0
        poly.use_smooth = (poly.index % 2 == 0)
    for element in list(ob.data.vertices) + list(ob.data.edges) + list(ob.data.polygons):
        element.select = False
        element.hide = False
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def _vertices(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices):
    return [tuple(sorted((vertices[int(edge.vertices[0])],
                          vertices[int(edge.vertices[1])])))
            for edge in mesh.edges]


def _face_key(poly, vertices):
    return tuple(sorted(vertices[int(index)] for index in poly.vertices))


def _face_uv(mesh, vertices):
    state = []
    for polygon in mesh.polygons:
        layers = []
        for layer in mesh.uv_layers:
            layers.append(tuple(sorted(
                (vertices[int(mesh.loops[loop_index].vertex_index)],
                 tuple(round(float(value), 8)
                       for value in layer.data[loop_index].uv))
                for loop_index in polygon.loop_indices
            )))
        state.append((_face_key(polygon, vertices), tuple(layers)))
    return sorted(state)


def _face_material(mesh, vertices):
    return sorted((_face_key(poly, vertices), int(poly.material_index))
                  for poly in mesh.polygons)


def signature(ob):
    mesh = ob.data
    vertices = _vertices(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "vertices": vertices,
        "edges": _edge_keys(mesh, vertices),
        "faces": [_face_key(poly, vertices) for poly in mesh.polygons],
        "selection": {
            "v": [v.index for v in mesh.vertices if v.select],
            "e": [e.index for e in mesh.edges if e.select],
            "f": [p.index for p in mesh.polygons if p.select],
        },
        "hidden": {
            "v": [v.index for v in mesh.vertices if v.hide],
            "e": [e.index for e in mesh.edges if e.hide],
            "f": [p.index for p in mesh.polygons if p.hide],
        },
        "uv_layers": [layer.name for layer in mesh.uv_layers],
        "uv": _face_uv(mesh, vertices),
        "materials": [slot.name if slot else None for slot in mesh.materials],
        "face_material": _face_material(mesh, vertices),
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Delete Vertices Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_delete_vertices
    frozen = signature(ob)
    bad = [
        {"vertex_ids": []},
        {"vertex_ids": [0, 0]},
        {"vertex_ids": [99]},
        {"vertex_ids": ["0"]},
        {"vertex_ids": [0], "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Delete Vertices request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"vertex_ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden vertex accepted")
    ob.data.vertices[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"vertex_ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    ob.modifiers.remove(modifier)
    print("MESH149_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    before = signature(ob)
    vertices = before["vertices"]
    selected = vertices[0]
    removed_edges = [edge for edge in before["edges"] if selected in edge]
    removed_faces = [face for face in before["faces"] if selected in face]
    removed_loops = sum(len(face) for face in removed_faces)
    result = module().apply_delete_vertices(
        ob, {"vertex_ids": [0]}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["before_counts"] == before["counts"] == [8, 12, 6, 24]
    assert result["after_counts"] == after["counts"] == [7, 9, 3, 12]
    assert result["removed_edge_ids"] and len(result["removed_edge_ids"]) == len(removed_edges)
    assert result["removed_face_ids"] and len(result["removed_face_ids"]) == len(removed_faces)
    assert result["removed_loops"] == removed_loops == 12
    assert selected not in after["vertices"]
    assert sorted(after["vertices"]) == sorted(vertices[1:])
    assert sorted(after["edges"]) == sorted(edge for edge in before["edges"] if selected not in edge)
    assert sorted(after["faces"]) == sorted(face for face in before["faces"] if selected not in face)
    assert before["uv_layers"] == after["uv_layers"]
    assert before["materials"] == after["materials"]
    assert after["uv"] == sorted(state for state in before["uv"] if selected not in state[0])
    assert after["face_material"] == sorted(state for state in before["face_material"] if selected not in state[0])
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH149_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH149_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
