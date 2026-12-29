# MESH-143 · Native Flip Quad Tessellation

- Issue: [#502](https://github.com/wmyqq/blender_web_view/issues/502)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.flip_quad_tessellation`.
- Scope: isolated leaf under `server/modules/mesh-143/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

```json
{"ids":[0]}
```

`ids` is a unique non-empty list of visible selected quad faces. The adapter
validates before entering Edit Mode, then calls the single native operator
without reconstructing the mesh or migrating custom attributes. It verifies
that selected quad winding changes, V/E/F/loop counts and coordinates stay
unchanged, and per-face/per-vertex UV mapping, material, and hidden fingerprints remain equivalent (native loop-order rotation is expected).

Malformed, duplicate, stale, hidden, non-quad, modifier, custom-normal,
shape-key, and oversized requests are rejected without source writes.

## Evidence target

Native Blender4.3.2 selected face seeds 0/1, deterministic winding readback,
UV/material preservation, invalid/hidden/non-quad/modifier guards, `.blend`
save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
