# QA-10 · MESH-138 → MESH-139 visibility chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe for the merged native visibility leaves:

1. Build a cube with two UV layers, a marked/discontinuous UV seam, two material slots, and an unrelated triangle object.
2. Run MESH-138 `apply_hide` on vertex seed `0` with `unselected=false`.
3. Run MESH-139 `apply_reveal` once with `select=false` and once with `select=true`.
4. Verify hidden propagation/clear, selection semantics, structural UV/material/seam identity, unrelated-object identity, source no-write, save/reopen, and repeat/stale Reveal rejection.

Both calls run in Object mode by contract; no production adapter or shared CORE wiring is changed.

Run:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-10/integration.test.mjs
```
