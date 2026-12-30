# QA-80

Test-only lifecycle verification for MESH-158 Skin Add → MESH-119 native Dissolve Faces → MESH-159 Skin Clear. The fixture is the narrow MESH-119 contract: two adjacent visible triangles, no UV/color layers, and matching material/smooth state. It preserves coordinate-key topology/material/seam/group/Skin identity and an unrelated object.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-80/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
