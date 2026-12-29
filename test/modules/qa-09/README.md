# QA-09 · MESH-141 → MESH-156 chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

This is a test-only integration probe. It imports the already merged leaf adapters without changing them:

1. Build a 5×3 open quad strip with two UV layers, an explicit UV seam, two material slots, and an unrelated triangle object.
2. Run `mesh-141/native_edge_ring.py` with edge seed 5.
3. Pass the returned explicit seed to `mesh-156/native_subdivide_edgering.py` with two PATH cuts.
4. Verify topology growth, selected seed/generated edges, UV/material face-corner identity, seam propagation, source no-write, unrelated-object identity, save/reopen, and an out-of-range stale seed rejection.

Both adapters finish in Object mode, so persistent BMesh active-edge history is not transferred between calls. The test records this as an integration prerequisite and intentionally does not modify either adapter or shared CORE.

Run:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-09/integration.test.mjs
```
