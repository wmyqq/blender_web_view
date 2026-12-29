# QA-40 · Native UV Reverse → Merge Normals chain

- Issue: [#603](https://github.com/wmyqq/blender_web_view/issues/603)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `e8a40173063e32480a939b39e2a04f38a6053a53`

## Chain

The fixture is a 3×3 quad grid with two UV layers, two material slots, a seam,
explicit selection/hidden state, and an unrelated triangle object. The target is
sent through the existing isolated leaf adapters in this order:

1. `MESH-153` native `bpy.ops.mesh.uvs_reverse`, with `face_ids=[0,2]`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals`, with `mode="f"` and
   `ids=[0]` on the UV-reversed mesh.

The expected target counts stay `16/24/9/36`. UV Reverse changes active UV data
while preserving topology, secondary UV, material and seam state; Merge Normals
then creates custom normals without changing that reversed UV or any other
attribute.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material identity, active and
secondary UV data, seams, hidden/selection state, custom-normal presence, and
unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale face IDs fail before
writing. The target test is `test/modules/qa-40/integration.test.mjs`.
