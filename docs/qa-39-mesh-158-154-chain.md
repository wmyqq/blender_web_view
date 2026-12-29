# QA-39 · Native Skin CustomData Add → UV Rotate chain

- Issue: [#601](https://github.com/wmyqq/blender_web_view/issues/601)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `c4205934d8d72e453beb0a6a3f9ece266f5ea7fb`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`, with
   `vertex_ids=[0, 1, 2]`.
2. `MESH-154` native `bpy.ops.mesh.uvs_rotate`, with `face_ids=[0]` and
   `use_ccw=true` on the skin-bearing mesh.

The expected target counts stay `8/12/6/24` and skin rows stay `0 → 8 → 8`.
Skin Add creates the layer without other writes; UV Rotate then changes only
active UV data while preserving skin and all non-UV attributes.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material/skin identity, active
and secondary UV data, seams, hidden/selection state, custom-normal absence,
and unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale vertex or face IDs fail
before writing. The target test is `test/modules/qa-39/integration.test.mjs`.
