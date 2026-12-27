"""Independent REF-03 oracle against actual Blender 4.3.2, not the app code.

Run via verify_http_reference_management.mjs, or:
blender -b --factory-startup -Y --python-exit-code 13 --python this.py -- create DIR SOURCE.blend
blender -b --factory-startup -Y SOURCE.blend --python-exit-code 13 --python this.py -- oracle REPORT.json
blender -b --factory-startup -Y ARCHIVE.blend --python-exit-code 13 --python this.py -- inspect REPORT.json
"""
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ref-02"))
from verify_native_reference_viewport import asymmetric_png

ACTIVE = "ViewLayer"
SECOND = "Independent Proof"
TARGET = "Euler Blueprint"
QUAT = "Quaternion Blueprint"
AXIS = "Axis-angle Blueprint"
CHILD = "Dependent Empty"
GRANDCHILD = "Dependent Grandchild"
PARENT_A = "Negative Nonuniform Parent"
PARENT_B = "Rotated Nonuniform Parent"
FIXTURE_LOCKED = "Selection Locked Blueprint"
FIXTURE_HIDDEN = "Hidden Blueprint"
DETACH = "World Detachable Blueprint"
DEPENDENCY = "Externally Followed Blueprint"
FOLLOWER = "Other Constraint Follower"
REF_FLAGS = {
    "lockLocation": "lock_location",
    "lockRotation": "lock_rotation",
    "lockScale": "lock_scale",
    "lockRotationW": "lock_rotation_w",
    "lockRotations4D": "lock_rotations_4d",
    "hideSelect": "hide_select",
}
MODES = {"QUATERNION": "rotationQuaternion", "AXIS_ANGLE": "rotationAxisAngle"}


def rows(matrix):
    return [list(row) for row in matrix]


def same_matrix(a, b, eps=3e-5):
    return all(abs(ak-bk) < eps for ar, br in zip(a, b) for ak, bk in zip(ar, br))


def selected(view):
    return sorted(o.name for o in view.objects if o.select_get(view_layer=view))


def q_local(ob):
    if ob.rotation_mode == "QUATERNION":
        return ob.rotation_quaternion.normalized()
    if ob.rotation_mode == "AXIS_ANGLE":
        return Quaternion(ob.rotation_axis_angle[1:], ob.rotation_axis_angle[0]).normalized()
    return ob.rotation_euler.to_quaternion().normalized()


def make_reference(name, image, loc, rot, scl, mode):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.empty_display_type = "IMAGE"
    ob.data = image
    ob.empty_display_size = 2.375
    ob.empty_image_offset = (-.36, -.62)
    ob.empty_image_depth = "BACK"
    ob.empty_image_side = "DOUBLE_SIDED"
    ob.use_empty_image_alpha = True
    ob.color = (.81, .65, .49, .42)
    ob.location, ob.scale, ob.rotation_mode = loc, scl, mode
    set_rotation(ob, rot.to_quaternion())
    ob["reference_verifier_marker"] = "retain metadata"
    return ob


def new_empty(name, position, rotate, scale, parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    ob.location, ob.rotation_euler, ob.scale = position, rotate, scale
    return ob


def create_fixture(originals, source):
    originals.mkdir()
    sourceA, sourceB = originals / "ref-a.png", originals / "ref-b.png"
    sourceA.write_bytes(asymmetric_png(7, 5, 2))
    sourceB.write_bytes(asymmetric_png(4, 9, 6))
    scene, view = bpy.context.scene, bpy.context.view_layer
    assert view.name == ACTIVE
    other = scene.view_layers.new(SECOND)
    scene.cursor.location = (.875, -1.2, 1.1)
    cube = bpy.data.objects["Cube"]
    cube.location, cube.scale = (.21, -.2, .12), (.65, .85, .73)
    cube["reference_verifier_marker"] = "unaltered mesh"

    def load(path, name, packed):
        img = bpy.data.images.load(str(path), check_existing=False)
        img.name = name
        if packed:
            data = path.read_bytes()
            img.filepath_raw = "//fixtures/" + path.name
            img.pack(data=data, data_len=len(data))
            assert img.packed_file.data == data
            img.display_aspect = (1.25, .875)
        return img

    wide = load(sourceA, "Shared Asymmetric PNG", True)
    tall = load(sourceB, "Independent Asymmetric PNG", True)
    external = load(sourceB, "Unpacked Original", False)
    A = new_empty(PARENT_A, (1.3, -2.4, .65), (.26, -.71, .55), (-1.45, .79, 2.2))
    B = new_empty(PARENT_B, (-.3, 1.22, .86), (-.54, .31, -.47), (.85, 1.3, .59))
    new_empty("Singular Parent", (0, 1, 0), (.15, .22, .58), (.7, 0, .9))
    target = make_reference(TARGET, wide, (.42, -.63, .82), Euler((.37, -.28, .54), "ZYX"),
                            (1.23, .76, 1.08), "ZYX")
    child = new_empty(CHILD, (.13, -.34, .63), (.41, -.19, .36), (.93, .87, 1.21), target)
    new_empty(GRANDCHILD, (-.15, .11, .49), (.14, -.14, .31), (.9, .8, 1.2), child)
    quat = make_reference(QUAT, tall, (-.18, .3, .91), Euler((.23, .31, -.42)),
                          (.85, 1.25, .93), "QUATERNION")
    quat.lock_location[0] = True
    quat.lock_scale[1] = True
    axis = make_reference(AXIS, wide, (.62, .31, -.87), Euler((-.37, .48, .71)),
                          (.79, .61, 1.12), "AXIS_ANGLE")
    axis.rotation_quaternion = (.5, .5, .5, .5)
    axis.rotation_euler = (.2, .3, .4)

    def copy_ref(original, name):
        copy = original.copy()
        copy.name = name
        scene.collection.objects.link(copy)
        return copy

    hidden = copy_ref(target, FIXTURE_HIDDEN)
    hidden.hide_set(True, view_layer=view)
    locked = copy_ref(target, FIXTURE_LOCKED)
    locked.hide_select = True
    complex_ref = copy_ref(target, "Constrained Blueprint")
    complex_ref.constraints.new("COPY_LOCATION").target = cube
    external_ref = copy_ref(target, "Unpacked Blueprint")
    external_ref.data = external
    locked_rotation = copy_ref(target, "Euler Locked Rotation")
    locked_rotation.lock_rotation[0] = True
    fourD = copy_ref(quat, "Quaternion Locked W")
    fourD.lock_rotations_4d = fourD.lock_rotation_w = True
    special = copy_ref(target, "Globally Hidden Blueprint")
    special.hide_viewport = True
    # Pure parent translation yields an exactly representable world transform
    # with a different authored location. Retain the two negative scale axes.
    translation = new_empty("Translating Parent", (1.25, -.5, .75), (0, 0, 0), (1, 1, 1))
    detach = copy_ref(target, DETACH)
    detach.parent = translation
    detach.scale = (-.71, 1.3, -.9)
    detach.lock_location[0] = True
    dependent = copy_ref(target, DEPENDENCY)
    follower = new_empty(FOLLOWER, (1, 1, 1), (.2, .3, .4), (1, 1, 1))
    follower.constraints.new("COPY_LOCATION").target = dependent
    delta = copy_ref(quat, "Delta Blueprint")
    delta.delta_location = (.44, -.21, .15)
    delta.delta_scale = (.85, 1.2, .62)

    # Independent layer starts with the target hidden, so a visibility action
    # against the active layer must not touch this second layer.
    target.hide_set(True, view_layer=other)
    for ob in view.objects:
        ob.select_set(False, view_layer=view)
    cube.select_set(True, view_layer=view)
    view.objects.active = cube
    other.objects.active = A
    A.select_set(True, view_layer=other)
    B.select_set(True, view_layer=other)
    view.update()
    bpy.context.preferences.filepaths.save_version = 0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True) == {"FINISHED"}


def image_state(image):
    packed = image.packed_file
    return {
        "name": image.name, "source": image.source,
        "displayAspect": list(image.display_aspect), "alphaMode": image.alpha_mode,
        "format": image.file_format if packed else None,
        "size": list(image.size) if packed else None,
        "packed": [{"digest": sha256(p.packed_file.data).hexdigest(),
                    "size": p.packed_file.size, "path": p.filepath} for p in image.packed_files],
        "pixels": list(image.pixels) if packed else None,
    }


def ob_state(ob, view):
    s = {
        "type": ob.type, "name": ob.name, "location": list(ob.location), "scale": list(ob.scale),
        "rotation": list(q_local(ob)), "rotationMode": ob.rotation_mode,
        "rotationEuler": list(ob.rotation_euler), "rotationQuaternion": list(ob.rotation_quaternion),
        "rotationAxisAngle": list(ob.rotation_axis_angle),
        "matrixBasis": rows(ob.matrix_basis), "matrixWorld": rows(ob.matrix_world),
        "matrixParentInverse": rows(ob.matrix_parent_inverse),
        "parent": ob.parent.name if ob.parent else None,
        "parentType": ob.parent_type, "parentBone": ob.parent_bone,
        "deltaLocation": list(ob.delta_location), "deltaScale": list(ob.delta_scale),
        "deltaRotationEuler": list(ob.delta_rotation_euler),
        "deltaRotationQuaternion": list(ob.delta_rotation_quaternion),
        "lockRotationW": ob.lock_rotation_w, "lockRotations4D": ob.lock_rotations_4d,
        "hidden": ob.hide_get(view_layer=view), "visible": ob.visible_get(view_layer=view),
        "hideViewport": ob.hide_viewport, "marker": ob.get("reference_verifier_marker"),
        "constraints": [(c.name, c.type, c.target.name if getattr(c, "target", None) else None)
                        for c in ob.constraints],
    }
    for key, prop in REF_FLAGS.items():
        value = getattr(ob, prop)
        s[key] = list(value) if key in ("lockLocation", "lockRotation", "lockScale") else bool(value)
    if ob.type == "EMPTY" and ob.empty_display_type == "IMAGE" and ob.data:
        s["display"] = {
            "image": ob.data.name, "size": ob.empty_display_size, "offset": list(ob.empty_image_offset),
            "depth": ob.empty_image_depth, "side": ob.empty_image_side,
            "showInFront": ob.show_in_front, "color": list(ob.color), "useAlpha": ob.use_empty_image_alpha,
            "ortho": ob.show_empty_image_orthographic, "perspective": ob.show_empty_image_perspective,
            "axisAligned": ob.show_empty_image_only_axis_aligned,
        }
    return s


def state():
    scene, view = bpy.context.scene, bpy.context.view_layer
    assert view.name == ACTIVE
    view.update()
    mesh = bpy.data.objects["Cube"].data
    return {
        "blender": bpy.app.version_string, "cursor": list(scene.cursor.location),
        "objects": {ob.name: ob_state(ob, view) for ob in view.objects},
        "layers": {layer.name: {
            "selected": selected(layer),
            "active": layer.objects.active.name if layer.objects.active else None,
            "hidden": {ob.name: ob.hide_get(view_layer=layer) for ob in layer.objects},
        } for layer in scene.view_layers},
        "mesh": {"vertices": [list(v.co) for v in mesh.vertices],
                 "edges": [list(e.vertices) for e in mesh.edges],
                 "faces": [list(p.vertices) for p in mesh.polygons],
                 "uvs": {u.name: [list(l.uv) for l in u.data] for u in mesh.uv_layers}},
        "images": {i.name: image_state(i) for i in bpy.data.images if i.name not in ("Render Result", "Viewer Node")},
    }


def set_rotation(ob, q):
    if ob.rotation_mode == "QUATERNION":
        ob.rotation_quaternion = q
    elif ob.rotation_mode == "AXIS_ANGLE":
        axis, angle = q.to_axis_angle()
        ob.rotation_axis_angle = (angle, *axis)
    else:
        ob.rotation_euler = q.to_euler(ob.rotation_mode, ob.rotation_euler)


def native_parent_set_no_selection_side_effects(ob, parent):
    # Compare against Blender's real Ctrl+P "Object (Keep Transform)" operator
    # but restore original selection since the HTTP target is a named object.
    layer = bpy.context.view_layer
    previous_selected = selected(layer)
    previous_active = layer.objects.active
    for obj in layer.objects:
        obj.select_set(obj is ob or obj is parent, view_layer=layer)
    layer.objects.active = parent
    assert bpy.ops.object.parent_set(type="OBJECT", keep_transform=True) == {"FINISHED"}
    for obj in layer.objects:
        obj.select_set(obj.name in previous_selected, view_layer=layer)
    layer.objects.active = previous_active


def native_keep_world_without_a_parent(ob):
    # Native Object (Clear and Keep Transformation) decomposes matrix_world;
    # when compensation already makes world equivalent to basis, leave all
    # authored channels (including signed scales) exactly as authored.
    world = ob.matrix_world.copy()
    basis = ob.matrix_basis.copy()
    ob.parent = None
    ob.matrix_parent_inverse = Matrix.Identity(4)
    if not same_matrix(world, basis):
        # The fixture's nontrivial detach uses a pure parent translation.
        # World columns should already equal basis columns exactly; only the
        # native location changes, keeping signs and rotation fully intact.
        assert same_matrix(world.to_3x3(), basis.to_3x3())
        ob.location = world.translation - Vector(ob.delta_location)
    bpy.context.view_layer.update()
    assert same_matrix(ob.matrix_world, world), "fixture accidentally uses non-decomposable world transform"


def apply_native(label, object_name, data):
    ob = bpy.data.objects[object_name]
    target = bpy.data.objects.get(data.get("parent") or "")
    layer = bpy.context.view_layer
    layer.update()
    old_world = ob.matrix_world.copy()
    old_basis = ob.matrix_basis.copy()
    step_action = data["action"]
    if step_action == "transform":
        for k in ("location", "scale"):
            if k in data:
                setattr(ob, k, data[k])
        if "rotation" in data:
            set_rotation(ob, Quaternion(data["rotation"]).normalized())
    elif step_action == "flags":
        for key, prop in REF_FLAGS.items():
            if key in data:
                setattr(ob, prop, data[key])
    elif step_action == "visibility":
        ob.hide_set(data["hidden"], view_layer=layer)
    elif step_action == "parent":
        if data["keepWorld"] and target:
            if label == "world-parent under signed nonuniform transform":
                native_parent_set_no_selection_side_effects(ob, target)
            else:
                # Pre-multiply the old native parent-space transform by the
                # inverse new parent space. This avoids deriving compensation
                # from final world * inverse(local TRS) (round-off/singular TRS).
                old_space = (ob.parent.matrix_world.copy() @ ob.matrix_parent_inverse.copy()
                             if ob.parent else Matrix.Identity(4))
                ob.parent = target
                ob.matrix_parent_inverse = target.matrix_world.inverted() @ old_space
        elif data["keepWorld"]:
            native_keep_world_without_a_parent(ob)
        else:
            # Preserve native authored local components. Blender's similarly
            # named UI path Object (Without Inverse) resets location; not used.
            ob.parent = target
            ob.matrix_parent_inverse = Matrix.Identity(4)
        layer.update()
        if data["keepWorld"]:
            assert same_matrix(ob.matrix_world, old_world), label
        else:
            expect_world = target.matrix_world @ old_basis if target else old_basis
            assert same_matrix(ob.matrix_world, expect_world), label
            assert same_matrix(ob.matrix_basis, old_basis), label
    else:
        raise AssertionError(data["action"])
    layer.update()


def quat(x, y, z, order="XYZ"):
    return list(Euler((x, y, z), order).to_quaternion())


def run_oracle():
    baseline = state()
    tests = [
        ("Euler local transform", TARGET, dict(action="transform", location=(-.55, .42, 1.88),
         rotation=quat(.25, -.32, .46, "ZYX"), scale=(1.42, .95, 1.71))),
        ("Quaternion sparse unlocked channels", QUAT, dict(action="transform", location=(-.18, -.61, .91),
         scale=(1.37, 1.25, -.83), rotation=quat(-.17, .29, .64))),
        ("Axis-angle local rotation", AXIS, dict(action="transform", rotation=quat(.52, -.17, .32))),
        ("Native mixed axis locks", TARGET, dict(action="flags", lockLocation=(True, False, False),
         lockRotation=(True, False, False), lockScale=(True, False, False))),
        ("Unlocked location/rotation and scale axes", TARGET, dict(action="transform",
         location=(-.55, .9, -.18), rotation=quat(.25, -.39, .48, "ZYX"), scale=(1.42, 1.7, .52))),
        ("Lock reference selection", TARGET, dict(action="flags", hideSelect=True)),
        ("Unlock exact named selection lock", TARGET, dict(action="flags", hideSelect=False)),
        ("Hide on active view layer only", TARGET, dict(action="visibility", hidden=True)),
        ("Reveal exact named hidden reference", TARGET, dict(action="visibility", hidden=False)),
        ("Clear native axis locks", TARGET, dict(action="flags", lockLocation=(False, False, False),
         lockRotation=(False, False, False), lockScale=(False, False, False))),
        ("Reveal pre-hidden reference on active view layer", FIXTURE_HIDDEN,
         dict(action="visibility", hidden=False)),
        ("Unlock pre-locked reference", FIXTURE_LOCKED, dict(action="flags", hideSelect=False)),
        ("world-parent under signed nonuniform transform", TARGET, dict(action="parent", parent=PARENT_A, keepWorld=True)),
        ("world-reparent under rotated nonuniform transform", TARGET, dict(action="parent", parent=PARENT_B, keepWorld=True)),
        ("world-unparent compensated parent", TARGET, dict(action="parent", parent=None, keepWorld=True)),
        ("local-parent retains authored TRS under signed nonuniform parent", TARGET,
         dict(action="parent", parent=PARENT_A, keepWorld=False)),
        ("parented sparse local transform propagates to descendants", TARGET,
         dict(action="transform", location=(.63, -.23, .58))),
        ("local-reparent retains authored TRS", TARGET, dict(action="parent", parent=PARENT_B, keepWorld=False)),
        ("local-unparent keeps authored TRS", TARGET, dict(action="parent", parent=None, keepWorld=False)),
        ("Unlock W and 4D flag without converting native mode", "Quaternion Locked W",
         dict(action="flags", lockRotationW=False, lockRotations4D=False)),
        ("Rotate native quaternion after W unlock", "Quaternion Locked W",
         dict(action="transform", rotation=quat(.41, -.19, .65))),
        ("Clear location lock before representable detach", DETACH,
         dict(action="flags", lockLocation=(False, False, False))),
        ("world-unparent representable translation with signed TRS", DETACH,
         dict(action="parent", parent=None, keepWorld=True)),
        ("transform local location while preserving delta", "Delta Blueprint",
         dict(action="transform", location=(-.18, -.13, .88))),
        ("Delta reference local parenting", "Delta Blueprint",
         dict(action="parent", parent="Translating Parent", keepWorld=False)),
        ("Delta reference unlock before world detach", "Delta Blueprint",
         dict(action="flags", lockLocation=(False, False, False))),
        ("Delta reference keep-world detach", "Delta Blueprint",
         dict(action="parent", parent=None, keepWorld=True)),
    ]
    updates = []
    old = baseline
    for label, ob, data in tests:
        apply_native(label, ob, data)
        snapshot = state()
        assert snapshot["images"] == baseline["images"], label
        assert snapshot["layers"][SECOND] == baseline["layers"][SECOND], label
        if ob == TARGET and (data["action"] in {"flags", "visibility"} or data.get("keepWorld")):
            for name in (TARGET, CHILD, GRANDCHILD):
                assert same_matrix(snapshot["objects"][name]["matrixWorld"],
                                   old["objects"][name]["matrixWorld"]), label
        if ob == TARGET and (data["action"] == "transform" or data.get("keepWorld") is False):
            for name in (TARGET, CHILD, GRANDCHILD):
                assert not same_matrix(snapshot["objects"][name]["matrixWorld"],
                                       old["objects"][name]["matrixWorld"]), label
        updates.append({"label": label, "object": ob, "data": data, "state": snapshot})
        old = snapshot
    return {"baseline": baseline, "updates": updates}


def main():
    mode, *args = sys.argv[sys.argv.index("--") + 1:]
    if mode == "create":
        create_fixture(*map(Path, args))
    elif mode in ("oracle", "inspect"):
        report, = map(Path, args)
        data = run_oracle() if mode == "oracle" else state()
        report.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False), encoding="utf8")
    else:
        raise ValueError("unknown verifier mode")


if __name__ == "__main__":
    main()
