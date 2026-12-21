"""Independent native Blender FIXED/HINGE comparison, using only synthetic fixtures."""

import argparse
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


START, END = 1, 72
TARGET = ("5.3.1", "6dba84d904e6")
CASES = {
    "fixed": ("FIXED", False, 1),
    "free_hinge": ("HINGE", False, 1),
    "limited_hinge_positive": ("HINGE", True, 1),
    "limited_hinge_negative": ("HINGE", True, -1),
}
LIMITS = (-0.30, 0.45)
PIVOT_Z, OFFSET_X, GROUP_SPACING = 5.0, 1.5, 8.0


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def activate(bpy, obj):
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def create_body(bpy, name, position, dimensions, body_type):
    check("FINISHED" in bpy.ops.mesh.primitive_cube_add(size=1, location=position), "cube creation failed")
    obj = bpy.context.object
    obj.name, obj.dimensions = name, dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    check("FINISHED" in bpy.ops.rigidbody.object_add(type=body_type), "native rigid body creation failed")
    body = obj.rigid_body
    check(body.type == body_type, "native rigid body type mismatch")
    body.collision_shape = "BOX"
    body.use_margin, body.collision_margin = True, 0.01
    body.mass = 2.0
    body.use_deactivation = False
    body.linear_damping, body.angular_damping = 0.04, 0.10
    return obj


def create_fixture(bpy, path):
    check(not path.exists() and not path.is_symlink(), "refusing existing fixture path")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "PHY02_NativeJointProbe"
    scene.frame_start, scene.frame_end = START, END
    scene.render.fps, scene.render.fps_base = 24, 1.0
    scene.gravity, scene.use_gravity = (0.0, 0.0, -9.81), True
    for index, (case, (kind, limited, side)) in enumerate(CASES.items()):
        y = index * GROUP_SPACING
        anchor = create_body(bpy, f"{case}-anchor", (0.0, y, PIVOT_Z), (0.25, 0.25, 0.25), "PASSIVE")
        arm = create_body(bpy, f"{case}-arm", (side * OFFSET_X, y, PIVOT_Z), (3.0, 0.4, 0.4), "ACTIVE")
        joint = bpy.data.objects.new(f"{case}-joint", None)
        scene.collection.objects.link(joint)
        joint.location = (0.0, y, PIVOT_Z)
        joint.rotation_euler = (-math.pi / 2.0, 0.0, 0.0)  # local +Z points along world +Y
        activate(bpy, joint)
        check("FINISHED" in bpy.ops.rigidbody.constraint_add(type=kind), "native constraint creation failed")
        native = joint.rigid_body_constraint
        native.object1, native.object2 = anchor, arm
        native.enabled, native.disable_collisions = True, True
        if kind == "HINGE":
            native.limit_ang_z_lower, native.limit_ang_z_upper = LIMITS
            native.use_limit_ang_z = limited
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations = 12, 32
    world.enabled, world.time_scale = True, 1.0
    world.point_cache.frame_start, world.point_cache.frame_end = START, END
    scene.frame_set(START)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    saved = bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    check("FINISHED" in saved and path.stat().st_size > 0, "native file save failed")
    return scene


def column_major(matrix):
    values = [float(matrix[row][col]) for col in range(4) for row in range(4)]
    check(all(math.isfinite(value) for value in values), "native matrix contains nonfinite coordinates")
    return values


def authored(obj):
    return dict(location=list(obj.location), rotation=list(obj.rotation_euler), scale=list(obj.scale))


def stat_signature(path):
    info = path.stat()
    return [getattr(info, field) for field in ("st_size", "st_mtime_ns", "st_ctime_ns", "st_mode", "st_ino")]


def snapshot(bpy, scene):
    from mathutils import Vector

    view = bpy.context.view_layer
    view.update()
    world = scene.rigidbody_world
    check(world.enabled and scene.use_gravity, "rigid body world or gravity turned off")
    check(not world.point_cache.is_baked and not world.point_cache.use_disk_cache,
          "test requires a fresh unbaked, in-memory world")
    result = dict(
        world=dict(gravity=list(scene.gravity), fps=scene.render.fps, timeScale=world.time_scale,
                   substeps=world.substeps_per_frame, iterations=world.solver_iterations,
                   cacheRange=[world.point_cache.frame_start, world.point_cache.frame_end],
                   bodyMembers=sorted(obj.name for obj in world.collection.objects),
                   jointMembers=sorted(obj.name for obj in world.constraints.objects)),
        cases={},
    )
    for case, (kind, limited, _) in CASES.items():
        anchor, arm, joint = (scene.objects[f"{case}-{suffix}"] for suffix in ("anchor", "arm", "joint"))
        native = joint.rigid_body_constraint
        check(native.type == kind and native.object1 == anchor and native.object2 == arm,
              f"{case}: native type or target references mismatch")
        check(anchor.name in world.collection.objects and arm.name in world.collection.objects
              and joint.name in world.constraints.objects, f"{case}: missing native world membership")
        check(anchor.rigid_body.type == "PASSIVE" and arm.rigid_body.type == "ACTIVE",
              f"{case}: wrong passive/active order")
        axis = joint.matrix_world.to_3x3() @ Vector((0.0, 0.0, 1.0))
        check((axis - Vector((0.0, 1.0, 0.0))).length < 1e-6, f"{case}: local Z is not world +Y")
        check(native.enabled and native.disable_collisions, f"{case}: native flags did not persist")
        record = dict(type=native.type, refs=[native.object1.name, native.object2.name],
                      enabled=native.enabled, disableCollisions=native.disable_collisions,
                      axisWorld=list(axis), jointMatrix=column_major(joint.matrix_world),
                      authoredArmMatrix=column_major(arm.matrix_basis),
                      authored={obj.name: authored(obj) for obj in (anchor, arm, joint)})
        if kind == "HINGE":
            check(native.use_limit_ang_z == limited, f"{case}: native angular-limit flag mismatch")
            limits = [native.limit_ang_z_lower, native.limit_ang_z_upper]
            check(all(abs(got - want) < 1e-6 for got, want in zip(limits, LIMITS)),
                  f"{case}: angular limits did not persist")
            record.update(useLimitAngZ=native.use_limit_ang_z, limitAngZRadians=limits)
        result["cases"][case] = record
    return result


def signed_about_axis(original, evaluated, axis):
    old = original - axis * original.dot(axis)
    new = evaluated - axis * evaluated.dot(axis)
    check(old.length > 0.5 and new.length > 0.5, "cannot measure a degenerate angle")
    return math.atan2(axis.dot(old.cross(new)), old.dot(new))


def sample(bpy, scene, original):
    from mathutils import Vector

    body_x, body_y = Vector((1, 0, 0)), Vector((0, 1, 0))
    starts = {}
    results = {case: [] for case in CASES}
    for frame in range(START, END + 1):
        scene.frame_set(frame)
        depgraph = bpy.context.evaluated_depsgraph_get()
        for case, (_, _, side) in CASES.items():
            arm_local_pivot = Vector((-side * OFFSET_X, 0.0, 0.0))
            arm, anchor, joint = (scene.objects[f"{case}-{suffix}"] for suffix in ("arm", "anchor", "joint"))
            base = original["cases"][case]
            arm_matrix = arm.evaluated_get(depgraph).matrix_world.copy()
            anchor_matrix = anchor.evaluated_get(depgraph).matrix_world.copy()
            axis = Vector(base["axisWorld"]).normalized()
            arm_x, arm_y = (arm_matrix.to_3x3() @ local for local in (body_x, body_y))
            pivot = Vector(base["jointMatrix"][12:15])
            rotation = arm_matrix.to_quaternion()
            if case not in starts:
                check(all(abs(left - right) < 1e-5 for left, right in
                          zip(column_major(arm_matrix), base["authoredArmMatrix"])),
                      f"{case}: frame 1 must start at the authored arm pose")
                starts[case] = (arm_matrix, anchor_matrix, arm_x)
            initial_arm, initial_anchor, initial_arm_x = starts[case]
            arm_q_initial = initial_arm.to_quaternion()
            arc = 2.0 * math.acos(min(1.0, abs(arm_q_initial.dot(rotation))))
            check(column_major(anchor_matrix) == column_major(initial_anchor), f"{case}: passive anchor moved")
            for obj in (arm, anchor, joint):
                check(authored(obj) == base["authored"][obj.name],
                      f"{case}: simulation mutated {obj.name}'s authored channels")
            results[case].append(dict(
                frame=frame, armMatrix=column_major(arm_matrix),
                angleRad=signed_about_axis(initial_arm_x, arm_x, axis), rotationArcRad=arc,
                pivotError=(arm_matrix @ arm_local_pivot - pivot).length,
                centerAxialDrift=abs((arm_matrix.translation - initial_arm.translation).dot(axis)),
                centerDisplacement=(arm_matrix.translation - initial_arm.translation).length,
                axisAlignment=arm_y.normalized().dot(axis),
            ))
    return results


def validate_motion(traces):
    summary = {}
    for case, rows in traces.items():
        check([row["frame"] for row in rows] == list(range(START, END + 1)), f"{case}: incomplete frame trace")
        data = dict(peakPivotError=max(row["pivotError"] for row in rows),
                    peakCenterAxialDrift=max(row["centerAxialDrift"] for row in rows),
                    peakCenterDisplacement=max(row["centerDisplacement"] for row in rows),
                    peakRotationArcRad=max(row["rotationArcRad"] for row in rows),
                    minAxisAlignment=min(row["axisAlignment"] for row in rows),
                    minAngleRad=min(row["angleRad"] for row in rows),
                    maxAngleRad=max(row["angleRad"] for row in rows),
                    lastAngleRad=rows[-1]["angleRad"],
                    selectedFrameAnglesRad={str(frame): rows[frame - START]["angleRad"]
                                            for frame in (1, 6, 12, 24, 48, 72)})
        check(data["peakPivotError"] < .02 and data["peakCenterAxialDrift"] < .005
              and data["minAxisAlignment"] > .999, f"{case}: joint pivot or local axis not constrained: {data}")
        summary[case] = data
    fixed, free, positive, negative = (
        summary[case] for case in ("fixed", "free_hinge", "limited_hinge_positive", "limited_hinge_negative")
    )
    check(fixed["peakRotationArcRad"] < .005 and fixed["peakCenterDisplacement"] < .005,
          f"FIXED failed to keep its initial relative pose: {fixed}")
    check(free["maxAngleRad"] > 1.0 and free["peakCenterDisplacement"] > 1.0,
          f"unlimited HINGE did not respond to off-center gravity: {free}")
    for control in (positive, negative):
        check(control["peakCenterDisplacement"] > .25, f"limited hinge did not move: {control}")
    # Native angular-Z constraint settings describe the target pair's relative angle.
    # With anchor in object1 and moving arm in object2, the observed world-axis arm
    # angle has the opposite sign from the native limit for this particular fixture.
    check(abs(positive["maxAngleRad"] + LIMITS[0]) < .035 and abs(negative["minAngleRad"] + LIMITS[1]) < .035,
          f"limited hinges did not reach their distinct native bounds: {positive} {negative}")
    check(positive["minAngleRad"] >= -.05 and negative["maxAngleRad"] <= .05,
          f"opposite off-center loads did not produce the expected directions: {positive} {negative}")
    check(free["maxAngleRad"] - positive["maxAngleRad"] > .60, "limited and unlimited hinges not distinguished")
    return summary


def native_child(mode, blend, output):
    import bpy

    if mode == "create":
        scene = create_fixture(bpy, blend)
    else:
        check(mode == "reopen", "unknown child mode")
        check("FINISHED" in bpy.ops.wm.open_mainfile(filepath=str(blend), use_scripts=False), "fixture readback failed")
        scene = bpy.context.scene
    check(scene.frame_current == START, "save must start before simulation")
    saved_bytes, saved_stat = blend.read_bytes(), stat_signature(blend)
    state = snapshot(bpy, scene)
    traces = sample(bpy, scene, state)
    check(blend.read_bytes() == saved_bytes and stat_signature(blend) == saved_stat,
          "simulation or open changed fixture bytes or metadata")
    meta = dict(version=bpy.app.version_string, build=bpy.app.build_hash.decode("ascii", "replace"))
    with output.open("x", encoding="utf-8") as handle:
        json.dump(dict(blender=meta, structure=state, traces=traces, summary=validate_motion(traces)),
                  handle, allow_nan=False)


def run(blender, output, require_target):
    script = Path(__file__).resolve()
    command_prefix = [blender, "--background", "--factory-startup", "--disable-autoexec", "--threads", "2",
                      "--python-exit-code", "1", "--python", str(script), "--"]
    with tempfile.TemporaryDirectory(prefix="phy02-joint-probe-") as top:
        root = Path(top)
        blend = root / "trusted-synthetic.blend"
        original_bytes = original_stat = None
        results = []
        for mode in ("create", "reopen"):
            child_output = root / f"{mode}.json"
            result = subprocess.run(
                [*command_prefix, "--child", mode, str(blend), str(child_output)],
                check=False, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120,
            )
            if result.returncode or not child_output.is_file():
                raise RuntimeError(f"Blender {mode} failed ({result.returncode}):\n{result.stdout}")
            results.append(json.loads(child_output.read_text(encoding="utf-8")))
            if mode == "create":
                original_bytes, original_stat = blend.read_bytes(), stat_signature(blend)
            else:
                check(blend.read_bytes() == original_bytes and stat_signature(blend) == original_stat,
                      "fixture changed between native processes")
        check(not list(root.glob("*.blend[0-9]*")), "unexpected Blender backup file")
        before, after = results
        check(before["blender"] == after["blender"], "reopen used a different build")
        check(before["structure"] == after["structure"], "native settings/references changed on reopen")
        deltas = {}
        for case in CASES:
            deltas[case] = max(abs(left - right)
                               for a, b in zip(before["traces"][case], after["traces"][case])
                               for left, right in zip(a["armMatrix"], b["armMatrix"]))
        check(max(deltas.values()) < 1e-5, f"native evaluated matrices changed after reopening: {deltas}")
        meta = after["blender"]
        verified = (meta["version"], meta["build"]) == TARGET
        check(not require_target or verified, f"locked Blender {TARGET} required but ran {meta}")
        record = dict(
            schema="phy02-native-joint-probe-v1", status="native-fixture-pass",
            blender=meta, targetBlender=dict(version=TARGET[0], build=TARGET[1]), targetBuildVerified=verified,
            nativeProcesses=2, frameRange=[START, END], fixtureBytes=len(original_bytes),
            fixtureUnchanged=True, reopenedNativeSettingsMatch=True, maxReopenMatrixElementDelta=deltas,
            limitConvention=dict(rnaRadians=list(LIMITS), measuredArmRadians=[-LIMITS[1], -LIMITS[0]],
                                 scope="measured in this object1-passive, object2-active fixture only"),
            **{key: after[key] for key in ("structure", "summary", "traces")},
        )
    if output:
        with output.open("x", encoding="utf-8") as handle:
            json.dump(record, handle, indent=2, allow_nan=False)
            handle.write("\n")
    print(json.dumps({key: record[key] for key in record if key not in {"structure", "traces"}},
                     indent=2, allow_nan=False))


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    if argv[:1] == ["--child"]:
        check(len(argv) == 4, "incorrect Blender child arguments")
        native_child(argv[1], Path(argv[2]), Path(argv[3]))
    else:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--blender", default="blender", help="trusted Blender executable (defaults to PATH)")
        parser.add_argument("--output", type=Path, help="optional unused filename for complete JSON evidence")
        parser.add_argument("--require-target-build", action="store_true")
        options = parser.parse_args(argv)
        binary = shutil.which(options.blender)
        check(binary is not None, f"Blender unavailable: {options.blender}")
        run(binary, options.output, options.require_target_build)
