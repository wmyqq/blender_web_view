# QA-43 · Native Skin CustomData Clear → Merge Normals chain

- Issue: [#609](https://github.com/wmyqq/blender_web_view/issues/609)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `b174edeb50e0ea7fcba754935bdaa4f22ea3677b`

## Chain

The fixture seeds one Skin CustomData layer through native Skin Add, has two UV
layers, two material slots, a seam, explicit selection/hidden state, and an
unrelated triangle object. The target is sent through:

1. `MESH-159` native `bpy.ops.mesh.customdata_skin_clear`, `vertex_ids=[0,1,2]`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals`, `mode="f"`, `ids=[0]`.

Counts remain `8/12/6/24`; skin layers are `1→0→0`, and custom normals are
`false→false→true`. Clear removes only Skin CustomData; Merge Normals creates
normals without changing cleared skin or other state.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender4.3.2 native
oracle, comparing coordinate-key topology/UV/material/skin identity, active and
secondary UV data, seams, hidden/selection state, custom-normal presence and
unrelated-object state. It checks source `.blend` bytes, save/reopen, and
invalid/duplicate/stale IDs zero-write. Target:
`test/modules/qa-43/integration.test.mjs`.
