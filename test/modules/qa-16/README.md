# QA-16 · MESH-155 → MESH-154 UV chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe:

1. Build a quad grid with active/secondary UV layers, seam, material slots, selected faces, and unrelated object.
2. Run MESH-155 Faces Mirror UV (`POSITIVE`, precision 4).
3. Run MESH-154 UV Rotate (`use_ccw=true`) on the same faces.
4. Verify UV transforms, secondary layer stability, geometry/material/seam/unrelated object, source no-write, reopen, and invalid seed rejection.
