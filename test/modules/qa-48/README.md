# QA-48 · MESH-158 → MESH-150 chain

Test-only coverage for the unique `MESH-158 Skin CustomData Add → MESH-150 Delete EDGE_FACE` lifecycle on Blender 4.3.2. The fixture carries two UV layers, two material slots, a seam on a surviving edge, and an unrelated triangle object.

1. MESH-158 adds one Skin CustomData layer to explicit vertices `[0, 1, 2]`.
2. MESH-150 removes the selected face with native `bpy.ops.mesh.delete(type="EDGE_FACE")`, including its four boundary edges and five affected faces on the cube fixture.
3. The test compares the adapter chain with a direct Blender-native oracle by coordinate/face-corner identity, not unstable element indices.

Expected counts are `8/12/6/24 → 8/8/1/4`; Skin remains one layer with eight rows and the seeded radii/root flags. UV layers, materials, seam, coordinates, hidden/selection state, unrelated object, source bytes, save/reopen, and stale/invalid zero-write are checked. No production adapter or shared CORE file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
