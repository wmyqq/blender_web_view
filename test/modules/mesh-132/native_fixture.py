import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-132/native_select_axis.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh132", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=5, y_subdivisions=5, size=4.0)
    ob = bpy.context.object
    ob.name = "Select Axis Fixture"
    ob.data.name = "Select Axis Fixture Mesh"
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def signature(ob):
    mesh = ob.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "coords": [tuple(round(value, 8) for value in vert.co) for vert in mesh.vertices],
        "faces": [list(poly.vertices) for poly in mesh.polygons],
        "selection": [vertex.index for vertex in mesh.vertices if vertex.select],
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Select Axis Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_select_axis
    frozen = signature(ob)
    bad = [
        {"mode": "v", "ids": [], "orientation": "GLOBAL", "sign": "POS", "axis": "X"},
        {"mode": "v", "ids": [0, 0], "orientation": "GLOBAL", "sign": "POS", "axis": "X"},
        {"mode": "e", "ids": [0], "orientation": "GLOBAL", "sign": "POS", "axis": "X"},
        {"mode": "f", "ids": [0], "orientation": "GLOBAL", "sign": "POS", "axis": "X"},
        {"mode": "v", "ids": [999], "orientation": "GLOBAL", "sign": "POS", "axis": "X"},
        {"mode": "v", "ids": [0], "orientation": "BAD", "sign": "POS", "axis": "X"},
        {"mode": "v", "ids": [0], "orientation": "GLOBAL", "sign": "BAD", "axis": "X"},
        {"mode": "v", "ids": [0], "orientation": "GLOBAL", "sign": "POS", "axis": "Q"},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Select Axis request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "orientation": "GLOBAL",
                       "sign": "POS", "axis": "X"},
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
        operation(ob, {"mode": "v", "ids": [0], "orientation": "GLOBAL",
                       "sign": "POS", "axis": "X"},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH132_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, ids, orientation, sign, axis):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_select_axis(
        ob,
        {"mode": "v", "ids": ids, "orientation": orientation,
         "sign": sign, "axis": axis},
        editable=lambda _: True,
        selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["selected"]
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH132_APPLY_PASS", orientation, sign, axis,
          json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH132_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), [int(x) for x in args[3].split(",") if x],
          args[4], args[5], args[6])
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
