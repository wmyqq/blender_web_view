# MESH-148 · Native Delete Selected Edges (EDGE)

- Issue: [#512](https://github.com/wmyqq/blender_web_view/issues/512)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.delete(type="EDGE")`.
- Scope: isolated leaf under `server/modules/mesh-148/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

`{"edge_ids":[0]}` accepts a unique non-empty list of visible, unhidden mesh-edge IDs. Malformed/stale/hidden selections, active viewport modifiers, custom normals, shape keys, and oversized meshes are rejected before Edit Mode. The adapter selects only those edges and invokes native EDGE deletion; Blender removes selected edges and incident polygons/loops while vertices and unrelated edges remain. Surviving topology, coordinates, hidden state, UV corners, and material slots/indices are verified. No scratch reconstruction or custom attribute migration is performed.

## De-duplication

Distinct from MESH-145 ONLY_FACE, MESH-38 Delete Loose, and MESH-44 Delete Loop. Does not touch shared CORE files or collaborator MESH-120–123.

## Evidence

Blender 4.3.2 native guards, valid edge deletion, count/topology/UV/material readback, .blend save/reopen, py_compile, node --check, App sanity, and Vite build.
