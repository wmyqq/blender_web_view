# QA-32 · Native Delete Vertices → Merge Normals chain

- Issue: [#587](https://github.com/wmyqq/blender_web_view/issues/587)
- Scope: test-only integration contract; no production adapter or shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `52fff0a25e5b863ccec2d7503c721d0a4430a7c2`

## Chain

The fixture is a cube with two UV layers, two material slots, a seam, explicit
selection/hidden state, and an unrelated triangle object. The target is sent
through the existing isolated leaf adapters in this order:

1. `MESH-149` native `bpy.ops.mesh.delete(type="VERT")`, with `vertex_ids=[0]`.
2. `MESH-157` native `bpy.ops.mesh.merge_normals("EXEC_DEFAULT")`, with
   `mode="f"` and `ids=[0]` on the post-delete mesh.

The expected target counts are `8/12/6/24 → 7/9/3/12 → 7/9/3/12`.
Delete Vertices removes the selected vertex and all incident edges/faces; Merge
Normals must preserve the resulting geometry, UV layers/data, material slots and
indices, and create the custom-normal layer without changing topology.

## Evidence and gates

The fixture runs both the adapter chain and an independent Blender 4.3.2 native
oracle, then compares coordinate-key topology, UV face-corner data, materials,
seams, hidden/selection state, and custom-normal presence. It also checks that
the unrelated object is unchanged, the source `.blend` bytes remain unchanged,
outputs survive save/reopen, and invalid/duplicate vertex or face IDs fail with
zero writes. The target test is `test/modules/qa-32/integration.test.mjs`.
