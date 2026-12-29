# QA-38 · Native Decimate → Skin CustomData Add chain

- Issue: [#599](https://github.com/wmyqq/blender_web_view/issues/599)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `bcfcd024976ab41292ed56fb96982842a61d1c1a`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-152` native `bpy.ops.mesh.decimate`, with `face_ids=[0]` and
   `ratio=0.5`.
2. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`, with post-decimate
   `vertex_ids=[0, 1, 2]`.

The expected target counts are `8/12/6/24 → 5/8/5/16 → 5/8/5/16` and skin
rows `0 → 0 → 5`. Decimate changes topology while preserving valid UV/material
data; Skin Add then creates one skin layer without changing the resulting
geometry or other attributes.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material/skin identity, seams,
hidden/selection state, custom-normal absence, and unrelated-object state. It
checks source `.blend` bytes remain unchanged, outputs survive save/reopen, and
invalid/duplicate/stale face or vertex IDs fail before writing. The target test
is `test/modules/qa-38/integration.test.mjs`.
