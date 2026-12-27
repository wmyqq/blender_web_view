"""Direct Blender 4.3.2 REF-03 native management smoke/regression test.

Run from the repository root:
    blender --factory-startup -b -Y --python-exit-code 13 \
      --python test/modules/ref-03/test_native_reference_management.py

Uses only the checked-in REF-01 raster and a temporary native checkpoint.
HTTP/revision/Undo and browser verification are separate tests.
"""

from base64 import b64encode
from math import isclose
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Euler, Matrix, Quaternion

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server/modules" / leaf) for leaf in ("ref-01", "ref-03")]
from native_reference_image import create_reference_image, reference_image_state
from native_reference_management import manage_reference, reference_management_state

RAW = (ROOT / "test/modules/ref-01/reference-fixture.png").read_bytes()
MODES = ("XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX", "AXIS_ANGLE", "QUATERNION")


def make(name):
    receipt = create_reference_image({
        "filename": f"{name}.png",
        "displaySize": 4,
        "opacity": .35,
        "kind": "REFERENCE",
        "imageBase64": b64encode(RAW).decode("ascii"),
    })
    return bpy.context.view_layer.objects[receipt["name"]]


def state(ob):
    return reference_management_state(ob, reference_image_state)


def action(ob, **kwargs):
    return manage_reference(ob, kwargs, reference_image_state)


def same_matrix(a, b):
    assert all(isclose(x, y, rel_tol=2e-5, abs_tol=2e-5)
               for u, v in zip(a, b) for x, y in zip(u, v)), (a, b)


def preserved(ob):
    img = ob.data
    return (img.name, img.packed_file.data, tuple(img.size), tuple(ob.color),
            tuple(ob.empty_image_offset), ob.empty_display_size)


def reject(ob, **kwargs):
    before, original = state(ob), preserved(ob)
    try:
        action(ob, **kwargs)
    except ValueError:
        pass
    else:
        raise AssertionError(f"Expected native rejection: {kwargs}")
    assert before == state(ob)
    assert original == preserved(ob)


def other(name):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def verify_rotations():
    for mode in MODES:
        ob = make(mode)
        ob.rotation_mode = mode
        ob.location = (4.5, 1.25, -3.75)
        ob.scale = (-2.1, 3.2, -4.4)
        euler = mode not in ("AXIS_ANGLE", "QUATERNION")
        if euler:
            ob.rotation_euler = (6.5, -.2, 3.7)
            action(ob, action="flags", lockRotation=[True, False, True])
            xz = ob.rotation_euler.x, ob.rotation_euler.z
            turn = Euler((xz[0], .32, xz[1]), mode).to_quaternion()
        else:
            # Small angle must survive quaternion W float32 rounding.
            turn = Quaternion((1, 0, 0), .00002)
            action(ob, action="flags", lockRotation=[False, True, True], lockRotations4D=False)

        before = preserved(ob)
        receipt = action(ob, action="transform", rotation=list(turn))
        assert receipt["rotationMode"] == mode and preserved(ob) == before
        if euler:
            assert (ob.rotation_euler.x, ob.rotation_euler.z) == xz
        same_matrix(ob.matrix_world, Matrix.LocRotScale(ob.location, turn, ob.scale))
        reject(ob, action="transform", rotation=list(-turn))
        reject(ob, action="transform", rotation=list(Quaternion((0, 1, 0), .9)))
        for scale in ([0, 1, 1], [True, 1, 1], [.00001, 1, 1], [10001, 1, 1]):
            reject(ob, action="transform", scale=scale)
        assert not state(ob)["hidden"]
        bpy.data.objects.remove(ob, do_unlink=True)


def verify_hierarchy():
    ob = make("Hierarchy")
    ob.location, ob.rotation_euler, ob.scale = (2, 3, 4), (.1, .2, .3), (-1, .7, 2)
    parent = other("Parent")
    parent.location, parent.rotation_euler, parent.scale = (5, -2, -4), (.4, -.1, .2), (1.9, .8, -2.1)
    child = other("Descendant")
    child.parent, child.location = ob, (1, -2, 3)
    singular = other("Singular parent")
    singular.rotation_euler, singular.scale = (-.3, .2, .4), (0, 1, 1)
    bpy.context.view_layer.update()

    eligible = state(ob)["eligibleParents"]
    assert parent.name in eligible and singular.name not in eligible and child.name not in eligible
    world, child_world = ob.matrix_world.copy(), child.matrix_world.copy()
    assert action(ob, action="parent", parent=parent.name, keepWorld=True)["parent"] == parent.name
    same_matrix(ob.matrix_world, world)
    same_matrix(child.matrix_world, child_world)
    assert child.parent == ob

    basis = ob.matrix_basis.copy()
    assert action(ob, action="parent", parent=None, keepWorld=True)["parent"] is None
    same_matrix(ob.matrix_world, world)
    same_matrix(child.matrix_world, child_world)
    assert child.parent == ob
    action(ob, action="parent", parent=parent.name, keepWorld=False)
    same_matrix(ob.matrix_world, parent.matrix_world @ basis)
    same_matrix(ob.matrix_basis, basis)
    reject(ob, action="parent", parent=None, keepWorld=True)   # Shear.
    reject(ob, action="parent", parent="missing", keepWorld=True)
    reject(ob, action="parent", parent=child.name, keepWorld=True)
    action(ob, action="parent", parent=None, keepWorld=False)
    same_matrix(ob.matrix_world, basis)

    follower = other("Outside uses target")
    follower.constraints.new("COPY_LOCATION").target = child
    bpy.context.view_layer.update()
    assert not state(ob)["canTransform"] and not state(ob)["canParent"]
    reject(ob, action="transform", location=[1, 2, 3])
    reject(ob, action="parent", parent=parent.name, keepWorld=True)
    bpy.data.objects.remove(follower, do_unlink=True)
    return ob, parent


def verify_delta(parent):
    # Reflected uniform parent scale leaves World TRS even with nonuniform,
    # signed object/delta scales. Preserve the authored delta state.
    parent.scale = (-2, -2, -2)
    for mode in ("ZYX", "QUATERNION", "AXIS_ANGLE"):
        ob = make("Delta " + mode)
        ob.rotation_mode = mode
        ob.location, ob.scale = (1, 2, -3), (-1.2, 2.3, .8)
        ob.delta_location, ob.delta_scale = (-.43, .75, -.15), (.8, -1.25, .62)
        delta_euler = Euler((.24, -.13, .31), "ZYX")
        ob.delta_rotation_euler = delta_euler
        ob.delta_rotation_quaternion = delta_euler.to_quaternion()
        native_rotation = Euler((.1, .4, -.42)).to_quaternion()
        action(ob, action="transform", rotation=list(native_rotation))
        action(ob, action="parent", parent=parent.name, keepWorld=False)
        delta_props = ("delta_location", "delta_scale",
                       "delta_rotation_euler", "delta_rotation_quaternion")
        delta_before = tuple(tuple(getattr(ob, prop)) for prop in delta_props)
        world = ob.matrix_world.copy()
        action(ob, action="flags", lockScale=[True, False, False])
        reject(ob, action="parent", parent=None, keepWorld=True)
        action(ob, action="flags", lockScale=[False, False, False])
        action(ob, action="parent", parent=None, keepWorld=True)
        assert ob.parent is None and ob.rotation_mode == mode
        same_matrix(ob.matrix_world, world)
        assert delta_before == tuple(tuple(getattr(ob, prop)) for prop in delta_props)
        assert preserved(ob)[1] == RAW
        bpy.data.objects.remove(ob, do_unlink=True)


def verify_visibility_and_reopen(ob):
    layer = bpy.context.view_layer
    extra = bpy.context.scene.view_layers.new("Other view layer")
    assert ob.visible_get(view_layer=extra)
    action(ob, action="flags", hideSelect=True, lockScale=[True, False, False])
    assert not state(ob)["canTransform"] and state(ob)["canHide"]
    action(ob, action="visibility", hidden=True)
    assert not ob.visible_get(view_layer=layer) and ob.visible_get(view_layer=extra)
    assert not ob.hide_get(view_layer=extra) and not ob.hide_viewport and not ob.hide_render
    action(ob, action="flags", hideSelect=False)
    assert not state(ob)["canTransform"] and state(ob)["canHide"]
    action(ob, action="visibility", hidden=False)
    assert state(ob)["canTransform"] and not state(ob)["hidden"]
    assert ob.visible_get(view_layer=layer) and preserved(ob)[1] == RAW
    reject(ob, action="visibility", hidden=False)
    reject(ob, action="transform", location=[9, 9, 9], scale=[-2, 1, 1])
    action(ob, action="visibility", hidden=True)

    with TemporaryDirectory() as tmp:
        path, name = str(Path(tmp) / "native.blend"), ob.name
        bpy.ops.wm.save_as_mainfile(filepath=path)
        bpy.ops.wm.open_mainfile(filepath=path, load_ui=False, use_scripts=False)
        ob = bpy.context.view_layer.objects[name]
        reopened = state(ob)
        assert reopened["hidden"] and reopened["canHide"] and reopened["canManageFlags"]
        assert preserved(ob)[1] == RAW
        final = action(ob, action="visibility", hidden=False)
        assert final["visible"] and not final["hidden"]


if __name__ == "__main__":
    verify_rotations()
    reference, parent = verify_hierarchy()
    verify_delta(parent)
    verify_visibility_and_reopen(reference)
    print("REF03 native: eight rotation modes, signed scales, XYZ locks, singular/cyclic/"
          "dependent parents, keep-world/local, child hierarchy, signed delta detach, "
          "multi-view-layer visibility and packed archive reopen passed")
