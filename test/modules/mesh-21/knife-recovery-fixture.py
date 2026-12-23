"""Disposable native .blend fixture and receipt oracle for Knife recovery."""
import json
import math
import sys

import bpy

BLOCKED = "Knife recovery - explicit false mask"
NAMED = "Knife recovery - reordered face with named focus"
UNFOCUSED = "Knife recovery - reordered face with no focus"
FOCUS = "Named Edge Flag"
# Neither the order nor the direction of the supplied edges follows face 1.
COORDS = ((2, 2, 0), (0, 0, 0), (4, 2, 0), (0, 2, 0), (2, 0, 0), (4, 0, 0))
EDGES = ((4, 1), (0, 2), (3, 0), (5, 4), (4, 0), (3, 1), (2, 5))
FACES = ((4, 5, 2, 0), (1, 4, 0, 3))


def add(name, vertices, edges, faces, offset):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, edges, faces)
    # from_pydata canonicalizes endpoint direction. Restore our authored
    # orientation at the same native edge IDs without changing connectivity.
    for edge, ends in zip(mesh.edges, edges):
        assert set(edge.vertices) == set(ends)
        edge.vertices = ends
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location.x = offset
    return obj


def edge_between(mesh, a, b):
    return next(e for e in mesh.edges if set(e.vertices) == {a, b})


def count(mesh):
    return tuple(map(len, (mesh.vertices, mesh.edges, mesh.polygons)))


def setup(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    blocked = add(BLOCKED, ((0, 0, 0), (2, 0, 0), (2, 2, 0), (0, 2, 0)),
                  (), ((0, 1, 2, 3),), 0)
    # In 4.3.2 a real BMesh to Mesh drops this explicit all-false selection
    # visibility layer after cutting; Knife rejects the lost original schema.
    hidden = blocked.data.attributes.new(".hide_poly", "BOOLEAN", "FACE")
    assert hidden.data[0].value is False
    for number, name in enumerate((NAMED, UNFOCUSED), 1):
        obj = add(name, COORDS, EDGES, FACES, 6 * number)
        mesh = obj.data
        assert tuple(tuple(e.vertices) for e in mesh.edges) == EDGES
        assert tuple(tuple(p.vertices) for p in mesh.polygons) == FACES
        mesh.attributes.new("Before Focus", "FLOAT", "POINT")
        focus = mesh.attributes.new(FOCUS, "BOOLEAN", "EDGE")
        focus.data[edge_between(mesh, 0, 2).index].value = True
        mesh.attributes.new("Original Face", "INT", "FACE").data.foreach_set("value", [41, 82])
        mesh.polygons[0].select = True
        assert mesh.attributes.get(".select_poly") is not None
        mesh.attributes.active = focus if name == NAMED else None

    bpy.context.view_layer.objects.active = blocked
    blocked.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def assert_blocked_source():
    mesh = bpy.data.objects[BLOCKED].data
    assert count(mesh) == (4, 4, 1)
    assert tuple(mesh.polygons[0].vertices) == (0, 1, 2, 3)
    hidden = mesh.attributes.get(".hide_poly")
    assert hidden is not None and hidden.domain == "FACE" and hidden.data_type == "BOOLEAN"
    assert len(hidden.data) == 1 and hidden.data[0].value is False and not mesh.polygons[0].hide


def check(receipts):
    assert_blocked_source()
    for name, receipt in receipts.items():
        mesh = bpy.data.objects[name].data
        assert count(mesh) == (8, 10, 3)
        edge = mesh.edges[receipt["edge"]]
        assert set(edge.vertices) == set(receipt["vertices"])
        actual = sorted(tuple(mesh.vertices[v].co) for v in edge.vertices)
        assert math.dist(actual[0], (.5, 0, 0)) < 1e-6 and math.dist(actual[1], (2, 1.2, 0)) < 1e-6
        assert len(set(receipt["faces"])) == 2
        linked_faces = {p.index for p in mesh.polygons if any(
            mesh.loops[i].edge_index == edge.index for i in p.loop_indices)}
        assert linked_faces == set(receipt["faces"]), (linked_faces, receipt)
        provenance = mesh.attributes["Original Face"]
        assert [provenance.data[i].value for i in sorted(linked_faces)] == [82, 82]
        assert provenance.data[0].value == 41 and 0 not in linked_faces
        assert len(mesh.polygons[0].vertices) == 5  # split its shared edge, not the face itself
        assert math.isclose(mesh.polygons[0].area, 4, abs_tol=1e-6)

        active = mesh.attributes.active
        if name == NAMED:
            assert active is not None and (active.name, active.domain, active.data_type) == (FOCUS, "EDGE", "BOOLEAN")
        else:
            assert name == UNFOCUSED and active is None and mesh.attributes.active_index == -1
        edge_flag = mesh.attributes[FOCUS].data
        original_edge = edge_between(mesh, 0, 2).index
        assert all(row.value == (i == original_edge)
                   for i, row in enumerate(edge_flag))

    print("MESH21_RECOVERY_AND_RECEIPTS_PASS", bpy.app.version_string)


action, path = sys.argv[sys.argv.index("--") + 1:]
if action == "setup":
    setup(path)
elif action == "source":
    # Check the actual saved input as native RNA, not only the fixture builder.
    assert_blocked_source()
    for name, focus in ((NAMED, FOCUS), (UNFOCUSED, None)):
        mesh = bpy.data.objects[name].data
        assert tuple(tuple(e.vertices) for e in mesh.edges) == EDGES
        assert tuple(tuple(p.vertices) for p in mesh.polygons) == FACES
        assert mesh.attributes.get(".select_poly") is not None and mesh.polygons[0].select
        attr = mesh.attributes.active
        assert (attr.name if attr is not None else None) == focus
elif action == "check":
    with open(path, encoding="utf-8") as file:
        receipts = json.load(file)
    assert set(receipts) == {NAMED, UNFOCUSED}
    check(receipts)
else:
    raise AssertionError(action)
