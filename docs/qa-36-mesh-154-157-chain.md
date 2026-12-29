# QA-36 · Native UV Rotate → Merge Normals chain

- Issue: [#595](https://github.com/wmyqq/blender_web_view/issues/595)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `f9d72cb4e2df221116e882c2d4d89757f5ee77f5`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-154` native `bpy.ops.mesh.uvs_rotate`, with `face_ids=[0]` and
   `use_ccw=true`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals`, with `mode="f"` and
   `ids=[0]` on the UV-rotated mesh.

The expected target counts stay `8/12/6/24`. UV Rotate changes only active UV
data; Merge Normals preserves that rotated UV and all other non-normal state
while creating custom normals without topology changes.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material identity, active and
secondary UV data, seams, hidden/selection state, custom-normal presence, and
unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale face IDs fail before
writing. The target test is `test/modules/qa-36/integration.test.mjs`.
