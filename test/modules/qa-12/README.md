# QA-12 · MESH-144 → MESH-145 chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe for the merged native topology leaves:

1. Build a single closed four-edge boundary with two UV layers, two material slots, a seam, and an unrelated triangle object.
2. Run MESH-144 `apply_fill` on edge IDs `[0,1,2,3]`.
3. Run MESH-145 `apply_delete_faces` on created face `0`.
4. Verify topology, surviving UV/material face-corner state, geometry/edges/seam, unrelated-object identity, source no-write, save/reopen, and stale face rejection.

No production adapter or shared CORE wiring is modified.

Run:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-12/integration.test.mjs
```
