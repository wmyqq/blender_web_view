# QA-55 · MESH-158 → MESH-156 → MESH-159 chain

Test-only coverage for Skin CustomData across topology creation and cleanup:

1. Add Skin on vertices `[0,1,2]`.
2. Subdivide edge ring seed `[0]` with one PATH/SMOOTH cut (`8/12/6/24 → 12/20/10/40`, Skin rows `8 → 12`).
3. Clear the Skin layer (`rows 12 → 0`) without changing the 12-vertex topology.

The test saves/reopens both post-subdivide and post-clear states, compares native oracle parity, checks UV/material/seam/hidden/selection/unrelated identity and rejects invalid/stale IDs with zero writes.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
