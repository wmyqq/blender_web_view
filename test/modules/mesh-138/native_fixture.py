import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-138/native_hide.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh138", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    ob = bpy.context.object
    ob.name = "Hide Fixture"
    ob.data.name = "Hide Fixture Mesh"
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
    return bpy.data.objects["Hide Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_hide
    frozen = signature(ob)
    bad = [
        {"mode": "v", "ids": [0, 0], "unselected": False},
        {"mode": "x", "ids": [], "unselected": False},
        {"mode": "v", "ids": [99], "unselected": False},
        {"mode": "v", "ids": [], "unselected": 1},
        {"mode": "v", "ids": [], "unselected": False, "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Hide request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "unselected": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden vertex accepted")
    ob.data.vertices[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"mode": "v", "ids": [], "unselected": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH138_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, mode, ids, unselected):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_hide(
        ob, {"mode": mode, "ids": ids, "unselected": unselected},
        editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["hidden"] == after["hidden"]
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH138_APPLY_PASS", mode, str(unselected).lower(), json.dumps(result, ensure_ascii=False))


def matrix(path):
    ob = open_object(path)
    operation = module().apply_hide
    count = 0
    for mode in ("v", "e", "f"):
        for unselected in (False, True):
            # Restore a clean native fixture between branches.
            for element in ob.data.vertices:
                element.hide = False; element.select = False
            for element in ob.data.edges:
                element.hide = False; element.select = False
            for element in ob.data.polygons:
                element.hide = False; element.select = False
            result = operation(ob, {"mode": mode, "ids": [0],
                                    "unselected": unselected},
                               editable=lambda _: True, selectable=True)
            after = signature(ob)
            assert result["counts"] == after["counts"]
            assert result["selected"] == after["selection"]
            assert result["hidden"] == after["hidden"]
            count += 1
    print("MESH138_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH138_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), args[3],
          [int(x) for x in args[4].split(",") if x], args[5] == "true")
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
