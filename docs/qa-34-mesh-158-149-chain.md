# QA-34 · Native Skin CustomData Add → Delete Vertices chain

- Issue: [#591](https://github.com/wmyqq/blender_web_view/issues/591)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `765e91e3d75c32c30e3169259676814c2e8b742f`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-158` native `bpy.ops.mesh.customdata_skin_add`, with
   `vertex_ids=[0, 1, 2]`.
2. `MESH-149` native `bpy.ops.mesh.delete(type="VERT")`, with
   `vertex_ids=[0]` on the skin-bearing mesh.

Skin Add must create exactly one skin custom-data layer without changing the
`8/12/6/24` topology or other attributes. Delete Vertices then produces
`7/9/3/12`, removes the selected vertex and incident elements, and preserves the
surviving skin rows by coordinate identity. No custom normals are introduced.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology/UV/material/skin identity, seams,
hidden/selection state, custom-normal absence, and unrelated-object state. It
checks source `.blend` bytes remain unchanged, outputs survive save/reopen, and
invalid/duplicate vertex IDs fail before writing. The target test is
`test/modules/qa-34/integration.test.mjs`.
