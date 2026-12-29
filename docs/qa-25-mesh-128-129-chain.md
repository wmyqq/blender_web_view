# QA-25 · MESH-128 Merge by Distance → MESH-129 Select More

- Issue: [#573](https://github.com/wmyqq/blender_web_view/issues/573)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a duplicate-vertex quad target
(`5V/5E/1F/4L`) with two UV layers, material slots, a seam, and an unrelated
triangle object.

1. MESH-128 merges explicit vertex IDs `[0,4]` at threshold `0.001`, producing
   `4V/4E/1F/4L` and returning selected vertex ID `[3]`.
2. That post-merge ID is passed to MESH-129 Select More (`VERT`,
   `use_face_step=false`), producing selected IDs `[0,2,3]` while preserving
   the merged topology and attributes.

An independent native Blender oracle performs both operations from an untouched
source copy. Adapter and oracle outputs are compared after save/reopen using
coordinate-key topology/UV/material/seam/selection/hidden identity. Source
`.blend` bytes remain unchanged. Invalid and duplicate Merge by Distance seeds,
plus invalid and duplicate Select More seeds after a valid first step, are
rejected before writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts: `5/5/1/4` → `4/4/1/4`; selection handoff `[3] → [0,2,3]`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-25/integration.test.mjs`.
