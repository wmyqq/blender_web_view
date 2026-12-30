# QA-58 fixture

Isolated Blender 4.3.2 integration test for `MESH-158 Skin Add → MESH-147 Select Sharp Edges → MESH-159 Skin Clear`.

The fixture explicitly resets the Skin Add selection before MESH-147 because that adapter's contract requires an empty pre-selection.

Run from repository root: `QA_TMPDIR=/dev/shm BLENDER_BIN=blender node --test test/modules/qa-58/integration.test.mjs`.
