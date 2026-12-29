# QA-14 · MESH-153 → MESH-154 UV chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe:

1. Build a quad grid with active/secondary UV layers, a seam, material slots, and an unrelated object.
2. Run MESH-153 `apply_uvs_reverse` on faces `[0,2]`.
3. Run MESH-154 `apply_uvs_rotate` (`use_ccw=true`) on the same faces.
4. Verify active UV sequential changes, secondary UV stability, layers/active layer/material/seam/geometry/unrelated object, source no-write, reopen, and invalid seed rejection.

No production adapter or shared CORE wiring is modified.
