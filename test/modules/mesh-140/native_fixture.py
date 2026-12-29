import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-140/native_select_flat.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh140", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    ob = bpy.context.object
    ob.name = "Flat Fixture"
    ob.data.name = "Flat Fixture Mesh"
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
    return bpy.data.objects["Flat Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_select_flat
    frozen = signature(ob)
    bad = [
        {"ids": [], "sharpness": 0.1},
        {"ids": [0, 0], "sharpness": 0.1},
        {"ids": [99], "sharpness": 0.1},
        {"ids": [0], "sharpness": 0},
        {"ids": [0], "sharpness": True},
        {"ids": [0], "sharpness": 0.1, "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Select Flat request accepted")
        assert signature(ob) == frozen
    ob.data.polygons[0].hide = True
    try:
        operation(ob, {"ids": [0], "sharpness": 0.1},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden face accepted")
    ob.data.polygons[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"ids": [0], "sharpness": 0.1},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH140_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, sharpness):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_select_flat(
        ob, {"ids": [0], "sharpness": sharpness},
        editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["hidden"] == after["hidden"] == {"v": [], "e": [], "f": []}
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    assert 0 in after["selection"]["f"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH140_APPLY_PASS", sharpness, json.dumps(result, ensure_ascii=False))


def matrix(path):
    count = 0
    for sharpness in (0.00017453292093705386, 1.5707963267948966):
        ob = open_object(path)
        result = module().apply_select_flat(
            ob, {"ids": [0], "sharpness": sharpness},
            editable=lambda _: True, selectable=True,
        )
        state = signature(ob)
        assert result["selected"] == state["selection"]
        assert result["hidden"] == state["hidden"] == {"v": [], "e": [], "f": []}
        assert 0 in state["selection"]["f"]
        count += 1
    print("MESH140_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH140_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), float(args[3]))
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
