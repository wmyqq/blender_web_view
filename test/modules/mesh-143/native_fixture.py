import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-143/native_flip_quad.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh143", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=3, y_subdivisions=3, size=2.0)
    ob = bpy.context.object
    ob.name = "Flip Fixture"
    ob.data.name = "Flip Fixture Mesh"
    material = bpy.data.materials.new("Flip Material")
    ob.data.materials.append(material)
    for poly in ob.data.polygons:
        poly.material_index = 0
        poly.use_smooth = (poly.index % 2 == 0)
    for elements in (ob.data.vertices, ob.data.edges, ob.data.polygons):
        for element in elements:
            element.select = False
            element.hide = False
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def signature(ob):
    mesh = ob.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "coords": [tuple(round(value, 8) for value in vert.co) for vert in mesh.vertices],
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
        # Native tessellation rotates polygon loops, so compare UVs by their
        # semantic face/vertex corner rather than mutable loop index.
        "uv": {
            layer.name: sorted(
                (int(poly.index), int(mesh.loops[loop_index].vertex_index),
                 tuple(round(value, 8) for value in layer.data[loop_index].uv))
                for poly in mesh.polygons
                for loop_index in poly.loop_indices
            )
            for layer in mesh.uv_layers
        },
        "materials": {
            "slots": [slot.name if slot else None for slot in mesh.materials],
            "indices": [poly.material_index for poly in mesh.polygons],
        },
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Flip Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_flip_quad
    frozen = signature(ob)
    bad = [
        {"ids": []},
        {"ids": [0, 0]},
        {"ids": [99]},
        {"ids": ["0"]},
        {"ids": [0], "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Flip Quad request accepted")
        assert signature(ob) == frozen
    ob.data.polygons[0].hide = True
    try:
        operation(ob, {"ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden face accepted")
    ob.data.polygons[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen

    tri_mesh = bpy.data.meshes.new("Triangle Guard Mesh")
    tri_mesh.from_pydata([(0, 0, 0), (1, 0, 0), (0, 1, 0)], [], [(0, 1, 2)])
    tri = bpy.data.objects.new("Triangle Guard", tri_mesh)
    bpy.context.scene.collection.objects.link(tri)
    bpy.context.view_layer.objects.active = tri
    tri.select_set(True)
    tri_frozen = signature(tri)
    try:
        operation(tri, {"ids": [0]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("non-quad face accepted")
    assert signature(tri) == tri_frozen
    print("MESH143_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, seed):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_flip_quad(
        ob, {"ids": [seed]}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["before_counts"] == result["after_counts"] == before["counts"] == after["counts"]
    assert result["before_faces"] != result["after_faces"] == after["faces"]
    assert before["coords"] == after["coords"]
    assert before["uv"] == after["uv"]
    assert before["materials"] == after["materials"]
    assert before["hidden"] == after["hidden"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH143_APPLY_PASS", seed, json.dumps(result, ensure_ascii=False))


def matrix(path):
    count = 0
    for seed in (0, 1):
        ob = open_object(path)
        before = signature(ob)
        result = module().apply_flip_quad(
            ob, {"ids": [seed]}, editable=lambda _: True, selectable=True,
        )
        after = signature(ob)
        assert result["before_counts"] == result["after_counts"] == before["counts"] == after["counts"]
        assert result["before_faces"] != after["faces"]
        assert before["uv"] == after["uv"] and before["materials"] == after["materials"]
        count += 1
    print("MESH143_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH143_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), int(args[3]))
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
