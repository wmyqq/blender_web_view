# QA-85

Test-only lifecycle verification for MESH-158 Skin Add → MESH-109 native UV Seam mark/clear → MESH-159 Skin Clear. The fixture is a cube with material/seam/vertex-group metadata and an unrelated object. It verifies only the requested seam flag changes while topology and Skin state stay stable.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-85/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
