# QA-81

Test-only lifecycle verification for MESH-158 Skin Add → MESH-118 native Dissolve Edges → MESH-159 Skin Clear. The fixture is the narrow MESH-118 contract: one visible interior edge shared by two adjacent triangles, no UV/color layers, and matching material/smooth state. It preserves coordinate-key topology/material/seam/vertex-group/Skin identity and an unrelated object.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-81/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
