# QA-24 · MESH-140 Select Linked Flat Faces → MESH-151 Limited Dissolve

- Issue: [#571](https://github.com/wmyqq/blender_web_view/issues/571)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a 3×3 grid target with two UV
layers (`QA24_UV_Main`, `QA24_UV_Alt`), two material slots, a seam, and an
unrelated triangle object.

1. MESH-140 receives face seed `[0]` and `sharpness=0.01`. Native Select
   Linked Flat Faces returns all face IDs `[0..8]` and selection-only state,
   preserving `16/24/9/36` topology and all attributes.
2. Those returned face IDs are passed explicitly to MESH-151 native Limited
   Dissolve (`angle=180`, `delimit=["NORMAL"]`), producing `4/4/1/4` while
   coordinate-key geometry, UV/material/seam/hidden state and unrelated object
   are checked.

An independent native Blender oracle performs both operations from an untouched
source copy. Adapter and oracle outputs are compared after save/reopen using
coordinate-key topology/UV/material/seam/selection/hidden identity. Source
`.blend` bytes remain unchanged. Invalid and duplicate Select Flat seeds, plus
invalid and duplicate Limited Dissolve seeds after a valid first step, are
rejected before writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Selected faces: `[0..8]`; counts `16/24/9/36` → `4/4/1/4`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-24/integration.test.mjs`.
