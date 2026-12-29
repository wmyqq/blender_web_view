import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-136/native_select_ungrouped.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh136", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=5, y_subdivisions=5, size=4.0)
    ob = bpy.context.object
    ob.name = "Select Ungrouped Fixture"
    ob.data.name = "Select Ungrouped Fixture Mesh"
    first = ob.vertex_groups.new(name="Assigned A")
    first.add([0, 1, 2, 3, 4], 1.0, "REPLACE")
    second = ob.vertex_groups.new(name="Assigned B")
    second.add([5, 6, 7, 8, 9], 0.0, "REPLACE")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def signature(ob):
    mesh = ob.data
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "coords": [tuple(round(value, 8) for value in vert.co) for vert in mesh.vertices],
        "faces": [list(poly.vertices) for poly in mesh.polygons],
        "groups": [
            (group.name, sorted(
                (vertex.index, round(group.weight(vertex.index), 8))
                for vertex in mesh.vertices
                if any(item.group == group.index for item in vertex.groups)
            ))
            for group in ob.vertex_groups
        ],
        "selection": [vertex.index for vertex in mesh.vertices if vertex.select],
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Select Ungrouped Fixture"]


def guards(path):
    ob = open_object(path)
    operation = module().apply_select_ungrouped
    frozen = signature(ob)
    bad = [
        {"mode": "e", "ids": [], "extend": False},
        {"mode": "f", "ids": [], "extend": False},
        {"mode": "v", "ids": [0, 0], "extend": False},
        {"mode": "v", "ids": [999], "extend": False},
        {"mode": "v", "ids": [0], "extend": 1},
        {"mode": "v", "ids": [0], "extend": False, "extra": True},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Select Ungrouped request accepted")
        assert signature(ob) == frozen
    ob.data.vertices[0].hide = True
    try:
        operation(ob, {"mode": "v", "ids": [0], "extend": True},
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
        operation(ob, {"mode": "v", "ids": [], "extend": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    # Native poll rejects objects without any vertex group; verify no-write.
    for group in list(ob.vertex_groups):
        ob.vertex_groups.remove(group)
    try:
        operation(ob, {"mode": "v", "ids": [], "extend": False},
                  editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("no-group object accepted")
    print("MESH136_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, ids, extend):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_select_ungrouped(
        ob, {"mode": "v", "ids": ids, "extend": extend},
        editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    assert before["groups"] == after["groups"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH136_APPLY_PASS", str(extend).lower(), json.dumps(result, ensure_ascii=False))


def inspect(path):
    ob = open_object(path)
    print("MESH136_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]),
          [int(x) for x in args[3].split(",") if x], args[4] == "true")
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
