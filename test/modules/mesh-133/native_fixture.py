import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-133/native_select_mirror.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh133", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    ob = bpy.context.object
    ob.name = "Select Mirror Fixture"
    ob.data.name = "Select Mirror Fixture Mesh"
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
    return bpy.data.objects["Select Mirror Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_select_mirror
    frozen = signature(ob)
    bad = [
        {"mode": "v", "ids": [], "axis": ["X"], "extend": False},
        {"mode": "v", "ids": [0, 0], "axis": ["X"], "extend": False},
        {"mode": "v", "ids": [99], "axis": ["X"], "extend": False},
        {"mode": "v", "ids": [0], "axis": [], "extend": False},
        {"mode": "v", "ids": [0], "axis": ["Q"], "extend": False},
        {"mode": "v", "ids": [0], "axis": ["X", "X"], "extend": False},
        {"mode": "v", "ids": [0], "axis": ["X"], "extend": 1},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Select Mirror request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "axis": ["X"], "extend": False},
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
        operation(ob, {"mode": "v", "ids": [0], "axis": ["X"], "extend": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH133_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, mode, ids, axis, extend):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_select_mirror(
        ob,
        {"mode": mode, "ids": ids, "axis": axis, "extend": extend},
        editable=lambda _: True,
        selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"][mode]
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH133_APPLY_PASS", mode, ",".join(axis), str(extend).lower(),
          json.dumps(result, ensure_ascii=False))


def matrix(path):
    ob = open_object(path)
    operation = module().apply_select_mirror
    axes = [["X"], ["Y"], ["Z"], ["X", "Y"], ["X", "Z"], ["Y", "Z"], ["X", "Y", "Z"]]
    count = 0
    for mode in ("v", "e", "f"):
        for axis in axes:
            for extend in (False, True):
                before = signature(ob)
                result = operation(ob, {"mode": mode, "ids": [0],
                                        "axis": axis, "extend": extend},
                                   editable=lambda _: True, selectable=True)
                after = signature(ob)
                assert result["counts"] == before["counts"] == after["counts"]
                assert result["selected"] == after["selection"][mode]
                assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
                count += 1
    print("MESH133_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH133_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), args[3],
          [int(x) for x in args[4].split(",") if x],
          [x for x in args[5].split(",") if x], args[6] == "true")
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
