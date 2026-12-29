import importlib.util
import json
import sys
from pathlib import Path

import bmesh
import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-139/native_reveal.py"


def module():
    spec = importlib.util.spec_from_file_location("mesh139", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    ob = bpy.context.object
    ob.name = "Reveal Fixture"
    ob.data.name = "Reveal Fixture Mesh"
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
    return bpy.data.objects["Reveal Fixture"]


def seed(path, output, mode):
    ob = open_object(path)
    mesh = ob.data
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for elements in (mesh.vertices, mesh.edges, mesh.polygons):
        for element in elements:
            element.hide = False
            element.select = False
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = {
        "v": (True, False, False),
        "e": (False, True, False),
        "f": (False, False, True),
    }[mode]
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    table = {"v": bm.verts, "e": bm.edges, "f": bm.faces}[mode]
    table[0].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)
    result = bpy.ops.mesh.hide(unselected=False)
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")
    assert any(signature(ob)["hidden"].values())
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH139_SEED_PASS", mode, json.dumps(signature(ob), ensure_ascii=False))


def guards(hidden_path, plain_path):
    operation = module().apply_reveal
    ob = open_object(hidden_path)
    frozen = signature(ob)
    bad = [
        {},
        {"select": 1},
        {"select": True, "extra": False},
        {"select": None},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Reveal request accepted")
        assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, {"select": False}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen

    plain = open_object(plain_path)
    plain_frozen = signature(plain)
    try:
        operation(plain, {"select": False}, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("empty hidden set accepted")
    assert signature(plain) == plain_frozen
    print("MESH139_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output, select):
    ob = open_object(path)
    before = signature(ob)
    result = module().apply_reveal(
        ob, {"select": select}, editable=lambda _: True, selectable=True,
    )
    after = signature(ob)
    assert result["counts"] == before["counts"] == after["counts"]
    assert result["selected"] == after["selection"]
    assert result["hidden"] == after["hidden"] == {"v": [], "e": [], "f": []}
    assert before["coords"] == after["coords"] and before["faces"] == after["faces"]
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH139_APPLY_PASS", str(select).lower(), json.dumps(result, ensure_ascii=False))


def matrix(path):
    count = 0
    for select in (False, True):
        ob = open_object(path)
        result = module().apply_reveal(
            ob, {"select": select}, editable=lambda _: True, selectable=True,
        )
        state = signature(ob)
        assert result["hidden"] == state["hidden"] == {"v": [], "e": [], "f": []}
        assert result["selected"] == state["selection"]
        count += 1
    print("MESH139_MATRIX_PASS", count)


def inspect(path):
    ob = open_object(path)
    print("MESH139_STATE", json.dumps(signature(ob), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "seed":
    seed(Path(args[1]), Path(args[2]), args[3])
elif args[0] == "guards":
    guards(Path(args[1]), Path(args[2]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]), args[3] == "true")
elif args[0] == "matrix":
    matrix(Path(args[1]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
