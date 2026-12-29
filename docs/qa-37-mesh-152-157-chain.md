# QA-37 · Native Decimate → Merge Normals chain

- Issue: [#597](https://github.com/wmyqq/blender_web_view/issues/597)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `746b626512503aa7c267231a6754723eeffc6568`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-152` native `bpy.ops.mesh.decimate`, with `face_ids=[0]` and
   `ratio=0.5`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals`, with `mode="f"` and
   `ids=[0]` on the post-decimate mesh.

The expected target counts are `8/12/6/24 → 5/8/5/16 → 5/8/5/16`.
Decimate changes topology while preserving valid UV/material data; Merge Normals
then creates custom normals without changing that topology or any other
attribute.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material identity, active and
secondary UV data, seams, hidden/selection state, custom-normal presence, and
unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale face IDs fail before
writing. The target test is `test/modules/qa-37/integration.test.mjs`.
