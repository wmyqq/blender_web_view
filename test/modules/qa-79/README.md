# QA-79

Test-only lifecycle verification for MESH-158 Skin Add → MESH-141 headless Edge Ring (`loop_multi_select(ring=true)`) → MESH-159 Skin Clear. The fixture explicitly seeds active BMesh edge history on a 4×4 grid and preserves UV/material/seam/unrelated-object identity. Native edge/face selection side effects are reported independently because headless contexts can differ; topology and attributes must match.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-79/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
