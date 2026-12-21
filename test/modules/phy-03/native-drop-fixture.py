"""Create and read a trusted fixture with a deliberately non-default cache start."""
import json
from pathlib import Path
import sys

import bpy


START = 7
END = 48
CUBE = "ScheduledDrop"
GROUND = "ScheduledGround"


def setup(path):
    assert not path.exists()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = START, END
    scene.render.fps = 24
    scene.render.fps_base = 1
    for name, kind, op, kwargs in (
        (CUBE, "ACTIVE", bpy.ops.mesh.primitive_cube_add, {"size": 2, "location": (1.25, -0.75, 4)}),
        (GROUND, "PASSIVE", bpy.ops.mesh.primitive_plane_add, {"size": 20, "location": (0, 0, 0)}),
    ):
        assert op(**kwargs) == {"FINISHED"}
        ob = bpy.context.object
        ob.name = name
        assert bpy.ops.rigidbody.object_add(type=kind) == {"FINISHED"}
        ob.rigid_body.collision_shape = "BOX" if name == CUBE else "MESH"
    world = scene.rigidbody_world
    world.substeps_per_frame = 7
    world.solver_iterations = 16
    world.point_cache.frame_start, world.point_cache.frame_end = START, END
    scene.frame_set(START)
    bpy.context.preferences.filepaths.save_version = 0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path)) == {"FINISHED"}


def authored_channels():
    return {
        name: {"location": list(o.location), "euler": list(o.rotation_euler), "scale": list(o.scale)}
        for name in (CUBE, GROUND)
        if (o := bpy.data.objects.get(name))
    }


def independent_reference():
    scene = bpy.context.scene
    cache = scene.rigidbody_world.point_cache
    assert scene.frame_current == cache.frame_start == START
    assert cache.frame_end == END and not cache.is_baked and not cache.use_disk_cache
    before = authored_channels()
    outputs = {}
    for frame in range(START, END + 1):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        matrices = {}
        for name in (CUBE, GROUND):
            m = bpy.data.objects[name].evaluated_get(graph).matrix_world
            # Emit actual Blender rows to keep the oracle independent of the
            # product's column-major serialization convention.
            matrices[name] = [[m[r][c] for c in range(4)] for r in range(4)]
        outputs[frame] = matrices
        assert authored_channels() == before
    return {"rows": outputs, "authored": before}


def main():
    mode, *args = sys.argv[sys.argv.index("--") + 1:]
    if mode == "setup":
        setup(Path(args[0]))
        data = {"authored": authored_channels(), "start": bpy.context.scene.frame_current}
    elif mode == "direct":
        data = independent_reference()
    elif mode == "authored":
        data = {"authored": authored_channels(), "start": bpy.context.scene.frame_current}
    else:
        raise ValueError(mode)
    data["blender"] = {"version": bpy.app.version_string, "buildHash": bpy.app.build_hash.decode()}
    print("PHY03_TEST_FIXTURE " + json.dumps(data, allow_nan=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
