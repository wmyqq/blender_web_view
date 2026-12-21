"""Use actual Blender and independent native RNA readback, without running frames."""
import importlib.util
import json
import pathlib
import sys

import bpy

BASE_NAME = "Static"
FIXED_BODY = "FixedPiece"
HINGE_BODY = "HingePiece"
FIXED = "FixedJoint"
HINGE = "HingeJoint"
UNUSED = "UnusedJoint"
LIMITS = (-0.625, 0.375)
OBJECTS = (BASE_NAME, FIXED_BODY, HINGE_BODY, FIXED, HINGE, UNUSED)
FIXTURE_FRAME = 1


def matrix(value):
    return [[float(value[r][c]) for c in range(4)] for r in range(4)]


def obj(name):
    return bpy.data.objects[name]


def selection():
    c = bpy.context
    active = c.view_layer.objects.active
    return (active.name if active else None, sorted(o.name for o in c.selected_objects), c.mode)


def constraint_state(target):
    r = target.rigid_body_constraint
    if not r:
        return None
    return {
        "type": r.type,
        "object1": r.object1.name if r.object1 else None,
        "object2": r.object2.name if r.object2 else None,
        "enabled": r.enabled,
        "disable_collisions": r.disable_collisions,
        "use_limit_ang_z": r.use_limit_ang_z,
        "limit_ang_z_lower": float(r.limit_ang_z_lower),
        "limit_ang_z_upper": float(r.limit_ang_z_upper),
    }


def snapshot():
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    world = scene.rigidbody_world
    assert world is not None and not world.point_cache.is_baked
    return {
        "frame": scene.frame_current,
        "worldMembers": sorted(world.collection.objects.keys()),
        "constraintMembers": sorted(world.constraints.objects.keys()) if world.constraints else [],
        "world": {
            "time_scale": world.time_scale, "substeps": world.substeps_per_frame,
            "iterations": world.solver_iterations,
        },
        "objects": {
            o.name: {
                "type": o.type,
                "transform": matrix(o.matrix_world),
                "body": o.rigid_body.type if o.rigid_body else None,
                "joint": constraint_state(o),
            }
            for o in (obj(name) for name in OBJECTS)
        },
        "selection": selection(),
    }


def select_only(target):
    assert bpy.ops.object.select_all(action="DESELECT") == {"FINISHED"}
    target.select_set(True)
    bpy.context.view_layer.objects.active = target


def seed():
    assert bpy.ops.object.select_all(action="SELECT") == {"FINISHED"}
    assert bpy.ops.object.delete() == {"FINISHED"}
    scene = bpy.context.scene
    scene.frame_set(FIXTURE_FRAME)
    for name, kind, point in (
        (BASE_NAME, "PASSIVE", (0, 0, 0)),
        (FIXED_BODY, "ACTIVE", (-2, 0, 2)),
        (HINGE_BODY, "ACTIVE", (2, 0, 2)),
    ):
        bpy.ops.mesh.primitive_cube_add(size=1, location=point)
        target = bpy.context.object
        target.name = name
        assert bpy.ops.rigidbody.object_add(type=kind) == {"FINISHED"}
    for name, point in ((FIXED, (-1, 0, 1)), (HINGE, (1, 0, 1)), (UNUSED, (0, 2, 2))):
        target = bpy.data.objects.new(name, None)
        scene.collection.objects.link(target)
        target.location = point
        if name == HINGE:
            target.rotation_mode = "XYZ"
            target.rotation_euler = (0.25, -0.5, 1.0)
    select_only(obj(FIXED_BODY))
    obj(HINGE_BODY).select_set(True)


def set_by_native():
    original_selection = selection()
    for name, body, kind in ((FIXED, FIXED_BODY, "FIXED"), (HINGE, HINGE_BODY, "HINGE")):
        target = obj(name)
        select_only(target)
        assert bpy.ops.rigidbody.constraint_add(type=kind) == {"FINISHED"}
        c = target.rigid_body_constraint
        assert c is not None
        c.object1 = obj(BASE_NAME)
        c.object2 = obj(body)
        if kind == "HINGE":
            c.use_limit_ang_z = True
            c.limit_ang_z_lower, c.limit_ang_z_upper = LIMITS
    select_only(obj(original_selection[0]))
    for name in original_selection[1]:
        obj(name).select_set(True)
    assert selection() == original_selection



def api_module():
    sys.dont_write_bytecode = True
    path = pathlib.Path(__file__).resolve().parents[3] / "server/modules/phy-02/rigid_body_constraints.py"
    spec = importlib.util.spec_from_file_location("phy02_module_under_test", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def phase_settings(kind, second):
    return {"type": kind, "object1": obj(BASE_NAME), "object2": obj(second)}


def expected_readback(kind, second):
    return {"type": kind, "object1": BASE_NAME, "object2": second}


def set_by_module():
    api = api_module()
    before = selection()
    assert before == (FIXED_BODY, [FIXED_BODY, HINGE_BODY], "OBJECT")
    assert api.read_constraint(obj(FIXED)) is None
    assert api.read_constraint(obj(HINGE)) is None

    fixed = expected_readback("FIXED", FIXED_BODY)
    assert api.apply_constraint(bpy, obj(FIXED), phase_settings("FIXED", FIXED_BODY)) == fixed
    assert api.read_constraint(obj(FIXED)) == fixed
    assert selection() == before

    limits = {"use_limit_ang_z": True, "limit_ang_z_lower": LIMITS[0], "limit_ang_z_upper": LIMITS[1]}
    hinge = expected_readback("HINGE", HINGE_BODY)
    assert api.apply_constraint(bpy, obj(HINGE), {**phase_settings("HINGE", HINGE_BODY), **limits}) == {**hinge, **limits}
    assert api.read_constraint(obj(HINGE)) == {**hinge, **limits}
    assert selection() == before

    # A single-end update preserves pointer identity and the other lower limit.
    result = api.apply_constraint(bpy, obj(HINGE), {"limit_ang_z_upper": 0.5})
    assert result == {**hinge, **limits, "limit_ang_z_upper": 0.5}
    assert api.apply_constraint(bpy, obj(HINGE), {"limit_ang_z_upper": LIMITS[1]}) == {**hinge, **limits}
    assert selection() == before


def require_rejected(callback):
    try:
        callback()
    except ValueError:
        return
    raise AssertionError("Invalid setup was not rejected as ValueError")


def reject_bad():
    api = api_module()
    scene = bpy.context.scene
    carrier = obj(UNUSED)
    original = snapshot()
    valid = phase_settings("HINGE", HINGE_BODY)
    assert api.read_constraint(carrier) is None
    for params in (
        {},
        {"type": "HINGE", "object1": obj(BASE_NAME)},
        {**valid, "object2": None},
        {**valid, "object2": obj(BASE_NAME)},
        {**valid, "object2": carrier},
        {**valid, "object2": obj(FIXED)},  # An existing constraint carrier is not a rigid body.
        {**valid, "object2": "HingePiece"},  # API only accepts resolved Blender objects.
        {**valid, "type": "SLIDER"},  # Declared unsupported in this card.
        {**valid, "limit_ang_z_lower": 0.5, "limit_ang_z_upper": -0.5},
        {**valid, "limit_ang_z_lower": float("nan")},
        {**valid, "limit_ang_z_upper": True},
        {**valid, "limit_ang_z_upper": 10.0},
        {**valid, "use_limit_ang_z": 1},
        {**valid, "type": "FIXED", "use_limit_ang_z": False},
    ):
        require_rejected(lambda: api.apply_constraint(bpy, carrier, params))
        assert carrier.rigid_body_constraint is None and snapshot() == original

    # Invalid combined update must not alter already-saved refs or limits.
    require_rejected(lambda: api.apply_constraint(
        bpy, obj(HINGE), {"object2": obj(FIXED_BODY), "limit_ang_z_upper": -0.75}
    ))
    assert snapshot() == original
    require_rejected(lambda: api.apply_constraint(bpy, obj(FIXED), {"object2": obj(BASE_NAME)}))
    assert snapshot() == original

    outsider = bpy.data.objects.new("UnlinkedCarrier", None)
    require_rejected(lambda: api.apply_constraint(bpy, outsider, valid))
    assert outsider.rigid_body_constraint is None
    bpy.data.objects.remove(outsider)
    assert snapshot() == original

    require_rejected(lambda: api.apply_constraint(bpy, obj(FIXED_BODY), valid))
    assert snapshot() == original

    # Native objects can be shared by scenes; mutation must not affect that other scene.
    secondary = bpy.data.scenes.new("SecondaryScene")
    secondary.collection.objects.link(carrier)
    try:
        require_rejected(lambda: api.apply_constraint(bpy, carrier, valid))
        assert carrier.rigid_body_constraint is None and snapshot() == original
    finally:
        bpy.data.scenes.remove(secondary)
    assert snapshot() == original

    # A detached constraint retains native RNA but this API must not silently repair it.
    constraints = scene.rigidbody_world.constraints
    hinge = obj(HINGE)
    constraints.objects.unlink(hinge)
    try:
        assert hinge.rigid_body_constraint is not None
        detached = snapshot()
        require_rejected(lambda: api.apply_constraint(bpy, hinge, {"limit_ang_z_upper": 0.5}))
        assert snapshot() == detached
    finally:
        constraints.objects.link(hinge)
    assert snapshot() == original

    # Blender can retain native body RNA when it does not participate in the world.
    endpoint = obj(HINGE_BODY)
    members = scene.rigidbody_world.collection
    members.objects.unlink(endpoint)
    try:
        assert endpoint.rigid_body is not None
        detached = snapshot()
        require_rejected(lambda: api.apply_constraint(bpy, carrier, valid))
        assert snapshot() == detached and carrier.rigid_body_constraint is None
    finally:
        members.objects.link(endpoint)
    assert snapshot() == original

    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        assert bpy.context.mode == "EDIT_MESH"
        require_rejected(lambda: api.apply_constraint(bpy, carrier, valid))
        assert bpy.context.mode == "EDIT_MESH" and carrier.rigid_body_constraint is None
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    assert snapshot() == original

def save(path):
    output = pathlib.Path(path).resolve()
    assert not output.exists()
    assert bpy.context.scene.frame_current == FIXTURE_FRAME
    assert bpy.ops.wm.save_as_mainfile(filepath=str(output)) == {"FINISHED"}


def build():
    return {
        "version": bpy.app.version_string,
        "buildHash": bpy.app.build_hash.decode(),
        "buildDate": bpy.app.build_date.decode(),
        "buildPlatform": bpy.app.build_platform.decode(),
    }


def report(**fields):
    print("PHY02_NATIVE_TEST " + json.dumps({"build": build(), **fields}, allow_nan=False, separators=(",", ":")))


def main():
    case, *args = sys.argv[sys.argv.index("--") + 1:]
    if case == "direct":
        seed()
        before = snapshot()
        set_by_native()
        after = snapshot()
        save(args[0])
        report(before=before, after=after)
    elif case == "module":
        seed()
        before = snapshot()
        set_by_module()
        after = snapshot()
        save(args[0])
        report(before=before, after=after)
    elif case == "reject":
        reject_bad()
        report(rejected=True, after=snapshot())
    elif case == "reopen":
        report(after=snapshot())
    else:
        raise ValueError(case)


if __name__ == "__main__":
    main()
