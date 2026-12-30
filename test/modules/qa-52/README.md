# QA-52 · MESH-158 → MESH-143 chain

Test-only coverage for the unique `MESH-158 Skin CustomData Add → MESH-143 Flip Quad Tessellation` lifecycle on Blender 4.3.2. The fixture carries two UV layers, two material slots, a seam, and an unrelated triangle object.

1. MESH-158 adds one Skin CustomData layer to explicit vertices `[0, 1, 2]`.
2. MESH-143 flips quad face `[0]` with native `bpy.ops.mesh.flip_quad_tessellation`.
3. The test compares the adapter chain with a direct Blender-native oracle by coordinate/face-corner identity and separately asserts the face-winding change.

Expected counts are stable at `8/12/6/24`; Skin remains one layer with eight rows and the seeded radius/root/loose values. UV layers, materials, seam, coordinates, hidden/selection state, unrelated object, source bytes, save/reopen, and stale/invalid zero-write are checked. No production adapter or shared CORE file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
