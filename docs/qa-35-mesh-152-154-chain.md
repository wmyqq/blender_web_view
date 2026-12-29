# QA-35 · Native Decimate → UV Rotate chain

- Issue: [#593](https://github.com/wmyqq/blender_web_view/issues/593)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `7b4481c076bfc57791b5d109a4d46ecd5937b0ef`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-152` native `bpy.ops.mesh.decimate`, with `face_ids=[0]` and
   `ratio=0.5`.
2. `MESH-154` native `bpy.ops.mesh.uvs_rotate`, with post-decimate
   `face_ids=[0]` and `use_ccw=true`.

The expected target counts are `8/12/6/24 → 5/8/5/16 → 5/8/5/16`.
Decimate changes topology while preserving valid UV layers/material slots;
UV Rotate changes only the active UV data on the selected post-decimate face,
leaving topology, coordinates, secondary UV layer, materials, seams and hidden
state stable.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material identity, active and
secondary UV data, seams, hidden/selection state, and unrelated-object state.
It checks source `.blend` bytes remain unchanged, outputs survive save/reopen,
and invalid/duplicate/stale face IDs fail before writing. The target test is
`test/modules/qa-35/integration.test.mjs`.
