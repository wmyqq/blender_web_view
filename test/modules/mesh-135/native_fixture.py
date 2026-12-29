import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-135/native_select_previous.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh135", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # A regular grid gives deterministic adjacent pairs in every domain.
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=5, y_subdivisions=5, size=4.0)
    ob = bpy.context.object
    ob.name = "Select Previous Fixture"
    ob.data.name = "Select Previous Fixture Mesh"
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
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Select Previous Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_select_prev
    frozen = signature(ob)
    bad = [
        {"mode": "v", "ids": [],},
        {"mode": "v", "ids": [0, 0],},
        {"mode": "x", "ids": [0],},
        {"mode": "v", "ids": [999],},
        {"mode": "v", "ids": [0], "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Select Previous request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0, 1]},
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
        operation(ob, {"mode": "v", "ids": [0, 1]},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH135_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, mode, ids):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_select_prev(
        ob, {"mode": mode, "ids": ids}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"][mode]
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH135_APPLY_PASS", mode, json.dumps(result, ensure_ascii=False))


def inspect(path, mode):
    ob = open_object(path)
    print("MESH135_STATE", mode, json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), args[3],
          [int(x) for x in args[4].split(",") if x])
elif args[0] == "inspect":
    inspect(Path(args[1]), args[2])
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
