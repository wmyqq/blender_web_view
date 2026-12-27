"""Backend edge-case and atomicity regression in Blender 4.3.2.

blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-15/test_project_from_view.py
"""
import copy
from pathlib import Path
import sys
import tempfile

import bmesh
import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server" / "modules" / name) for name in ("uv-01", "uv-02", "uv-15")]
from uv_read import uv_metadata
import uv_unwrap as uv_tools
from project_from_view import project_from_view, project_from_view_block

LIMIT = 30_000
TOOLS = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)
VERTICES = ((.2, .4, 0), (.3, .1, .2), (-.5, .66, -2),
            (3, 4, 2), (4, 3, 2), (6, 5, 3))


def flatten(matrix):
    return [float(x) for row in matrix for x in row]


def fixture(name, *, vertices=VERTICES):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], [(0, 1, 2), (3, 4, 5)])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    activate(obj)
    mesh.uv_layers.new(name="Projection UV")
    mesh.uv_layers.new(name="Untouched UV")
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_render = True
    for j, layer in enumerate(mesh.uv_layers):
        for k, uv in enumerate(layer.uv):
            uv.vector = (1.5 + (k + 7 * j) * .27, -.75 - k * .18)
        layer.pin[2].value = True
        layer.vertex_selection[1].value = True
        layer.edge_selection[4].value = True
    mesh.polygons[1].hide = True
    weights = mesh.attributes.new("Preserve Face", "INT", "FACE")
    for i, item in enumerate(weights.data):
        item.value = 91 + i
    mesh.update()
    return obj


def activate(obj):
    for old in bpy.context.selected_objects:
        old.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()


def uv(obj, index=0):
    return tuple(tuple(item.vector) for item in obj.data.uv_layers[index].uv)


def invariants(obj):
    mesh = obj.data
    flags = tuple(
        tuple(tuple(bool(x.value) for x in getattr(layer, key))
              for key in ("pin", "vertex_selection", "edge_selection"))
        for layer in mesh.uv_layers)
    return (uv_tools._signature(mesh), uv_tools._attribute_schema(mesh), uv(obj, 1), flags,
            tuple(x.value for x in mesh.attributes["Preserve Face"].data),
            tuple(layer.name for layer in mesh.uv_layers),
            mesh.uv_layers.active.name, tuple(x.active_render for x in mesh.uv_layers),
            obj.active_shape_key_index,
            tuple(tuple(tuple(x.co) for x in block.data) for block in mesh.shape_keys.key_blocks)
            if mesh.shape_keys else (),
            flatten(obj.matrix_world))


def scene_state():
    return tuple(tuple(sorted(element.name for element in getattr(bpy.data, key)))
                 for key in ("scenes", "objects", "meshes", "materials", "images", "shape_keys"))


def opts(**changes):
    return dict(mode="f", ids=[0], uvMap="Projection UV", orthographic=False, cameraBounds=False,
                correctAspect=False, clipToBounds=False, scaleToBounds=False,
                view=dict(kind="PERSP", width=800, height=800, viewMatrix=flatten(Matrix.Identity(4)),
                          projectionMatrix=flatten(((2, 0, 0, 0), (0, 2, 0, 0), (0, 0, -1.02, -.2),
                                                    (0, 0, -1, 0))))) | changes


def apply(obj, data, *, preview=False, limit=LIMIT):
    return project_from_view(obj, data, limit, preview=preview, **TOOLS)


def assert_pairs(actual, expected, tolerance=2e-6):
    assert len(actual) == len(expected), (actual, expected)
    assert all(abs(a - b) <= tolerance for aa, bb in zip(actual, expected) for a, b in zip(aa, bb)), (
        actual, expected)


def run_projection(obj, params, *, preview=True):
    result = apply(obj, params, preview=preview)
    assert result["uvMap"] == "Projection UV" and result["viewKind"] == params["view"]["kind"], result
    assert result["orthographic"] == params["orthographic"], result
    assert result["preview"] == preview and result["selectedFaces"] == 1 and result["changedLoops"] == 3, result
    assert [row["id"] for row in result["coordinates"]] == list(obj.data.polygons[0].loop_indices)
    return tuple(tuple(row["uv"]) for row in result["coordinates"])


def signed_w(obj):
    baseline = uv(obj), invariants(obj), scene_state()
    # The first vertex is on the camera plane: zero W doesn't divide or
    # reject. The second is behind the camera and divides by a negative W.
    # Neither UV clamp nor depth/near-plane clipping is implicit.
    expected = ((.7, .9), (-1, 0), (.25, .83))
    actual = run_projection(obj, opts())
    assert_pairs(actual, expected)
    assert run_projection(obj, opts(cameraBounds=True)) == actual
    assert_pairs(run_projection(obj, opts(clipToBounds=True)), ((.7, .9), (0, 0), (.25, .83)))
    bounds = ((1, 1), (0, 0), (1.25 / 1.7, .83 / .9))
    assert_pairs(run_projection(obj, opts(scaleToBounds=True)), bounds)
    assert_pairs(run_projection(obj, opts(scaleToBounds=True, clipToBounds=True)), bounds)
    assert uv(obj) == baseline[0] and invariants(obj) == baseline[1] and scene_state() == baseline[2]


def constant_axis():
    verts = [(float(x), y, z) for x, y, z in VERTICES]
    for i in range(3):
        verts[i] = (.25, verts[i][1], verts[i][2])
    obj = fixture("Constant axis", vertices=verts)
    # A non-degenerate 3D face can still project to a line.
    view = opts()["view"]
    view.update(kind="ORTHO", projectionMatrix=flatten(((2, 0, 0, 0), (0, 2, 0, 0),
                                                        (0, 0, -.02, 0), (0, 0, 0, 1))))
    assert_pairs(run_projection(obj, opts(scaleToBounds=True, view=view)),
                 ((0, .3 / .56), (0, 0), (0, 1)))
    assert uv(obj)[0][0] == 1.5


def rejected(obj):
    baseline = uv(obj), invariants(obj), scene_state()
    invalid = [opts(mode="e"), opts(ids=[]), opts(ids=[0, 0]), opts(ids=[1]), opts(ids=[2]),
               opts(ids=[False]), opts(uvMap="Untouched UV"), opts(correctAspect=1), opts(view={}),
               {k: v for k, v in opts().items() if k != "view"}]
    for path, value in (
        (("width",), 0), (("height",), True), (("kind",), "CAMERA"), (("kind",), "ORTHO"),
        (("viewMatrix", 0), 1.01), (("viewMatrix", 0), -1), (("viewMatrix", 15), 1.001),
        (("viewMatrix", 12), .002), (("viewMatrix", 5), float("nan")),
        (("projectionMatrix", 0), 2.3), (("projectionMatrix", 0), float("inf")),
        (("projectionMatrix", 0), 10**1000), (("projectionMatrix", 14), 0),
    ):
        data = copy.deepcopy(opts())
        target = data["view"] if len(path) == 1 else data["view"][path[0]]
        target[path[-1]] = value
        invalid.append(data)
    assert project_from_view_block(obj, LIMIT, **TOOLS) is None
    assert project_from_view_block(obj, 1, **TOOLS) is not None
    for data in invalid:
        try:
            apply(obj, data)
        except ValueError:
            pass
        else:
            raise AssertionError(data)
        assert (uv(obj), invariants(obj), scene_state()) == baseline
    clone = obj.copy()
    bpy.context.scene.collection.objects.link(clone)
    assert project_from_view_block(obj, LIMIT, **TOOLS) is not None
    bpy.data.objects.remove(clone, do_unlink=True)
    assert (uv(obj), invariants(obj), scene_state()) == baseline


def active_shape_native(obj):
    # Edit-mode BMesh sees the active editable shape key, not mixed/evaluated
    # shape keys, source Basis, or a modifier's generated vertices.
    activate(obj)
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name="Active Shape")
    key.data[1].co = (-.14, .77, -.68)
    key.value = .24
    obj.active_shape_key_index = 1
    obj.modifiers.new("Preserve original cage", "SOLIDIFY").thickness = .1
    obj.location = (.4, .2, 1.2)
    obj.rotation_euler = (.13, -.2, .41)
    obj.scale = (1.3, .71, -1.18)
    bpy.context.view_layer.update()
    area = next(a for a in bpy.context.window.screen.areas if a.type == "VIEW_3D")
    region = next(r for r in area.regions if r.type == "WINDOW")
    rv = area.spaces.active.region_3d
    data = opts(view=dict(kind="PERSP", width=region.width, height=region.height,
                          viewMatrix=flatten(rv.view_matrix), projectionMatrix=flatten(rv.window_matrix)))
    baseline = uv(obj), invariants(obj), scene_state()
    actual = run_projection(obj, data)
    assert (uv(obj), invariants(obj), scene_state()) == baseline

    # The raw Blender operator uses a real factory RegionView3D without
    # matrix mutation or synthetic context refresh.
    clone = obj.copy()
    clone.data = obj.data.copy()
    bpy.context.scene.collection.objects.link(clone)
    clone.active_shape_key_index = 1
    activate(clone)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(clone.data)
    for elements in (bm.verts, bm.edges, bm.faces):
        for element in elements:
            element.select = False
    bm.faces.ensure_lookup_table()
    bm.faces[0].select_set(True)
    bmesh.update_edit_mesh(clone.data, loop_triangles=False, destructive=False)
    with bpy.context.temp_override(area=area, region=region):
        assert bpy.ops.uv.project_from_view(orthographic=False, camera_bounds=False,
                                           correct_aspect=False, clip_to_bounds=False,
                                           scale_to_bounds=False) == {"FINISHED"}
    bpy.ops.object.mode_set(mode="OBJECT")
    assert_pairs(actual, uv(clone)[:3])
    copied = clone.data
    bpy.data.objects.remove(clone, do_unlink=True)
    bpy.data.meshes.remove(copied)
    activate(obj)
    assert (uv(obj), invariants(obj), scene_state()) == baseline

    saved = run_projection(obj, data, preview=False)
    assert uv(obj)[:3] == saved and uv(obj)[3:] == baseline[0][3:]
    assert invariants(obj) == baseline[1]
    assert apply(obj, data)["changedLoops"] == 0
    return obj.name, uv(obj), invariants(obj)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = fixture("Project From View")
    signed_w(obj)
    print("PASS signed clip W, fallback, Camera Bounds no-op, clip, and bounds precedence")
    constant_axis()
    print("PASS degenerate projected U bounds")
    rejected(obj)
    print("PASS invalid request checks and shared-data rejection without writes")
    name, expected_uv, unchanged = active_shape_native(obj)
    print("PASS genuine RegionView3D active shape-key comparison, writable update, repeat no-op")
    with tempfile.TemporaryDirectory() as temp:
        filename = str(Path(temp) / "projection.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=filename) == {"FINISHED"}
        assert bpy.ops.wm.open_mainfile(filepath=filename) == {"FINISHED"}
        obj = bpy.data.objects[name]
        assert expected_uv == uv(obj) and unchanged == invariants(obj)
    print("PASS native .blend re-open and unselected-UV/source invariants")
