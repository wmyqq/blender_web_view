import importlib.util
import json
import sys
from pathlib import Path

import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MODULE = ROOT / "server/modules/mesh-151/native_limited_dissolve.py"
DATA = {
    "face_ids": [0, 1, 2, 3, 4, 5],
    "angle_degrees": 180.0,
    "use_dissolve_boundaries": False,
    "delimit": ["NORMAL", "MATERIAL", "SEAM", "SHARP", "UV"],
}


def module():
    spec = importlib.util.spec_from_file_location("mesh151", MODULE)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


def make(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2)
    ob = bpy.context.object
    ob.name = "Limited Dissolve Fixture"
    ob.data.name = "Limited Dissolve Fixture Mesh"
    material = bpy.data.materials.new("Limited Dissolve Material")
    ob.data.materials.append(material)
    for poly in ob.data.polygons:
        poly.material_index = 0
        poly.use_smooth = (poly.index % 2 == 0)
    for element in list(ob.data.vertices) + list(ob.data.edges) + list(ob.data.polygons):
        element.select = False
        element.hide = False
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
    return {
        "v": [vertices[x.index] for x in mesh.vertices if x.hide],
        "e": [edges[x.index] for x in mesh.edges if x.hide],
        "f": [_face_key(p, vertices) for p in mesh.polygons if p.hide],
    }


def _face_uv(mesh, vertices):
    state = []
    for polygon in mesh.polygons:
        layers = []
        for layer in mesh.uv_layers:
            layers.append(tuple(sorted(
                (vertices[int(mesh.loops[index].vertex_index)],
                 tuple(round(float(value), 8)
                       for value in layer.data[index].uv))
                for index in polygon.loop_indices
            )))
        state.append((_face_key(polygon, vertices), tuple(layers)))
    return sorted(state)


def _face_material(mesh, vertices):
    return sorted((_face_key(poly, vertices), int(poly.material_index))
                  for poly in mesh.polygons)


def signature(ob):
    mesh = ob.data
    vertices = _vertices(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
        "vertices": vertices,
        "edges": _edge_keys(mesh, vertices),
        "faces": [_face_key(poly, vertices) for poly in mesh.polygons],
        "selection": {
            "v": [v.index for v in mesh.vertices if v.select],
            "e": [e.index for e in mesh.edges if e.select],
            "f": [p.index for p in mesh.polygons if p.select],
        },
        "hidden": _hidden(mesh, vertices),
        "uv_layers": [layer.name for layer in mesh.uv_layers],
        "uv": _face_uv(mesh, vertices),
        "materials": [slot.name if slot else None for slot in mesh.materials],
        "face_material": _face_material(mesh, vertices),
    }


def open_object(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    return bpy.data.objects["Limited Dissolve Fixture"]


def select_faces(ob, ids):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    import bmesh
    bm = bmesh.from_edit_mesh(ob.data)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for element in bm.verts: element.select_set(False)
    for element in bm.edges: element.select_set(False)
    for element in bm.faces: element.select_set(False)
    for index in ids: bm.faces[index].select_set(True)
    bmesh.update_edit_mesh(ob.data, destructive=False)


def guards(path):
    ob = open_object(path)
    operation = module().apply_limited_dissolve
    frozen = signature(ob)
    bad = [
        {"face_ids": [], "angle_degrees": 180.0, "use_dissolve_boundaries": False, "delimit": DATA["delimit"]},
        {**DATA, "face_ids": [0, 0]},
        {**DATA, "face_ids": [99]},
        {**DATA, "face_ids": ["0"]},
        {**DATA, "extra": True},
        {**DATA, "angle_degrees": 181.0},
        {**DATA, "delimit": ["BAD"]},
        {**DATA, "delimit": ["NORMAL", "NORMAL"]},
        {**DATA, "use_dissolve_boundaries": 1},
    ]
    errors = []
    for data in bad:
        try:
            operation(ob, data, editable=lambda _: True, selectable=True)
        except ValueError as error:
            errors.append(str(error))
        else:
            raise AssertionError("invalid Limited Dissolve request accepted")
        assert signature(ob) == frozen
    ob.data.polygons[0].hide = True
    try:
        operation(ob, DATA, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("hidden face accepted")
    ob.data.polygons[0].hide = False
    assert signature(ob) == frozen
    modifier = ob.modifiers.new("Active test", "SUBSURF")
    modifier.show_viewport = True
    try:
        operation(ob, DATA, editable=lambda _: True, selectable=True)
    except ValueError:
        pass
    else:
        raise AssertionError("active modifier accepted")
    assert signature(ob) == frozen
    ob.modifiers.remove(modifier)
    print("MESH151_GUARDS_PASS", json.dumps(errors, ensure_ascii=False))


def apply(path, output):
    ob = open_object(path)
    result = module().apply_limited_dissolve(
        ob, DATA, editable=lambda _: True, selectable=True,
    )
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH151_APPLY_PASS", json.dumps(result, ensure_ascii=False))


def oracle(path, output):
    ob = open_object(path)
    select_faces(ob, DATA["face_ids"])
    result = bpy.ops.mesh.dissolve_limited(
        angle_limit=__import__("math").radians(DATA["angle_degrees"]),
        use_dissolve_boundaries=DATA["use_dissolve_boundaries"],
        delimit=set(DATA["delimit"]),
    )
    assert "FINISHED" in result
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("MESH151_ORACLE_PASS", result)


def inspect(path):
    print("MESH151_STATE", json.dumps(signature(open_object(path)), ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    make(Path(args[1]))
elif args[0] == "guards":
    guards(Path(args[1]))
elif args[0] == "apply":
    apply(Path(args[1]), Path(args[2]))
elif args[0] == "oracle":
    oracle(Path(args[1]), Path(args[2]))
elif args[0] == "inspect":
    inspect(Path(args[1]))
else:
    raise SystemExit(f"unknown fixture command: {args[0]}")
