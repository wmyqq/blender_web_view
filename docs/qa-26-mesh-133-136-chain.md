# QA-26 · MESH-133 Select Mirror → MESH-136 Select Ungrouped

- Issue: [#575](https://github.com/wmyqq/blender_web_view/issues/575)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a 3×3 grid target with two UV
layers, two material slots, a seam, vertex group `G` containing vertices
`[0,1,2]`, and an unrelated triangle object.

1. MESH-133 receives vertex seed `[0]`, axis `X`, `extend:false` and returns
   mirrored vertex ID `[3]`.
2. That ID is passed to MESH-136 Select Ungrouped (`VERT`, `extend:false`).
   Since group `G` covers `[0,1,2]`, the expected ungrouped selection is
   `[3..15]`.

Both operations are selection-only. The test compares coordinate-key topology,
UV/material/seam/group/hidden state, counts, and unrelated object with an
independent native Blender 4.3.2 oracle after save/reopen. Source `.blend`
bytes remain unchanged. Invalid and duplicate Mirror seeds, plus invalid and
duplicate Ungrouped seeds after a valid first step, are rejected before
writing with frozen-state assertions.

## Evidence

- Counts remain `16/24/9/36`; selection handoff `[0] → [3] → [3..15]`.
- Two UV layers, materials, seam, vertex group, unrelated object, source bytes,
  save/reopen, and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-26/integration.test.mjs`.
