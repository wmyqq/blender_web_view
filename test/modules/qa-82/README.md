# QA-82

Test-only lifecycle verification for MESH-158 Skin Add → MESH-117 native Make Edge/Face → MESH-159 Skin Clear. The fixture is a visible four-edge closed cycle with no faces before the operation, an explicit vertex group/seam and an unrelated object. It preserves coordinate-key topology/material/seam/vertex-group/Skin identity.

Run: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-82/integration.test.mjs`

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
