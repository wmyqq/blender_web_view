# QA-17 · MESH-146 Sort Elements → MESH-149 Delete Vertices

- Issue: [#557](https://github.com/wmyqq/blender_web_view/issues/557)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The fixture is a portable Blender 4.3.2 `.blend` containing a cube target with
`QA17_UV_Main` and `QA17_UV_Alt`, two material slots with per-face assignments,
an edge seam, and a separate unrelated triangle object.

1. MESH-146 runs native `bpy.ops.mesh.sort_elements` with the supported
   `VERT + REVERSE` contract and explicit IDs `[0, 1, 2]`. The test records the
   selected coordinate sequence before and after sorting, requiring the latter
to be the exact reverse while counts, coordinate set, coordinate-key topology,
UV layers/data, material slots/assignments, seam, hidden state, and unrelated
object remain unchanged.
2. MESH-149 then receives post-sort vertex ID `[0]`. Its deleted coordinate is
   captured from the post-sort ordered array before invoking native
   `bpy.ops.mesh.delete(type="VERT")`. The test compares all topology and
   attributes by coordinate identity, not compacted Blender indices, and
   verifies the selected coordinate and every incident edge/face/loop are
   removed while the remaining UV/material/seam state is preserved.

An independent native Blender oracle performs the same Sort Elements and Delete
Vertices calls from an untouched source copy. The adapter chain output is
compared with the oracle after save/reopen; the source `.blend` bytes and the
unrelated object remain unchanged. Invalid sort IDs and stale post-sort delete
IDs are rejected before writing, with a frozen-state assertion for each.

## Evidence

- Blender 4.3.2 adapter chain and independent native oracle agree.
- Expected cube counts: `8/12/6/24` before and after sort, then
  `7/9/3/12` after deleting the post-sort vertex ID `0`.
- Coordinate-key topology/UV/material/selection/hidden comparison avoids false
  failures from Blender's vertex-index compaction.
- Source bytes, unrelated object, save/reopen, and invalid/stale zero-write
  checks are included in `test/modules/qa-17/integration.test.mjs`.
