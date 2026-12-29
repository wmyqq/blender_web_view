# QA-11 · MESH-142 → MESH-143 chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe for the merged native geometry leaves:

1. Build an asymmetric cube (vertex 0 x = -0.8) with two UV layers, a marked seam, two material slots, and an unrelated triangle.
2. Run MESH-142 `apply_symmetry_snap` on vertex seed 0 (`NEGATIVE_X`, threshold 10, factor .5, `use_center=true`).
3. Run MESH-143 `apply_flip_quad` on face 0.
4. Verify coordinate snap, selected-face winding change, UV/material/seam/topology identity, unrelated-object identity, source no-write, save/reopen, and invalid seed zero-write.

No production adapter or shared CORE wiring is modified.

Run:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-11/integration.test.mjs
```
