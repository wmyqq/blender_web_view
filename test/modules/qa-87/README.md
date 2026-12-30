# QA-87

Test-only lifecycle verification for MESH-158 Skin Add → MESH-101 native Screw → MESH-159 Skin Clear. The fixture is a complete two-vertex/one-edge profile with no UV/color/shape-key data. Screw generates a nonzero wire/face topology while preserving unique coordinates and Skin identity.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-87/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
