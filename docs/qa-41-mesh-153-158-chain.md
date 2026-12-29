# QA-41 · Native UV Reverse → Skin CustomData Add chain

- Issue: [#605](https://github.com/wmyqq/blender_web_view/issues/605)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `2ff743ac3043ee1fba1f98ef91a011596bffd0f4`

## Chain

The fixture is a 3×3 quad grid with two UV layers, two material slots, a seam,
explicit selection/hidden state, and an unrelated triangle object. The target is
sent through:

1. `MESH-153` native `bpy.ops.mesh.uvs_reverse`, `face_ids=[0,2]`.
2. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`,
   `vertex_ids=[0,1,2]` on the reversed mesh.

The expected target counts stay `16/24/9/36`; skin rows are `0 → 0 → 16`.
UV Reverse changes active UV data; Skin Add then creates one skin layer while
preserving the reversed UV and all geometry/material state.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material/skin identity, active
and secondary UV data, seams, hidden/selection state, custom-normal absence,
and unrelated-object state. It checks source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate/stale face or vertex IDs fail
before writing. The target test is `test/modules/qa-41/integration.test.mjs`.
