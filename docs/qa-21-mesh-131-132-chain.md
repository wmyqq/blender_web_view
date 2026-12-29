# QA-21 · MESH-131 Select Random → MESH-132 Select Axis

- Issue: [#565](https://github.com/wmyqq/blender_web_view/issues/565)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a cube target in vertex mode with
two UV layers (`QA21_UV_Main`, `QA21_UV_Alt`), two material slots with
per-face assignments, a seam, and an unrelated triangle object.

1. MESH-131 receives `VERT`, empty `ids`, `ratio=0.5`, `seed=7`, and native
   action `SELECT`. The deterministic result must select vertex IDs
   `[0, 1, 2, 6]` without changing topology, coordinates, UV/material data,
   seam, hidden state, or unrelated object.
2. MESH-132 receives those returned IDs explicitly and invokes native Select
   Axis with `GLOBAL/POS/X`. The result must select vertex IDs
   `[0, 1, 2, 4, 5, 6, 7]`; this is a selection-only handoff, so all counts,
   coordinate-key topology, UV layers/data, materials, seam, hidden state, and
   unrelated object remain stable.

An independent native Blender oracle performs both operations from an untouched
source copy, preserving the last random ID as Select Axis's active seed.
Adapter and oracle outputs are compared after save/reopen using coordinate-key
geometry/UV/material/seam/selection/hidden identity. Source `.blend` bytes
remain unchanged. Invalid and duplicate Select Random seeds, plus invalid and
duplicate Select Axis seeds after a valid first step, are rejected before
writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts remain `8/12/6/24`; selection handoff is
  `[0,1,2,6]` → `[0,1,2,4,5,6,7]`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-21/integration.test.mjs`.
