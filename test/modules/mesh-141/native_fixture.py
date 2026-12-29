import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-141/native_edge_ring.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh141", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=4, y_subdivisions=4, size=2.0)
    ob = bpy.context.object
    ob.name = "Edge Ring Fixture"
    ob.data.name = "Edge Ring Fixture Mesh"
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
    return bpy.data.objects["Edge Ring Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_edge_ring
    frozen = signature(ob)
    bad = [
        {"ids": []},
        {"ids": [6, 7]},
        {"ids": [999]},
        {"ids": ["6"]},
        {"ids": [6], "ring": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Edge Ring request accepted")
        assert signature(ob) == frozen
    ob.data.edges[6].hide = True
    try:
        operation(ob, {"ids": [6]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden edge accepted")
    ob.data.edges[6].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"ids": [6]}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    print("MESH141_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, seed):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_edge_ring(
        ob, {"ids": [seed]}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["hidden"] == after["hidden"] == {"v": [], "e": [], "f": []}
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    assert seed in after["selection"]["e"] and len(after["selection"]["e"]) > 1
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH141_APPLY_PASS", seed, json.dumps(result, ensure_ascii=False))


def matrix(path):
    count = 0
    for seed in (6, 7):
        ob = open_object(path)
        result = module().apply_edge_ring(
            ob, {"ids": [seed]}, editable=lambda _: True, selectable=True,
        )
        state = signature(ob)
        assert result["selected"] == state["selection"]
        assert result["hidden"] == state["hidden"] == {"v": [], "e": [], "f": []}
        assert seed in state["selection"]["e"] and len(state["selection"]["e"]) > 1
        count += 1
    print("MESH141_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH141_STATE", json.dumps(signature(ob), ensure_ascii=False))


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
