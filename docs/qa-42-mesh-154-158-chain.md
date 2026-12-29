# QA-42 · Native UV Rotate → Skin CustomData Add chain

- Issue: [#607](https://github.com/wmyqq/blender_web_view/issues/607)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `dc24b982740c4846a31626d49596a0ee03d8ee50`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through:

1. `MESH-154` native `bpy.ops.mesh.uvs_rotate`, `face_ids=[0]`, `use_ccw=true`.
2. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`,
   `vertex_ids=[0,1,2]` on the rotated mesh.

The expected target counts stay `8/12/6/24`; skin rows are `0 → 0 → 8`.
UV Rotate changes active UV data; Skin Add then creates one skin layer while
preserving the rotated UV and all geometry/material state.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material/skin identity, active
and secondary UV data, seams, hidden/selection state, custom-normal absence,
and unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale face or vertex IDs fail
before writing. The target test is `test/modules/qa-42/integration.test.mjs`.
