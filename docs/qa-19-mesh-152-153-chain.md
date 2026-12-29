# QA-19 · MESH-152 Decimate → MESH-153 UVs Reverse

- Issue: [#561](https://github.com/wmyqq/blender_web_view/issues/561)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a UV sphere target with two UV
layers (`QA19_UV_Main`, `QA19_UV_Alt`), two material slots with alternating
face assignments, seams, and an unrelated triangle object.

1. MESH-152 selects all initial visible faces and invokes native
   `bpy.ops.mesh.decimate(ratio=0.5)`. The test records the topology change by
   coordinate identity, checks finite/non-coincident geometry, UV layer and
   material-slot identities, seam validity, hidden state, and unrelated-object
   stability.
2. MESH-153 then receives every explicit face ID that survived decimation and
   invokes native `bpy.ops.mesh.uvs_reverse`. The active UV layer must change;
   the secondary UV layer, coordinate-key topology, coordinates, materials,
   seams, and hidden state must remain stable.

An independent native Blender oracle performs both operations from an untouched
source copy. Adapter and oracle outputs are compared after save/reopen using
coordinate-key topology and face-corner UV/material identity, avoiding false
failures from index compaction. Source `.blend` bytes and the unrelated object
remain unchanged. An invalid pre-decimate face ID and a stale post-decimate UV
face ID are rejected before writing, with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts: `86/180/96/360` → `44/107/65/214` after Decimate; UV Reverse
  preserves the latter counts.
- Both UV layers, active-layer identity, materials, seams, unrelated object,
  source bytes, save/reopen, and invalid/stale zero-write checks are covered in
  `test/modules/qa-19/integration.test.mjs`.
