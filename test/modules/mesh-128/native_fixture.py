import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-128/native_merge_by_distance.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh128", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [
        (0.0, 0.0, 0.0),
        (0.0001, 0.0, 0.0),
        (1.0, 0.0, 0.0),
        (1.0, 1.0, 0.0),
        (0.0, 1.0, 0.0),
    ]
    mesh = bpy.data.meshes.new("Merge Distance Fixture")
    mesh.from_pydata(verts, [], [(2, 3, 4)])
    mesh.update()
    mesh.uv_layers.new(name="UVMap")
    point = mesh.attributes.new("weight", "FLOAT", "POINT")
    for index, item in enumerate(point.data):
        item.value = index + 0.25
    ob = bpy.data.objects.new("Merge Distance Fixture", mesh)
    bpy.context.collection.objects.link(ob)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def signature(ob):
    mesh = ob.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "coords": [tuple(round(value, 8) for value in vert.co) for vert in mesh.vertices],
        "faces": [list(poly.vertices) for poly in mesh.polygons],
        "uv": [tuple(item.uv) for item in mesh.uv_layers["UVMap"].data],
        "weights": [item.value for item in mesh.attributes["weight"].data],
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Merge Distance Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_merge_by_distance
    frozen = signature(ob)
    bad = [
        {"mode": "e", "ids": [0], "threshold": 0.001,
         "use_unselected": False, "use_sharp_edge_from_normals": False},
        {"mode": "v", "ids": [0, 0], "threshold": 0.001,
         "use_unselected": False, "use_sharp_edge_from_normals": False},
        {"mode": "v", "ids": [99], "threshold": 0.001,
         "use_unselected": False, "use_sharp_edge_from_normals": False},
        {"mode": "v", "ids": [0], "threshold": float("nan"),
         "use_unselected": False, "use_sharp_edge_from_normals": False},
        {"mode": "v", "ids": [0], "threshold": 0.001,
         "use_unselected": 1, "use_sharp_edge_from_normals": False},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Merge by Distance request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "threshold": 0.001,
                       "use_unselected": False,
                       "use_sharp_edge_from_normals": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden vertex accepted")
    assert signature(ob) == frozen
    ob.data.vertices[0].hide = False
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "threshold": 0.001,
                       "use_unselected": False,
                       "use_sharp_edge_from_normals": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH128_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_merge_by_distance(
        ob,
        {"mode": "v", "ids": [0, 1], "threshold": 0.001,
         "use_unselected": False,
         "use_sharp_edge_from_normals": False},
        editable=lambda _: True,
        selectable=True,
    )
    after = signature(ob)
    assert result["before"] == before["counts"]
    assert result["after"] == after["counts"]
    assert after["counts"] == [4, 3, 1, 3]
    assert len(after["uv"]) == 3
    assert len(after["weights"]) == 4
    assert all(value in before["weights"] for value in after["weights"])
    assert set(after["coords"]) == {(0.0, 0.0, 0.0), (1.0, 0.0, 0.0),
                                  (1.0, 1.0, 0.0), (0.0, 1.0, 0.0)}
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH128_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def use_unselected(path):
    ob = open_object(path)
    result = module().apply_merge_by_distance(
        ob,
        {"mode": "v", "ids": [0], "threshold": 0.001,
         "use_unselected": True,
         "use_sharp_edge_from_normals": False},
        editable=lambda _: True,
        selectable=True,
    )
    assert result["after"][0] == 4
    print("MESH128_USE_UNSELECTED_PASS", json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH128_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2 :]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]))
elif args[0] == "use-unselected":
    use_unselected(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
