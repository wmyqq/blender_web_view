# QA-18 · MESH-150 Delete EDGE_FACE → MESH-143 Flip Quad Tessellation

- Issue: [#559](https://github.com/wmyqq/blender_web_view/issues/559)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a cube target with two UV layers
(`QA18_UV_Main`, `QA18_UV_Alt`), two material slots with per-face assignments,
a seam on a surviving edge, and an unrelated triangle object.

1. MESH-150 selects face ID `0` and invokes native
   `bpy.ops.mesh.delete(type="EDGE_FACE")`. Blender removes the selected face,
   its boundary edges, and every face incident to those edges, leaving one
   quad (`8/8/1/4`). The test validates coordinate-key topology, UV layers,
   materials, seam identity, hidden state, and unrelated-object stability.
2. MESH-143 selects the remaining face ID `0` and invokes native
   `bpy.ops.mesh.flip_quad_tessellation`. The raw polygon vertex winding must
   change, while counts, coordinates, coordinate-key face identity, per-face
   and per-vertex UV mapping, materials, surviving seam, and hidden state stay
   unchanged. Selection readback is checked after native face flushing.

An independent native Blender oracle performs both operations from an untouched
source copy. Adapter and oracle outputs are compared after save/reopen using
coordinate-key topology and face-corner identity, avoiding false failures from
Blender's loop/index reordering. Source `.blend` bytes and the unrelated object
remain unchanged. Invalid EDGE_FACE IDs and stale post-delete Flip Quad IDs are
rejected before writing, with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts: `8/12/6/24` → `8/8/1/4` after EDGE_FACE, unchanged after Flip Quad.
- Face winding changes only at the remaining quad; UV layers/materials/seam are
  preserved by coordinate/face-corner identity.
- Source bytes, unrelated object, save/reopen, and invalid/stale zero-write
  checks are included in `test/modules/qa-18/integration.test.mjs`.
