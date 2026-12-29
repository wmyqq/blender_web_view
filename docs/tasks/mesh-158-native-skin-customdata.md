# MESH-158 Native Skin CustomData Add

- Issue: #534
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: isolated Blender 4.3.2 `bpy.ops.mesh.customdata_skin_add` leaf adapter.

## Native contract

Blender 4.3.2 exposes no user parameters for `customdata_skin_add`; the adapter
accepts a non-empty explicit `vertex_ids` list, establishes that vertex
selection in Edit Mode, then invokes only the native operator. Shared meshes,
modifiers, custom normals, shape keys, hidden/non-finite/coincident geometry,
stale/duplicate/empty IDs, or an existing skin layer fail before writing.

The native result must add exactly one complete `mesh.skin_vertices` layer. The
adapter requires geometry/topology, UV names/active layer/values, material
slots/indices, and hidden states to remain identity-stable. No replacement
geometry is built.

## De-duplication

Fresh main `1c3702c4734f14a64bfb285f752c9e717c3d6767` had no skin custom-data
module, Issue, open PR, or branch. MESH-20 edits vertex groups, not Mesh Skin
CustomData. The leaf does not touch MESH-120–123 or shared CORE/App/server
wiring.

## Evidence

The fixture creates a cube with two UV layers and two materials, compares the
adapter with an independent native oracle after save/reopen, and verifies
invalid, hidden, and existing-layer inputs are no-write. The Node test is 1/1;
repository checks also run `py_compile`, `node --check`, Vite build, App source
sanity, and `git diff --check`.
