import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-145/native_delete_faces.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh145", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2)
    ob = bpy.context.object
    ob.name = "Delete Faces Fixture"
    ob.data.name = "Delete Faces Fixture Mesh"
    material = bpy.data.materials.new("Delete Faces Material")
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


def _face_uv(mesh):
    state = []
    for polygon in mesh.polygons:
        layers = []
        for layer in mesh.uv_layers:
            layers.append(tuple(sorted(
                (int(mesh.loops[loop_index].vertex_index),
                 tuple(round(float(value), 8)
                       for value in layer.data[loop_index].uv))
                for loop_index in polygon.loop_indices
            )))
        state.append((tuple(polygon.vertices), tuple(layers)))
    return sorted(state)


def _face_material(mesh):
    return sorted((tuple(poly.vertices), int(poly.material_index))
                  for poly in mesh.polygons)


def signature(ob):
    mesh = ob.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "coords": [tuple(round(value, 8) for value in vert.co) for vert in mesh.vertices],
        "edges": [tuple(edge.vertices) for edge in mesh.edges],
        "faces": [tuple(poly.vertices) for poly in mesh.polygons],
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
        "uv": _face_uv(mesh),
        "materials": [slot.name if slot else None for slot in mesh.materials],
        "face_material": _face_material(mesh),
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Delete Faces Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_delete_faces
    frozen = signature(ob)
    bad = [
        {"face_ids": []},
        {"face_ids": [0, 0]},
        {"face_ids": [99]},
        {"face_ids": ["0"]},
        {"face_ids": [0], "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Delete Faces request accepted")
        assert signature(ob) == frozen

    ob.data.polygons[0].hide = True
    try:
        operation(ob, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden face accepted")
    ob.data.polygons[0].hide = False
    assert signature(ob) == frozen

    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"face_ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    ob.modifiers.remove(modifier)
    print("MESH145_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_delete_faces(
        ob, {"face_ids": [0]}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["before_counts"] == before["counts"] == [8, 12, 6, 24]
    assert result["after_counts"] == after["counts"] == [8, 12, 5, 20]
    assert before["coords"] == after["coords"]
    assert before["edges"] == after["edges"]
    assert before["uv_layers"] == after["uv_layers"]
    assert before["materials"] == after["materials"]
    assert sorted(after["faces"]) == sorted(before["faces"][1:])
    assert after["uv"] == before["uv"][1:]
    assert after["face_material"] == before["face_material"][1:]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH145_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH145_STATE", json.dumps(signature(ob), ensure_ascii=False))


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
