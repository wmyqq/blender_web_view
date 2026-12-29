import importlib.util
import json
import sys
from pathlib import Path
import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-152/native_decimate.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"


def module():
    spec = importlib.util.spec_from_file_location("mesh152", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0)
    ob = bpy.context.object
    ob.name = "Decimate Fixture"
    ob.data.name = "Decimate Fixture Mesh"
    ob.data.materials.append(bpy.data.materials.new("Decimate Material A"))
    ob.data.materials.append(bpy.data.materials.new("Decimate Material B"))
    for poly in ob.data.polygons:
        poly.material_index = poly.index % 2
        poly.use_smooth = (poly.index % 3 == 0)
        poly.select = False
        poly.hide = False
    for item in list(ob.data.vertices) + list(ob.data.edges):
        item.select = False
        item.hide = False
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def _vertices(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices):
    return [tuple(sorted((vertices[int(edge.vertices[0])],
                          vertices[int(edge.vertices[1])])))
            for edge in mesh.edges]


def _face_key(poly, vertices):
    return tuple(sorted(vertices[int(index)] for index in poly.vertices))


def _hidden(mesh, vertices):
    edges = _edge_keys(mesh, vertices)
    return {"v": [vertices[x.index] for x in mesh.vertices if x.hide],
            "e": [edges[x.index] for x in mesh.edges if x.hide],
            "f": [_face_key(poly, vertices) for poly in mesh.polygons if poly.hide]}


def _face_uv(mesh, vertices):
    state = []
    for poly in mesh.polygons:
        layers = []
        for layer in mesh.uv_layers:
            layers.append(tuple(sorted(
                (vertices[int(mesh.loops[index].vertex_index)],
                 tuple(round(float(value), 8) for value in layer.data[index].uv))
                for index in poly.loop_indices)))
        state.append((_face_key(poly, vertices), tuple(layers)))
    return sorted(state)


def _face_material(mesh, vertices):
    return sorted((_face_key(poly, vertices), int(poly.material_index))
                  for poly in mesh.polygons)


def signature(ob):
    mesh = ob.data
    vertices = _vertices(mesh)
    return {"counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
            "vertices": vertices, "edges": _edge_keys(mesh, vertices),
            "faces": [_face_key(poly, vertices) for poly in mesh.polygons],
            "selection": {"v": [v.index for v in mesh.vertices if v.select],
                          "e": [e.index for e in mesh.edges if e.select],
                          "f": [p.index for p in mesh.polygons if p.select]},
            "hidden": _hidden(mesh, vertices),
            "uv_layers": [layer.name for layer in mesh.uv_layers],
            "uv": _face_uv(mesh, vertices),
            "materials": [slot.name if slot else None for slot in mesh.materials],
            "face_material": _face_material(mesh, vertices)}


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Decimate Fixture"]


def select_faces(ob, ids):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    import bmesh
    bm = bmesh.from_edit_mesh(ob.data)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    for index in ids: bm.faces[index].select_set(True)
    bmesh.update_edit_mesh(ob.data, destructive=False)


def data_for(ob, ratio=0.5):
    return {"face_ids": list(range(len(ob.data.polygons))), "ratio": ratio}


def guards(path):
    ob = open_object(path)
    operation = module().apply_decimate
    data = data_for(ob)
    frozen = signature(ob)
    bad = [
        {"face_ids": [], "ratio": 0.5}, {"face_ids": [0, 0], "ratio": 0.5},
        {"face_ids": [9999], "ratio": 0.5}, {"face_ids": ["0"], "ratio": 0.5},
        {"face_ids": data["face_ids"], "ratio": -0.1},
        {"face_ids": data["face_ids"], "ratio": 0},
        {"face_ids": data["face_ids"], "ratio": 1.1},
        {"face_ids": data["face_ids"], "ratio": float("nan")},
        {"face_ids": data["face_ids"], "ratio": float("inf")},
        {"face_ids": data["face_ids"], "ratio": "0.5"},
        {"face_ids": data["face_ids"], "ratio": 0.5, "extra": True},
        {"face_ids": data["face_ids"]},
    ]
    errors = []
    for request in bad:
        try:
            operation(ob, request, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Decimate request accepted")
        assert signature(ob) == frozen
    for kwargs in ({"editable": lambda _: False, "selectable": True},
                   {"editable": lambda _: True, "selectable": False}):
        try:
            operation(ob, data, **kwargs)
        except ValueError:
            pass
        else:
            raise AssertionError("context guard accepted")
        assert signature(ob) == frozen
    ob.data.polygons[0].hide = True
    try:
        operation(ob, data, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden face accepted")
    ob.data.polygons[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, data, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    ob.modifiers.remove(modifier)
    assert signature(ob) == frozen
    key = ob.shape_key_add(name="Basis")
    try:
        operation(ob, data, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("shape key accepted")
    ob.shape_key_remove(key)
    assert signature(ob) == frozen
    old = float(ob.data.vertices[0].co.x)
    ob.data.vertices[0].co.x = float("nan")
    try:
        operation(ob, data, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("non-finite coordinate accepted")
    ob.data.vertices[0].co.x = old
    assert signature(ob) == frozen
    print("MESH152_GUARDS_PASS", json.dumps({"errors": errors, "dot_id": DOT_ID}, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    result = module().apply_decimate(ob, data_for(ob), editable=lambda _: True, selectable=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH152_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def oracle(path, output):
    ob = open_object(path)
    data = data_for(ob)
    select_faces(ob, data["face_ids"])
    result = bpy.ops.mesh.decimate(ratio=float(data["ratio"]))
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH152_ORACLE_PASS", json.dumps({"result": sorted(map(str, result))}, ensure_ascii=False))


def inspect(path):
    print("MESH152_STATE", json.dumps(signature(open_object(path)), ensure_ascii=False, separators=(",", ":")))


action = sys.argv[sys.argv.index("--") + 2]
if action == "create": make(sys.argv[sys.argv.index("--") + 3])
elif action == "guards": guards(sys.argv[sys.argv.index("--") + 3])
elif action == "apply": apply(sys.argv[sys.argv.index("--") + 3], sys.argv[sys.argv.index("--") + 4])
elif action == "oracle": oracle(sys.argv[sys.argv.index("--") + 3], sys.argv[sys.argv.index("--") + 4])
elif action == "inspect": inspect(sys.argv[sys.argv.index("--") + 3])
else: raise SystemExit("unknown action")
