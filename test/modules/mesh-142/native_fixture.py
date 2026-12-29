import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-142/native_symmetry_snap.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh142", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    ob = bpy.context.object
    ob.name = "Symmetry Fixture"
    ob.data.name = "Symmetry Fixture Mesh"
    ob.data.vertices[0].co.x = -0.8
    ob.data.update()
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
        "faces": [list(poly.vertices) for poly in mesh.polygons],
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
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Symmetry Fixture"]


def request(seed, direction="NEGATIVE_X"):
    return {
        "ids": [seed], "direction": direction,
        "threshold": 10.0, "factor": 0.5, "use_center": True,
    }


def guards(path):
    ob = open_object(path)
    operation = module().apply_symmetry_snap
    frozen = signature(ob)
    bad = [
        {**request(0), "ids": []},
        {**request(0), "ids": [0, 0]},
        {**request(0), "ids": [99]},
        {**request(0), "direction": "BAD"},
        {**request(0), "threshold": -1},
        {**request(0), "threshold": 11},
        {**request(0), "factor": -0.1},
        {**request(0), "factor": 1.1},
        {**request(0), "use_center": 1},
        {**request(0), "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Symmetry Snap request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, request(0), editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden vertex accepted")
    ob.data.vertices[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, request(0), editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH142_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, seed, direction):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_symmetry_snap(
        ob, request(seed, direction), editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["before_counts"] == result["after_counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["hidden"] == after["hidden"] == {"v": [], "e": [], "f": []}
    assert before["faces"] == after["faces"]
    assert before["coords"] != after["coords"]
    assert abs(after["coords"][0][0] + 0.9) < 1e-5
    assert abs(after["coords"][4][0] - 0.9) < 1e-5
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH142_APPLY_PASS", seed, direction, json.dumps(result, ensure_ascii=False))


def matrix(path):
    count = 0
    for seed, direction in ((0, "NEGATIVE_X"), (4, "POSITIVE_X")):
        ob = open_object(path)
        result = module().apply_symmetry_snap(
            ob, request(seed, direction), editable=lambda _: True, selectable=True,
        )
        state = signature(ob)
        assert result["selected"] == state["selection"]
        assert result["hidden"] == state["hidden"] == {"v": [], "e": [], "f": []}
        assert abs(state["coords"][0][0] + 0.9) < 1e-5
        assert abs(state["coords"][4][0] - 0.9) < 1e-5
        count += 1
    print("MESH142_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH142_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), int(args[3]), args[4])
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
