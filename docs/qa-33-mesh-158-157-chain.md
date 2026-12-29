# QA-33 · Native Skin CustomData Add → Merge Normals chain

- Issue: [#589](https://github.com/wmyqq/blender_web_view/issues/589)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `9547fdfe47291764ef1ee3e668082d2182548d15`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`, with
   `vertex_ids=[0, 1, 2]`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals`, with `mode="f"` and
   `ids=[0]` on the unchanged target mesh.

The expected target counts remain `8/12/6/24` throughout. Skin Add must create
exactly one skin custom-data layer without changing geometry or other mesh
attributes. Merge Normals must preserve that complete skin layer and all other
state while creating custom normals.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material identity, skin data,
seams, hidden/selection state, custom-normal presence, and unrelated-object
state. It checks source `.blend` bytes remain unchanged, outputs survive
save/reopen, and invalid/duplicate vertex or face IDs fail before writing. The
target test is `test/modules/qa-33/integration.test.mjs`.
