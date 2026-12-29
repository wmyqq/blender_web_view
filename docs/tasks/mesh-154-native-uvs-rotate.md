# MESH-154 · Native UVs Rotate

- Issue: #526
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Native source: Blender 4.3.2 bpy.ops.mesh.uvs_rotate.
- Scope: isolated leaf under server/modules/mesh-154; UV data only, with no shared worker, HTTP route, menu, or App.vue wiring.

## Contract

The adapter accepts exactly face_ids and use_ccw. face_ids is a unique, explicit, visible face selection on a single-user local mesh with an active UV layer. It enters native face-select Edit Mode and invokes bpy.ops.mesh.uvs_rotate once. Blender owns the UV loop rotation; no custom UV rewrite is substituted.

Hidden elements, active viewport modifiers, custom split normals, shape keys, shared datablocks, non-finite or coincident coordinates, non-finite UV values, stale IDs, and unsupported context are rejected before Edit Mode.

After execution the adapter asserts exact topology and coordinate identity, unchanged UV-layer names and active-layer identity, unchanged material slots and hidden state, and finite UV data. The independent Blender oracle performs the same native call from an independent .blend copy and compares the complete reopened state, including topology, UV layers, materials, selection, and hidden state.

## De-duplication

UV-16 provides generic UV G/R/S transforms. It does not expose Blender's native per-face uvs_rotate loop-order operation. No existing module, Issue, PR, or branch contained this operator at main=95f1250.

## Evidence

Blender 4.3.2 native oracle parity, invalid/no-write guards, .blend save/reopen, py_compile, node --check, App sanity, and Vite build. No performance claim is made.

- Full Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
