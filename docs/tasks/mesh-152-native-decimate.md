# MESH-152 · Native Decimate

- Issue: #522
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Native source: Blender 4.3.2 bpy.ops.mesh.decimate.
- Scope: isolated leaf under server/modules/mesh-152; no shared worker, HTTP route, menu, or App.vue wiring.

## Contract

The adapter accepts exactly an object with face_ids and ratio. face_ids is a unique, explicit, visible face selection on a single-user local mesh. ratio must be finite and satisfy 0 < ratio <= 1; ratio 1 is a checked no-op. The operator is invoked once on the native Edit Mode context. Blender owns the simplification topology; this leaf does not replace it with a custom BMesh algorithm.

Meshes with hidden elements, active viewport modifiers, custom split normals, shape keys, shared datablocks, non-finite or coincident coordinates, stale IDs, invalid parameters, or unsupported context are rejected before any write.

After native execution the adapter asserts finite non-coincident coordinates, non-increasing V/E/F/loop counts, unchanged UV layer identities, unchanged material-slot identities, valid UV data/material indices, and unchanged hidden state. The independent test oracle calls the same Blender operator from an independent .blend copy and compares the complete reopened state, including coordinate-key topology, UVs, materials, selection, and counts.

## De-duplication

The existing mod-12 planar_decimate_modifier configures a DECIMATE modifier with DISSOLVE mode. It is not an Edit Mode bpy.ops.mesh.decimate adapter. Existing MESH-84 beautify, MESH-83 vert_connect, MESH-86 unsubdivide, and limited-dissolve cards use different operations or contracts and are not duplicated here.

## Evidence

Blender 4.3.2 native oracle parity, invalid/no-write guards, .blend save/reopen, py_compile, node --check, App sanity, and Vite build. No performance claim is made.

- Full Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
