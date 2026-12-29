# QA-13 · MESH-147 → MESH-148 chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe:

1. Build a folded two-face component plus a flat quad component, UV layers/materials/seam, and an unrelated triangle.
2. Run MESH-147 `apply_select_sharp` at sharpness `0.5`.
3. Pass its selected edge IDs to MESH-148 `apply_delete_edges`.
4. Verify sharp selection, removed edge/incident faces, surviving UV/material/geometry, unrelated-object identity, source no-write, reopen, and invalid edge rejection.

No production adapter or shared CORE wiring is modified.
