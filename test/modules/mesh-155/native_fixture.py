import importlib.util
import json
import sys
from pathlib import Path
import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-155/native_faces_mirror_uv.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"


def module():
    spec = importlib.util.spec_from_file_location("mesh155", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8)
    ob = bpy.context.object
    ob.name = "Faces Mirror UV Fixture"
    ob.data.name = "Faces Mirror UV Fixture Mesh"
    ob.data.uv_layers.active_index = 0
    alt = ob.data.uv_layers.new(name="UVAlt")
    for index, item in enumerate(alt.data):
        item.uv = (index * 0.001, index * 0.002)
    ob.data.uv_layers.active_index = 0
    ob.data.materials.append(bpy.data.materials.new("Faces Mirror UV Material A"))
    ob.data.materials.append(bpy.data.materials.new("Faces Mirror UV Material B"))
    for poly in ob.data.polygons:
        poly.material_index = poly.index % 2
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


def _face_keys(mesh, vertices):
    return [tuple(sorted(vertices[int(index)] for index in poly.vertices))
            for poly in mesh.polygons]


def _hidden(mesh, vertices):
    edges = _edge_keys(mesh, vertices)
    faces = _face_keys(mesh, vertices)
    return {"v": [vertices[x.index] for x in mesh.vertices if x.hide],
            "e": [edges[x.index] for x in mesh.edges if x.hide],
            "f": [faces[x.index] for x in mesh.polygons if x.hide]}


def _uv(mesh):
    return [(layer.name, [tuple(round(float(value), 8) for value in item.uv)
                          for item in layer.data])
            for layer in mesh.uv_layers]


def signature(ob):
    mesh = ob.data
    vertices = _vertices(mesh)
    return {"topology": {"counts": [len(mesh.vertices), len(mesh.edges),
                                     len(mesh.polygons), len(mesh.loops)],
                         "vertices": vertices, "edges": _edge_keys(mesh, vertices),
                         "faces": _face_keys(mesh, vertices)},
            "uv": _uv(mesh), "active_uv_index": mesh.uv_layers.active_index,
            "materials": [slot.name if slot else None for slot in mesh.materials],
            "face_material": [int(poly.material_index) for poly in mesh.polygons],
            "selection": {"v": [x.index for x in mesh.vertices if x.select],
                          "e": [x.index for x in mesh.edges if x.select],
                          "f": [x.index for x in mesh.polygons if x.select]},
            "hidden": _hidden(mesh, vertices)}


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Faces Mirror UV Fixture"]


def data_for(ob):
    return {"face_ids": [poly.index for poly in ob.data.polygons
                         if poly.index % 2 == 0],
            "direction": "POSITIVE", "precision": 3}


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


def guards(path):
    ob = open_object(path)
    operation = module().apply_faces_mirror_uv
    data = data_for(ob)
    frozen = signature(ob)
    bad = [
        {"face_ids": [], "direction": "POSITIVE", "precision": 3},
        {"face_ids": [0, 0], "direction": "POSITIVE", "precision": 3},
        {"face_ids": [9999], "direction": "POSITIVE", "precision": 3},
        {"face_ids": ["0"], "direction": "POSITIVE", "precision": 3},
        {"face_ids": data["face_ids"], "direction": "BAD", "precision": 3},
        {"face_ids": data["face_ids"], "direction": "POSITIVE", "precision": 0},
        {"face_ids": data["face_ids"], "direction": "POSITIVE", "precision": 17},
        {"face_ids": data["face_ids"], "direction": "POSITIVE", "precision": 3.0},
        {"face_ids": data["face_ids"], "direction": "POSITIVE", "precision": 3, "extra": True},
        {},
    ]
    errors = []
    for request in bad:
        try:
            operation(ob, request, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Faces Mirror UV request accepted")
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
    uv = ob.data.uv_layers.active.data[0].uv
    old = float(uv.x)
    uv.x = float("nan")
    try:
        operation(ob, data, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("non-finite UV accepted")
    uv.x = old
    assert signature(ob) == frozen
    print("MESH155_GUARDS_PASS", json.dumps({"errors": errors, "dot_id": DOT_ID}, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    result = module().apply_faces_mirror_uv(ob, data_for(ob),
                                            editable=lambda _: True, selectable=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH155_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def oracle(path, output):
    ob = open_object(path)
    data = data_for(ob)
    select_faces(ob, data["face_ids"])
    result = bpy.ops.mesh.faces_mirror_uv(direction=data["direction"],
                                          precision=data["precision"])
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH155_ORACLE_PASS", json.dumps({"result": sorted(map(str, result))}, ensure_ascii=False))


def inspect(path):
    print("MESH155_STATE", json.dumps(signature(open_object(path)),
                                     ensure_ascii=False, separators=(",", ":")))


action = sys.argv[sys.argv.index("--") + 2]
if action == "create": make(sys.argv[sys.argv.index("--") + 3])
elif action == "guards": guards(sys.argv[sys.argv.index("--") + 3])
elif action == "apply": apply(sys.argv[sys.argv.index("--") + 3], sys.argv[sys.argv.index("--") + 4])
elif action == "oracle": oracle(sys.argv[sys.argv.index("--") + 3], sys.argv[sys.argv.index("--") + 4])
elif action == "inspect": inspect(sys.argv[sys.argv.index("--") + 3])
else: raise SystemExit("unknown action")
