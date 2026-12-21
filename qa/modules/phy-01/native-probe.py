"""Use trusted, sequential Blender processes to record a native rigid-body roundtrip."""
import argparse
import importlib.util
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile

FIRST, LAST = 1, 48
CUBE, PLANE = "PHY01_ActiveCube", "PHY01_PassivePlane"
TARGET = {"version": "5.3.1", "build": "6dba84d904e6"}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def native_add(bpy, obj, kind):
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    require(bpy.ops.rigidbody.object_add.poll(), "native rigid-body context unavailable")
    require("FINISHED" in bpy.ops.rigidbody.object_add(type=kind), "native rigid-body add canceled")
    require(obj.rigid_body is not None and obj.rigid_body.type == kind, "native type was not created")
    return obj.rigid_body


def create_fixture(bpy, blend_path):
    require(not blend_path.exists() and not blend_path.is_symlink(), "refuse existing fixture")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "PHY01_NativeDrop"
    scene.frame_start, scene.frame_end = FIRST, LAST
    scene.render.fps, scene.render.fps_base = 24, 1.0
    scene.gravity = (0, 0, -9.81)
    scene.use_gravity = True

    require("FINISHED" in bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 4)), "native cube unavailable")
    cube = bpy.context.object
    cube.name = CUBE
    active = native_add(bpy, cube, "ACTIVE")
    active.mass, active.friction, active.restitution = 2.75, .63, .05
    active.collision_shape = "BOX"
    active.use_margin, active.collision_margin = True, .02
    active.linear_damping, active.angular_damping = .08, .2
    active.use_deactivation = False
    active.use_start_deactivated = False
    active.enabled, active.kinematic = True, False

    require("FINISHED" in bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0)), "native plane unavailable")
    plane = bpy.context.object
    plane.name = PLANE
    passive = native_add(bpy, plane, "PASSIVE")
    passive.friction, passive.restitution = .47, .025
    passive.collision_shape = "MESH"
    passive.mesh_source = "BASE"
    passive.use_margin, passive.collision_margin = True, .01
    passive.kinematic = False

    world = scene.rigidbody_world
    require(world is not None, "native body creation did not create a world")
    world.enabled, world.time_scale = True, 1.0
    world.substeps_per_frame, world.solver_iterations = 6, 16
    world.point_cache.frame_start, world.point_cache.frame_end = FIRST, LAST
    scene.frame_set(FIRST)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    save = bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    require("FINISHED" in save and blend_path.stat().st_size > 0, "native fixture save did not complete")
    return scene


def authored_transform(obj):
    return dict(location=list(obj.location), rotationEuler=list(obj.rotation_euler), scale=list(obj.scale))


def body_settings(obj):
    body = obj.rigid_body
    require(body is not None, "object lost its native rigid body")
    keys = ("type", "mass", "friction", "restitution", "collision_shape",
            "use_margin", "collision_margin", "enabled", "kinematic")
    return {**{key: getattr(body, key) for key in keys}, "base": authored_transform(obj)}


def settings(scene):
    world = scene.rigidbody_world
    require(world is not None, "missing rigid body world")
    return dict(
        frame=scene.frame_current,
        fps=scene.render.fps,
        fpsBase=scene.render.fps_base,
        world=dict(
            enabled=world.enabled, gravity=list(scene.gravity), useGravity=scene.use_gravity,
            timeScale=world.time_scale, substepsPerFrame=world.substeps_per_frame,
            solverIterations=world.solver_iterations,
            cache=[world.point_cache.frame_start, world.point_cache.frame_end],
            cacheBaked=world.point_cache.is_baked,
            bodyObjects=sorted(obj.name for obj in world.collection.objects),
        ),
        active=body_settings(scene.objects[CUBE]),
        passive=body_settings(scene.objects[PLANE]),
    )


def column_major(matrix):
    values = [float(matrix[row][col]) for col in range(4) for row in range(4)]
    require(all(math.isfinite(value) for value in values), "native matrix contains nonfinite coordinates")
    return values


def frames(bpy, scene, start):
    cube, plane = scene.objects[CUBE], scene.objects[PLANE]
    result = []
    plane_matrix = None
    for frame in range(FIRST, LAST+1):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        active = column_major(cube.evaluated_get(graph).matrix_world)
        static = column_major(plane.evaluated_get(graph).matrix_world)
        if plane_matrix is None:
            plane_matrix = static
        require(static == plane_matrix, "passive plane changed its evaluated transform")
        require(authored_transform(cube) == start["active"]["base"], "simulation wrote the active object channels")
        require(authored_transform(plane) == start["passive"]["base"], "simulation wrote the passive object channels")
        result.append({"frame": frame, "activeMatrix": active})
    return result, plane_matrix


def unchanged(path, prior_bytes, prior_stat):
    require(path.read_bytes() == prior_bytes, "simulation save overwrote the fixture")
    current = path.stat()
    require(all(getattr(current, key) == getattr(prior_stat, key)
                for key in ("st_size", "st_ino", "st_mode", "st_mtime_ns", "st_ctime_ns")),
            "fixture metadata changed during native evaluation")


def probe_native_bake_boundary(bpy, scene):
    """Existing native bake is a separate control, not application playback."""
    scene.frame_set(FIRST)
    world = scene.rigidbody_world
    cube = scene.objects[CUBE]
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    cube.select_set(True)
    bpy.context.view_layer.objects.active = cube
    cache = world.point_cache
    before = dict(cacheIsBaked=cache.is_baked,
                  objectRemovePoll=bpy.ops.rigidbody.object_remove.poll())
    with bpy.context.temp_override(point_cache=cache):
        bake_poll = bpy.ops.ptcache.bake.poll()
        if not bake_poll:
            return dict(status="unavailable", reason="native bake operator poll rejected the cache context",
                        before=before, bakePoll=False)
        try:
            outcome = sorted(bpy.ops.ptcache.bake(bake=True))
        except RuntimeError as error:
            return dict(status="unavailable", reason=str(error), before=before, bakePoll=True)
    after = dict(cacheIsBaked=cache.is_baked, objectRemovePoll=bpy.ops.rigidbody.object_remove.poll(),
                 massRnaReadonly=cube.rigid_body.is_property_readonly("mass"),
                 timeScaleRnaReadonly=world.is_property_readonly("time_scale"))
    return dict(status="native-baked" if after["cacheIsBaked"] and "FINISHED" in outcome else "unavailable",
                before=before, after=after, bakePoll=True, operatorResult=outcome)


def verify_adapter_baked_guard(bpy, scene, adapter_path, bake_probe):
    if adapter_path is None:
        return dict(status="not-run-native-only")
    require(bake_probe["status"] == "native-baked", "adapter guard needs an actual baked native fixture")
    spec = importlib.util.spec_from_file_location("phy01_qa_adapter", adapter_path)
    require(spec is not None and spec.loader is not None, "cannot locate the rigid-body adapter")
    adapter = importlib.util.module_from_spec(spec)
    old_bytecode = sys.dont_write_bytecode
    try:
        sys.dont_write_bytecode = True
        spec.loader.exec_module(adapter)
    finally:
        sys.dont_write_bytecode = old_bytecode
    cube = scene.objects[CUBE]

    def state():
        active = bpy.context.view_layer.objects.active
        return dict(native=settings(scene), selection=sorted(obj.name for obj in bpy.context.selected_objects),
                    active=active.name if active is not None else None)
    prior = state()
    require(prior["native"]["world"]["cacheBaked"], "fixture cache did not remain baked")
    outcomes = []
    for name, attempt in (
        ("apply_body", lambda: adapter.apply_body(bpy, cube, {"mass": 9.0, "friction": .2})),
        ("remove_body", lambda: adapter.remove_body(bpy, cube)),
        ("apply_world", lambda: adapter.apply_world(bpy, {"gravity": [0,0,-4], "time_scale": .8})),
    ):
        try:
            attempt()
        except ValueError as error:
            require("Baked rigid-body world is read-only" in str(error), f"{name} hit the wrong policy: {error}")
        else:
            raise RuntimeError(f"{name} mutated or accepted the baked native fixture")
        require(state() == prior, f"{name} changed native world/body state or selection before rejection")
        outcomes.append({"operation": name, "status": "rejected-before-mutation"})
    return dict(status="verified-native-baked-guard", operations=outcomes)


def native_child(mode, scene_path, output, adapter_path):
    import bpy

    if mode == "create":
        scene = create_fixture(bpy, scene_path)
    else:
        require(mode == "reopen", "unknown native child mode")
        opened = bpy.ops.wm.open_mainfile(filepath=str(scene_path), use_scripts=False)
        require("FINISHED" in opened, "native fixture reopen canceled")
        scene = bpy.context.scene
    initial = settings(scene)
    require(initial["frame"] == FIRST and not initial["world"]["cacheBaked"], "fixture did not start uncached")
    old, info = scene_path.read_bytes(), scene_path.stat()
    samples, plane = frames(bpy, scene, initial)
    bake_probe = probe_native_bake_boundary(bpy, scene) if mode == "reopen" else None
    guard = verify_adapter_baked_guard(bpy, scene, adapter_path, bake_probe) if mode == "reopen" else None
    unchanged(scene_path, old, info)
    build = bpy.app.build_hash
    build = build.decode("ascii", "replace") if isinstance(build, bytes) else str(build)
    record = dict(build=dict(version=bpy.app.version_string, build=build, background=bpy.app.background),
                  before=initial, samples=samples, passiveMatrix=plane, nativeBakeProbe=bake_probe, adapterBakeGuard=guard)
    with output.open("x", encoding="utf-8") as handle:
        json.dump(record, handle, allow_nan=False)


def outer(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blender", default=os.environ.get("BLENDER_BIN", "blender"))
    parser.add_argument("--output", type=Path, help="Write report to a new JSON file instead of stdout")
    parser.add_argument("--require-target-build", action="store_true",
                        help="Require the repository's exact 5.3.1 Blender target build")
    parser.add_argument("--native-only", action="store_true", help="Skip the adapter policy acceptance control")
    args = parser.parse_args(argv)
    script = Path(__file__).resolve()
    adapter = script.parents[3] / "server" / "modules" / "phy-01" / "rigid_bodies.py"
    require(args.native_only or adapter.is_file(), "PHY-01 adapter missing; only --native-only can omit it")
    with tempfile.TemporaryDirectory(prefix="phy01-native-") as temp:
        root = Path(temp)
        (root/"cache").mkdir()
        env = {**os.environ, "XDG_CACHE_HOME":str(root/"cache")}
        env.pop("DISPLAY", None)
        env.pop("WAYLAND_DISPLAY", None)
        scene_path = root/"source.blend"

        def run(mode):
            output = root/(mode+".json")
            command = [args.blender, "--background", "--factory-startup", "--disable-autoexec",
                       "--python-exit-code", "17", "-t", "2", "--python", str(script),
                       "--", "--native-child", mode, str(scene_path), str(output), str(adapter) if not args.native_only else ""]
            child = subprocess.run(command, env=env, cwd=root, capture_output=True, text=True, timeout=50)
            require(child.returncode == 0, "native Blender " + mode + " failed:\n" + child.stdout + child.stderr)
            return json.loads(output.read_text(encoding="utf-8"))

        created = run("create")
        build = created["build"]
        matches_target = all(build[key] == value for key, value in TARGET.items())
        require(not args.require_target_build or matches_target,
                f"Expected {TARGET['version']} / {TARGET['build']}, found {build['version']} / {build['build']}")
        saved, saved_stat = scene_path.read_bytes(), scene_path.stat()
        reopened = run("reopen")
        unchanged(scene_path, saved, saved_stat)
        require(not list(root.glob("*.blend[1-9]")), "a backup unexpectedly appeared")
        require(created["build"] == reopened["build"] and build["background"], "native Blender builds/modes differ")
        before = created["before"]
        require(before == reopened["before"], "world or body settings changed on native reopen")
        require(before["active"]["type"] == "ACTIVE" and before["passive"]["type"] == "PASSIVE",
                "wrong native active/passive roles")
        require(before["active"]["mass"] == 2.75 and before["active"]["collision_shape"] == "BOX" and
                before["passive"]["collision_shape"] == "MESH", "native body setting control did not persist")
        world = before["world"]
        require(world["bodyObjects"] == sorted([CUBE, PLANE]) and world["substepsPerFrame"] == 6 and
                world["solverIterations"] == 16 and world["cache"] == [FIRST,LAST],
                "native world setting control did not persist")

        numbers = list(range(FIRST, LAST+1))
        require(all([sample["frame"] for sample in record["samples"]] == numbers for record in (created, reopened)),
                "missing or out-of-order native frames")
        error = max(abs(a-b) for left, right in zip(created["samples"], reopened["samples"])
                    for a, b in zip(left["activeMatrix"], right["activeMatrix"]))
        require(error <= 1e-5 and created["passiveMatrix"] == reopened["passiveMatrix"],
                "fresh native world replay diverged from the saved fixture")
        z = [sample["activeMatrix"][14] for sample in reopened["samples"]]
        require(abs(z[0]-4) < 1e-5 and min(z) < 1.15 and 0.85 < z[-1] < 1.15 and
                max(z[-5:])-min(z[-5:]) < .025, "cube did not fall and settle at the passive floor")
        report = dict(status="native-probe-pass", actualBuild=build, targetBuild=TARGET,
                    targetBuildVerified=matches_target, nativeThreads=2, nativeProcessRuns=2,
                    sceneBefore=before, evaluatedFrames=reopened["samples"], staticPassiveMatrix=reopened["passiveMatrix"],
                    replayMatrixMaximumAbsoluteError=error, sourceFileUnchanged=True,
                    authoredChannelsUnchanged=True, finalEvaluatedZ=z[-1], lowestSampledZ=min(z),
                    nativeBakeBoundary=reopened["nativeBakeProbe"],
                    adapterBakeGuard=reopened["adapterBakeGuard"])
        return report, args.output


if __name__ == "__main__":
    if "--" in sys.argv and sys.argv[sys.argv.index("--")+1:sys.argv.index("--")+2] == ["--native-child"]:
        mode, blend_file, json_file, adapter_file = sys.argv[sys.argv.index("--")+2:]
        native_child(mode, Path(blend_file), Path(json_file), Path(adapter_file) if adapter_file else None)
    else:
        probe, destination = outer(sys.argv[1:])
        text = json.dumps(probe, allow_nan=False, indent=2) + "\n"
        if destination is None:
            sys.stdout.write(text)
        else:
            with destination.open("x", encoding="utf-8") as report:
                report.write(text)
