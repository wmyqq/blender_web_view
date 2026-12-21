"""Reproduce the PHY-03 private-source and native rigid-body cache boundary."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

START, END, SAVED = 11, 38, 22
ACTIVE, PASSIVE = "PHY03_Active", "PHY03_Passive"


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def file_state(path):
    stats = path.stat()
    return path.read_bytes(), tuple(getattr(stats, name) for name in
                                    ("st_size", "st_mode", "st_mtime_ns", "st_ctime_ns", "st_ino"))


def in_blender(mode, root):
    import bpy

    def save(path):
        check("FINISHED" in bpy.ops.wm.save_as_mainfile(filepath=str(path)), "cannot save fixture")

    scene = bpy.context.scene
    if mode == "create":
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.frame_start, scene.frame_end, scene.render.fps = 1, 100, 24
        scene.gravity, scene.use_gravity = (0, 0, -9.81), True
        bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 4))
        cube = bpy.context.object
        cube.name = ACTIVE
        bpy.ops.rigidbody.object_add(type="ACTIVE")
        cube.rigid_body.use_deactivation = False
        bpy.ops.mesh.primitive_plane_add(size=20)
        plane = bpy.context.object
        plane.name = PASSIVE
        bpy.ops.rigidbody.object_add(type="PASSIVE")
        plane.rigid_body.collision_shape = "MESH"
        world = scene.rigidbody_world
        world.substeps_per_frame, world.solver_iterations = 6, 16
        cache = world.point_cache
        cache.frame_start, cache.frame_end = START, END
        bpy.context.preferences.filepaths.save_version = 0
        # A saved playhead different from both timeline and cache start tests how
        # a fresh evaluator derives its starting frame, not where the file opened.
        scene.frame_set(SAVED)
        save(root / "source.blend")
        scene.frame_set(START)
        with bpy.context.temp_override(point_cache=cache):
            check("FINISHED" in bpy.ops.ptcache.bake(bake=True), "actual native bake did not finish")
        check(cache.is_baked, "fixture did not acquire a native baked cache")
        save(root / "baked.blend")

        check("FINISHED" in bpy.ops.wm.open_mainfile(filepath=str(root / "source.blend"), use_scripts=False),
              "cannot prepare independent dependency fixture")
        image = bpy.data.images.new("PHY03_UnpackedLocalDependency", 1, 1)
        image.source, image.filepath, image.use_fake_user = "FILE", "//local-fixture.png", True
        check("//local-fixture.png" in bpy.utils.blend_paths(packed=True), "fixture lacks unpacked dependency")
        save(root / "unpacked.blend")
    elif mode == "baseline":
        check("FINISHED" in bpy.ops.wm.open_mainfile(filepath=str(root / "source.blend"), use_scripts=False),
              "direct native baseline could not open")
        scene = bpy.context.scene
        check((scene.frame_start, scene.frame_current) == (1, SAVED), "source timeline fixture changed")
        objects = tuple(scene.objects[name] for name in (ACTIVE, PASSIVE))
        authored = [list(obj.location) for obj in objects]
        samples = {}
        for frame in range(START, END + 1):
            scene.frame_set(frame)
            graph = bpy.context.evaluated_depsgraph_get()
            record = {}
            for obj in objects:
                matrix = obj.evaluated_get(graph).matrix_world
                record[obj.name] = [float(matrix[row][col]) for col in range(4) for row in range(4)]
            check([list(obj.location) for obj in objects] == authored, "native stepping wrote location channels")
            samples[frame] = record
        check(authored[0] == [0, 0, 4], "source active cube location was not preserved")
        (root / "baseline.json").write_text(json.dumps(samples), encoding="utf-8")
    else:
        check(False, "unexpected native probe mode")


def main(binary):
    sys.dont_write_bytecode = True
    script = Path(__file__).resolve()
    sys.path.insert(0, str(script.parents[3] / "server/modules/phy-03"))
    from blender_evaluator import BlenderEvaluationError, open_blender_session

    def expect(code, callback):
        try:
            callback()
        except BlenderEvaluationError as err:
            check(err.code == code, f"unexpected failure: {err.code} (expected {code})")
        else:
            raise RuntimeError(f"operation did not fail with {code}")

    def native(mode, root):
        command = [
            binary, "-b", "--factory-startup", "--disable-autoexec", "--threads", "2", "--python-exit-code", "1",
            "--python", str(script), "--", mode, str(root),
        ]
        result = subprocess.run(command, cwd=root, timeout=90, text=True,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        check(result.returncode == 0, f"{mode} failure:\n{result.stdout}")

    with tempfile.TemporaryDirectory(prefix="phy03-probe-") as folder:
        root = Path(folder)
        native("create", root)
        source, baked, unpacked = (root / filename for filename in ("source.blend", "baked.blend", "unpacked.blend"))
        original_files = {path: file_state(path) for path in (source, baked, unpacked)}
        native("baseline", root)
        expected = {int(frame): poses for frame, poses in
                    json.loads((root / "baseline.json").read_text(encoding="utf-8")).items()}
        with open_blender_session(binary, source) as session:
            metadata = session.metadata
            check((session.start_frame, session.end_frame) == (START, END), "adapter picked the wrong native range")
            expect("FRAME_SEQUENCE", lambda: session.capture(SAVED))
            expect("FRAME_SEQUENCE", lambda: session.capture(True))
            first = session.capture(START)
            expect("FRAME_SEQUENCE", lambda: session.capture(START + 2))
            trace = {START: first, **{frame: session.capture(frame) for frame in range(START + 1, END + 1)}}
            expect("FRAME_SEQUENCE", lambda: session.capture(END + 1))
        with open_blender_session(binary, source) as replay:
            restarted = {frame: replay.capture(frame) for frame in range(START, START + 4)}
        check(restarted == {frame: trace[frame] for frame in restarted},
              "fresh evaluator began from stale cache or frame")
        matrix_delta = max(abs(value - expected[frame][name][i]) for frame, poses in trace.items()
                           for name, matrix in poses.items() for i, value in enumerate(matrix))
        check(matrix_delta < 1e-6, f"adapter vs direct Blender matrices disagree: {matrix_delta}")
        check(trace[START][ACTIVE][14] == 4 and trace[END][ACTIVE][14] < 1.10,
              "active object did not fall onto the passive plane")
        check(all(poses[PASSIVE] == first[PASSIVE] for poses in trace.values()), "passive object moved")

        def reject_snapshot(path):
            with open_blender_session(binary, path):
                raise RuntimeError("unsupported fixture accepted")

        expect("BAKED_CACHE", lambda: reject_snapshot(baked))
        expect("EXTERNAL_DEPENDENCY", lambda: reject_snapshot(unpacked))
        check(all(file_state(path) == before for path, before in original_files.items()),
              "source file bytes or metadata changed during evaluation")
        check(set(root.iterdir()) == {*original_files, root / "baseline.json"},
              "evaluation changed the source directory contents")
        print(json.dumps({
            "status": "verified-native",
            "blender": metadata["blender"],
            "savedFrame": SAVED,
            "sceneFrameStart": 1,
            "pointCacheFrames": [START, END],
            "matrixLayout": metadata["matrixLayout"],
            "directComparedFrames": len(trace),
            "maxDirectMatrixDifference": matrix_delta,
            "zAtFrames": {f: trace[f][ACTIVE][14] for f in (START, 12, 17, SAVED, 30, END)},
            "freshReplayFrames": list(restarted),
            "bakedSourceRejected": True,
            "unpackedDependencyRejected": True,
            "sourceFilesUnchanged": True,
        }, indent=2, allow_nan=False))


if __name__ == "__main__":
    if "--" in sys.argv:
        arguments = sys.argv[sys.argv.index("--") + 1:]
        in_blender(arguments[0], Path(arguments[1]))
    else:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--blender", required=True, type=Path)
        options = parser.parse_args()
        main(str(options.blender.resolve(strict=True)))
