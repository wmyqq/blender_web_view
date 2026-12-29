# QA-22 · MESH-129 Select More → MESH-130 Select Less

- Issue: [#567](https://github.com/wmyqq/blender_web_view/issues/567)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a 3×3 grid target in vertex mode
with two UV layers (`QA22_UV_Main`, `QA22_UV_Alt`), two material slots with
per-face assignments, a seam, and an unrelated triangle object.

1. MESH-129 receives vertex seed `[0]` and `use_face_step=false`. Native Select
   More must return vertex IDs `[0, 1, 4]` without changing counts, coordinate-key
   topology, UV/material data, seam, hidden state, or unrelated object.
2. MESH-130 receives those returned IDs explicitly and uses the same
   `use_face_step=false`. Native Select Less must return `[0]`, preserving the
   same selection-only invariants.

An independent native Blender oracle performs both operations from an untouched
source copy and normalizes non-vertex selection state to the adapters' explicit
vertex-only copyback contract. Adapter and oracle outputs are compared after
save/reopen using coordinate-key topology/UV/material/seam/selection/hidden
identity. Source `.blend` bytes remain unchanged. Invalid and duplicate Select
More seeds, plus invalid and duplicate Select Less seeds after a valid first
step, are rejected before writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts remain `16/24/9/36`; selection handoff is
  `[0] → [0,1,4] → [0]`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-22/integration.test.mjs`.
