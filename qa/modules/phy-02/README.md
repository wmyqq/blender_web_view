# PHY-02: Native FIXED and HINGE acceptance

This independent probe builds synthetic rigid bodies with Blender's native operators, saves a disposable `.blend` **before** stepping, and runs the same 72 frames in two separate headless Blender processes. It tests native mechanism and persistence, not the web app or the constraint adapter's request validation. The adapter's separate acceptance tests belong in `test/modules/phy-02/`.

## Reproduce

From the repository root, with Python 3 and a trusted Blender executable (no extra modules):

```sh
python3 qa/modules/phy-02/native-joint-probe.py --blender /usr/bin/blender
# The optional output path must not already exist:
python3 qa/modules/phy-02/native-joint-probe.py --blender /usr/bin/blender --output ./phy02-native-result.json
```

Run with `--require-target-build` when specifically checking project baseline Blender **5.3.1 / 6dba84d904e6**. A different executable or build gives a nonzero result in this mode, not a target pass. Full JSON contains native constraint settings, target references, membership, authored and evaluated matrices, per-frame angles and residuals, and the observed and required build identifiers. The temporary fixture is deleted at exit; the JSON is only written on a successful run.

## Positive and negative controls

All four groups use 24 fps, gravity −9.81 along world Z, 12 substeps, 32 solver iterations, a passive anchor and an active elongated box with its center 1.5 Blender units from the joint. Groups are separated and constraint-pair collisions disabled; there is no floor or motor. Each Empty carrier is rotated so its **local +Z** is **world +Y**, rather than world +Z. The fixed and unlimited controls, and the first limited hinge, start with the arm on +X. The opposite limited control starts with the center on −X so gravity supplies reversed torque while the joint configuration is unchanged.

In real Blender **4.3.2** with build hash reported as `Unknown`, the signed right-hand arm angle around carrier +Z and joint errors were:

| Control | Signed minimum / maximum (rad) | Frame 72 (rad) | Max center movement (Blender units) | Max pivot residual (Blender units) |
|---|---:|---:|---:|---:|
| FIXED | 0 / ≈0 | ≈0 | 0 | 0 |
| HINGE, limits off | 0 / +3.057737 | +0.434865 | 2.997364 | 0.000421 |
| HINGE, positive load | 0 / +0.300149 | +0.299987 | 0.448956 | 0.000687 |
| HINGE, negative load | −0.450049 / 0 | −0.450025 | 0.670198 | 0.004836 |

Both enabled HINGE controls store the **same** native angular-Z bounds, `[-0.30, +0.45]` radians. With the passive anchor assigned to `object1` and the active arm to `object2`, the observed signed **arm** angle for this fixture is bounded near `[-0.45, +0.30]`. Preserve the native RNA angles at the backend boundary; don't assign those values directly to a world-angle display without defining the reference order, axis, and sign. The probe compares sampled trajectories and tolerates small solver errors, not theoretical perfectly rigid constraints.

All four passive anchors stayed stationary. Across all 288 arm samples (four × 72), the largest absolute matrix-element difference after a fresh reopen was **0**; the native object references, angular flags and bounds, and world memberships also matched. The initial arm pose and authored channels stayed unchanged, while the evaluated hinge angle moved in both directions across the cases. Reopen and stepping left source bytes, size, mode, inode, modification time, and change time unchanged; no backup file was created. Saving before stepping keeps persistence proof separate from a process-local simulation cache.

## Integration boundary

- For CORE integration, send the carrier pose and ordered, stable references to two distinct rigid bodies; resolve them within the active scene and actual `rigidbody_world.collection`, not by display name alone. A scene-visible but unregistered body is not adequate. Existing carrier membership in `rigidbody_world.constraints` is separate from scene membership.
- The module's native API is `read_constraint(carrier)` / `apply_constraint(bpy, carrier, settings)`. Pass Blender-native `use_limit_ang_z`, `limit_ang_z_lower`, `limit_ang_z_upper` as applicable to HINGE. FIXED has no angular limits in this adapter. Use independently verified adapter failure tests for invalid/missing refs and unchanged saved state; the direct probe intentionally doesn't call the adapter.
- This is not the locked 5.3.1 build, a slider/generic/spring test, a baked-cache/seek/playback implementation, a browser or timeline/UI validation, or a claim about the sign convention for a different axis, starting orientation, reference order, or Blender release.
