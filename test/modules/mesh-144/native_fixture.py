import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-144/native_fill.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh144", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vertices = [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)]
    edges = [(0, 1), (1, 2), (2, 3), (3, 0)]
    mesh = bpy.data.meshes.new("Fill Fixture Mesh")
    mesh.from_pydata(vertices, edges, [])
    mesh.update()
    mesh.uv_layers.new(name="UVMap")
    material = bpy.data.materials.new("Fill Material")
    mesh.materials.append(material)
    ob = bpy.data.objects.new("Fill Fixture", mesh)
    bpy.context.scene.collection.objects.link(ob)
    for element in list(mesh.vertices) + list(mesh.edges) + list(mesh.polygons):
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
        "materials": [slot.name if slot else None for slot in mesh.materials],
    }


def open_object(path, name="Fill Fixture"):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects[name]


def guards(path):
    ob = open_object(path)
    operation = module().apply_fill
    frozen = signature(ob)
    bad = [
        {"edge_ids": []},
        {"edge_ids": [0, 0, 1]},
        {"edge_ids": [0, 1, 99]},
        {"edge_ids": ["0", 1, 2]},
        {"edge_ids": [0, 1], "extra": True},
        {"edge_ids": [0, 1, 2]},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Fill request accepted")
        assert signature(ob) == frozen

    ob.data.edges[0].hide = True
    try:
        operation(ob, {"edge_ids": [0, 1, 2, 3]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden edge accepted")
    ob.data.edges[0].hide = False
    assert signature(ob) == frozen

    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"edge_ids": [0, 1, 2, 3]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    ob.modifiers.remove(modifier)

    tri_mesh = bpy.data.meshes.new("Existing Face Guard Mesh")
    tri_mesh.from_pydata(
        [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
        [(0, 1), (1, 2), (2, 0)],
        [(0, 1, 2)],
    )
    tri = bpy.data.objects.new("Existing Face Guard", tri_mesh)
    bpy.context.scene.collection.objects.link(tri)
    tri.select_set(True)
    bpy.context.view_layer.objects.active = tri
    tri_frozen = signature(tri)
    try:
        operation(tri, {"edge_ids": [0, 1, 2]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("existing-face mesh accepted")
    assert signature(tri) == tri_frozen
    print("MESH144_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_fill(
        ob, {"edge_ids": [0, 1, 2, 3]}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["before_counts"] == before["counts"] == [4, 4, 0, 0]
    assert result["after_counts"] == after["counts"] == [4, 5, 2, 6]
    assert before["coords"] == after["coords"]
    assert before["edges"] == after["edges"][:4]
    assert before["uv_layers"] == after["uv_layers"]
    assert before["materials"] == after["materials"]
    assert len(after["faces"]) == 2
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH144_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH144_STATE", json.dumps(signature(ob), ensure_ascii=False))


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
