# QA-20 · MESH-137 Select All → MESH-138 Hide Selected

- Issue: [#563](https://github.com/wmyqq/blender_web_view/issues/563)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a cube target in face mode with
two UV layers (`QA20_UV_Main`, `QA20_UV_Alt`), two material slots with
per-face assignments, a seam, and an unrelated triangle object.

1. MESH-137 receives face mode, empty `ids`, and native action `SELECT`. The
   resulting face ID list must be `[0, 1, 2, 3, 4, 5]`; only face selection is
   copied back, while counts, coordinate-key topology, UV/material data, seam,
   hidden state, and the unrelated object remain unchanged.
2. MESH-138 receives those returned face IDs with `unselected=false` and calls
   native Hide Selected. Blender's face selection propagates hidden state to
   all 8 vertices, 12 edges, and 6 faces. Counts, coordinates, UV layers/data,
   materials, seam, and unrelated object remain unchanged; selection is empty
   after hiding.

An independent native Blender oracle performs Select All (FACE/SELECT) and Hide
Selected from an untouched source copy. Adapter and oracle outputs are compared
after save/reopen using coordinate-key topology/UV/material/seam/selection/
hidden identity. Source `.blend` bytes remain unchanged. Invalid and duplicate
Select All seeds, plus invalid and duplicate Hide seeds after a valid selection,
are rejected before writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts remain `8/12/6/24`; hidden propagation is `8V/12E/6F`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-20/integration.test.mjs`.
