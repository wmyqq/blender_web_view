"""Real headless Blender fixture. No disk bake; always save at frame 1."""
import importlib.util
import json
import math
import pathlib
import sys

import bpy

CUBE = "Fall"
GROUND = "Ground"
BODY_ACTIVE = {
    "type": "ACTIVE",
    "collision_shape": "BOX",
    "mass": 2.25,
    "friction": 0.625,
    "restitution": 0.0,
}
BODY_PASSIVE = {
    "type": "PASSIVE",
    "collision_shape": "MESH",
    "friction": 0.75,
    "restitution": 0.0,
}
WORLD = {"time_scale": 1.0, "substeps_per_frame": 7, "solver_iterations": 16}
SCENE_GRAVITY = [0.0, 0.0, -9.75]


def matrix(value):
    return [[float(value[r][c]) for c in range(4)] for r in range(4)]


def values(source, keys):
    return {key: getattr(source, key) for key in keys}


def state():
    scene = bpy.context.scene
    cube = bpy.data.objects[CUBE]
    ground = bpy.data.objects[GROUND]
    world = scene.rigidbody_world
    assert world is not None
    assert scene.use_gravity and tuple(scene.gravity)[:2] == (0, 0) and scene.gravity.z < -9
    assert world.point_cache.frame_start == 1 and world.point_cache.frame_end >= 48
    return {
        "bodies": {
            CUBE: values(cube.rigid_body, BODY_ACTIVE),
            GROUND: values(ground.rigid_body, BODY_PASSIVE),
        },
        "world": {**values(world, WORLD), "gravity": list(scene.gravity), "use_gravity": scene.use_gravity, "enabled": world.enabled},
        "worldMembers": sorted(world.collection.objects.keys()),
        "sourceTransform": {
            "cubeLocation": list(cube.location),
            "cubeBasis": matrix(cube.matrix_basis),
            "groundLocation": list(ground.location),
            "groundBasis": matrix(ground.matrix_basis),
        },
        "cacheBaked": world.point_cache.is_baked,
        "frame": scene.frame_current,
        "fps": scene.render.fps,
    }


def evaluate():
    scene = bpy.context.scene
    cube = bpy.data.objects[CUBE]
    ground = bpy.data.objects[GROUND]
    authored = state()["sourceTransform"]
    frames = []
    for frame in range(1, 49):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        matrices = {
            CUBE: matrix(cube.evaluated_get(graph).matrix_world),
            GROUND: matrix(ground.evaluated_get(graph).matrix_world),
        }
        assert all(math.isfinite(v) for rows in matrices.values() for row in rows for v in row)
        assert state()["sourceTransform"] == authored, f"Simulation edited authored transform at {frame}"
        frames.append({"frame": frame, "matrixWorldRows": matrices})
    return frames


def seed():
    bpy.ops.object.select_all(action="SELECT")
    assert bpy.ops.object.delete() == {"FINISHED"}
    scene = bpy.context.scene
    scene.render.fps = 24
    scene.render.fps_base = 1
    scene.frame_start = 1
    scene.frame_end = 48
    scene.frame_set(1)
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0))
    ground = bpy.context.object
    ground.name = GROUND
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 4))
    cube = bpy.context.object
    cube.name = CUBE
    return cube, ground


def set_direct_blender(cube, ground):
    """Independent native Blender control, not through the module under test."""
    context = bpy.context
    for obj, data in ((cube, BODY_ACTIVE), (ground, BODY_PASSIVE)):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        context.view_layer.objects.active = obj
        assert bpy.ops.rigidbody.object_add() == {"FINISHED"}
        for key, val in data.items():
            setattr(obj.rigid_body, key, val)
    context.scene.gravity = SCENE_GRAVITY
    for key, val in WORLD.items():
        setattr(context.scene.rigidbody_world, key, val)


def load_api():
    sys.dont_write_bytecode = True  # Keep the source checkout read-only during the native run.
    root = pathlib.Path(__file__).resolve().parents[3]
    path = root / "server/modules/phy-01/rigid_bodies.py"
    spec = importlib.util.spec_from_file_location("phy01_module_under_test", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def selection():
    context = bpy.context
    active = context.view_layer.objects.active
    return (active.name if active else None, tuple(sorted(o.name for o in context.selected_objects)), context.mode)


def require_rejected(callback):
    try:
        callback()
    except ValueError:
        return
    raise AssertionError("Invalid setting was not rejected as ValueError")


def empty_world(scene):
    return {
        "exists": False,
        "gravity": list(scene.gravity),
        "use_gravity": scene.use_gravity,
        "time_scale": None,
        "substeps_per_frame": None,
        "solver_iterations": None,
    }


def set_via_module(cube, ground, api):
    scene = bpy.context.scene
    before = selection()
    assert before == (CUBE, (CUBE,), "OBJECT")
    assert api.read_body(cube) is None and api.read_body(ground) is None
    assert api.read_world(scene) == empty_world(scene)
    assert api.apply_world(bpy, {"gravity": SCENE_GRAVITY, "use_gravity": True}) == empty_world(scene)
    assert list(scene.gravity) == SCENE_GRAVITY and scene.use_gravity and scene.rigidbody_world is None
    assert api.apply_world(bpy, WORLD) == {
        "exists": True, "gravity": SCENE_GRAVITY, "use_gravity": True, **WORLD,
    }
    assert scene.rigidbody_world is not None
    assert scene.rigidbody_world.collection is None or not scene.rigidbody_world.collection.objects
    for obj, data in ((ground, BODY_PASSIVE), (cube, BODY_ACTIVE)):
        receipt = api.apply_body(bpy, obj, data)
        assert receipt == api.read_body(obj)
        assert receipt == values(obj.rigid_body, BODY_ACTIVE)
        assert {k: receipt[k] for k in data} == data
        assert selection() == before, "Body setup stole caller selection or changed editing mode"


def reject_bad_operations(cube, ground, api):
    scene = bpy.context.scene
    expected = empty_world(scene)
    before = selection()

    for settings in (
        {},
        {"mass": 2.0},
        {"type": "ACTIVE", "mass": 0.0},
        {"type": "PASSIVE", "mass": 2.0},
        {"type": "ACTIVE", "collision_shape": "COMPOUND"},
        {"type": "ACTIVE", "friction": 0.6, "restitution": float("nan")},
    ):
        require_rejected(lambda: api.apply_body(bpy, cube, settings))
        assert cube.rigid_body is None and ground.rigid_body is None
        assert selection() == before and api.read_world(scene) == expected and scene.rigidbody_world is None

    for settings in (
        {"gravity": [0, 0, -5], "time_scale": "fast"},
        {"use_gravity": False, "solver_iterations": True},
        {"time_scale": 1, "substeps_per_frame": 1.25},
    ):
        require_rejected(lambda: api.apply_world(bpy, settings))
        assert api.read_world(scene) == expected and scene.rigidbody_world is None

    empty = bpy.data.objects.new("UnsupportedEmpty", None)
    scene.collection.objects.link(empty)
    require_rejected(lambda: api.apply_body(bpy, empty, {"type": "ACTIVE"}))
    assert empty.rigid_body is None and api.read_world(scene) == expected and selection() == before
    bpy.data.objects.remove(empty, do_unlink=True)

    set_via_module(cube, ground, api)
    expect_scene = state()
    for obj, settings in (
        (cube, {"friction": 0.25, "mass": -1}),
        (cube, {"type": "PASSIVE", "mass": 2.0}),
        (ground, {"collision_shape": "SPHERE", "made_up_field": False}),
    ):
        require_rejected(lambda: api.apply_body(bpy, obj, settings))
        assert state() == expect_scene and selection() == before
    for settings in (
        {"time_scale": 0.75, "solver_iterations": 0},
        {"gravity": [1.0, 0.0, -5.0], "substeps_per_frame": float("inf")},
    ):
        require_rejected(lambda: api.apply_world(bpy, settings))
        assert state() == expect_scene and selection() == before
    # Object RNA is shared across scenes: reject edits rather than changing both scenes.
    other_scene = bpy.data.scenes.new("OtherScene")
    other_scene.collection.objects.link(cube)
    assert len(cube.users_scene) == 2
    require_rejected(lambda: api.apply_body(bpy, cube, {"mass": 8.0}))
    require_rejected(lambda: api.remove_body(bpy, cube))
    assert state() == expect_scene and selection() == before
    assert other_scene.objects[CUBE].rigid_body.mass == 2.25
    other_scene.collection.objects.unlink(cube)
    bpy.data.scenes.remove(other_scene)
    # Update an existing body (type omitted), leave the second body untouched.
    assert api.apply_body(bpy, cube, {"mass": 3.25})["mass"] == cube.rigid_body.mass == 3.25
    assert api.apply_body(bpy, cube, {"mass": 2.25})["mass"] == cube.rigid_body.mass == 2.25
    assert state() == expect_scene and selection() == before
    assert api.remove_body(bpy, ground) is True
    assert api.remove_body(bpy, ground) is False
    assert ground.rigid_body is None and api.read_body(ground) is None
    assert scene.objects.get(GROUND) == ground and scene.rigidbody_world is not None
    assert sorted(scene.rigidbody_world.collection.objects.keys()) == [CUBE]
    assert api.read_body(cube) == expect_scene["bodies"][CUBE]
    assert selection() == before
    for key, val in WORLD.items():
        assert getattr(scene.rigidbody_world, key) == val


def version():
    return {
        "version": bpy.app.version_string,
        "buildHash": bpy.app.build_hash.decode(),
        "buildDate": bpy.app.build_date.decode(),
        "buildPlatform": bpy.app.build_platform.decode(),
    }


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    case = args[0]
    if case in {"boot-native", "boot-module"}:
        output = pathlib.Path(args[1]).resolve()
        assert not output.exists()
        cube, ground = seed()
        if case == "boot-native":
            set_direct_blender(cube, ground)
        else:
            set_via_module(cube, ground, load_api())
        # Capture pristine authored properties and persist before running any frames.
        saved = state()
        assert saved["frame"] == 1 and not saved["cacheBaked"]
        assert bpy.ops.wm.save_as_mainfile(filepath=str(output)) == {"FINISHED"}
    elif case == "unlinked-passive":
        cube, ground = seed()
        set_direct_blender(cube, ground)
        scene = bpy.context.scene
        scene.rigidbody_world.collection.objects.unlink(ground)
        saved = state()
        assert saved["worldMembers"] == [CUBE]
        assert saved["bodies"][GROUND]["type"] == "PASSIVE"
    elif case == "reject":
        reject_bad_operations(*seed(), load_api())
        print("PHY_NATIVE_TEST " + json.dumps({"build": version(), "rejected": True}))
        return
    elif case == "reopen":
        saved = state()
        assert saved["frame"] == 1 and not saved["cacheBaked"]
    else:
        raise ValueError(case)
    frames = evaluate()
    assert not bpy.context.scene.rigidbody_world.point_cache.is_baked
    payload = {"build": version(), "saved": saved, "frames": frames, "after": state()}
    print("PHY_NATIVE_TEST " + json.dumps(payload, allow_nan=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
