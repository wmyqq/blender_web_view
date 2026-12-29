# MESH-156 · Native Subdivide Edge Ring

- Issue: #530
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Native source: Blender 4.3.2 bpy.ops.mesh.subdivide_edgering.
- Scope: isolated leaf under server/modules/mesh-156; no shared worker, HTTP route, menu, or App.vue wiring.

## Contract

The adapter accepts one explicit edge seed plus number_cuts, interpolation, smoothness, profile_shape_factor, and profile_shape. It builds the native edge-ring context with loop_multi_select(ring=True), then invokes bpy.ops.mesh.subdivide_edgering once. Supported interpolation values are LINEAR, PATH, and SURFACE; profile values are SMOOTH, SPHERE, ROOT, INVERSE_SQUARE, SHARP, and LINEAR. The admitted safety range is number_cuts 1–100, smoothness 0–1, and profile_shape_factor -1–1.

Hidden elements, active viewport modifiers, custom split normals, shape keys, shared datablocks, non-finite or coincident coordinates, invalid/stale seed or parameters, and unsupported context are rejected before Edit Mode.

After native execution the adapter asserts finite non-coincident coordinates, non-decreasing topology counts, preservation of every original vertex coordinate, unchanged UV-layer and material-slot identities, valid finite UV/material data, and unchanged hidden state. The independent Blender oracle runs the same native ring-context setup from an independent .blend copy and compares the complete reopened state.

## De-duplication

MESH-45 and MESH-47 cover bpy.ops.mesh.subdivide for bare-wire/general subdivision. MESH-141 covers loop_multi_select(ring=True) selection only. This leaf is the distinct native subdivide_edgering operation and does not modify shared CORE.

## Evidence

Blender 4.3.2 native oracle parity, invalid/no-write guards, .blend save/reopen, py_compile, node --check, App sanity, and Vite build. No performance claim is made.

- Full Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
