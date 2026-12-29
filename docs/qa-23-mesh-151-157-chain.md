# QA-23 · MESH-151 Limited Dissolve → MESH-157 Merge Normals

- Issue: [#569](https://github.com/wmyqq/blender_web_view/issues/569)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a 3×3 grid target with two UV
layers (`QA23_UV_Main`, `QA23_UV_Alt`), two material slots with per-face
assignments, a seam, and an unrelated triangle object.

1. MESH-151 selects all nine faces and invokes native
   `bpy.ops.mesh.dissolve_limited` with `angle_degrees=180`,
   `use_dissolve_boundaries=false`, and `delimit=["NORMAL"]`. The expected
   topology is `16/24/9/36 → 4/4/1/4`, with coordinate-key geometry, UV
   layers/data, materials, seam, hidden state, and unrelated object checked.
2. MESH-157 receives the remaining face ID `[0]` in face mode and invokes
   native `bpy.ops.mesh.merge_normals`. Custom normals must be created while
   topology, coordinates, UV layers/data, materials, seam, hidden state, and
   unrelated object remain identity-stable.

An independent native Blender oracle performs both operations from an untouched
source copy. Adapter and oracle outputs are compared after save/reopen using
coordinate-key topology/UV/material/seam/selection/hidden/custom-normal
identity. Source `.blend` bytes remain unchanged. Invalid and duplicate
Limited Dissolve seeds, plus invalid and duplicate Merge Normals seeds after a
valid first step, are rejected before writing with frozen-state assertions.

## Evidence

- Blender 4.3.2 chain and independent native oracle agree.
- Counts: `16/24/9/36` → `4/4/1/4` after dissolve and remain `4/4/1/4`
  after Merge Normals; `mesh.has_custom_normals=true`.
- Two UV layers, materials, seam, unrelated object, source bytes, save/reopen,
  and invalid/duplicate/stale zero-write checks are covered in
  `test/modules/qa-23/integration.test.mjs`.
