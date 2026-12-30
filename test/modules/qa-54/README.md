# QA-54 · MESH-158 → MESH-155 chain

Test-only coverage for the unique `MESH-158 Skin CustomData Add → MESH-155 Faces Mirror UV` lifecycle on Blender 4.3.2. The fixture carries two UV layers, asymmetric selected-face UV corners, materials, a seam, and an unrelated triangle object.

1. MESH-158 adds one Skin CustomData layer to explicit vertices `[0, 1, 2]`.
2. MESH-155 invokes native `bpy.ops.mesh.faces_mirror_uv` on faces `[0,2]` with `POSITIVE` direction and precision `4`.
3. The test compares the adapter chain with a direct Blender-native oracle; a legal native no-op is recorded rather than reported as a UV change.

Expected counts are stable at `8/12/6/24`; Skin remains one layer with eight rows and the seeded radius/root/loose values. UV layer/data validity, materials, seam, coordinates, hidden/selection state, unrelated object, source bytes, save/reopen, and stale/invalid zero-write are checked. No production adapter or shared CORE file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
