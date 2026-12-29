# MESH-150 · Native Delete Edge & Faces (`EDGE_FACE`)

- Issue: [#516](https://github.com/wmyqq/blender_web_view/issues/516)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.delete(type="EDGE_FACE")`.
- Scope: isolated leaf under `server/modules/mesh-150/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

`{"face_ids":[0]}` selects only those faces in face-select mode and calls native EDGE_FACE. Blender automatically includes each selected face's boundary edges, removing those boundary edges and every face incident to them. This is intentionally **not** ONLY_FACE and **not** EDGE. For cube face 0, Blender4.3.2 changes 8V/12E/6F/24L to 8V/8E/1F/4L. Vertices/coordinates remain; surviving topology, UV corners, materials, and hidden state are verified. No topology reconstruction or attribute migration is performed.

Malformed/stale/hidden selections, active viewport modifiers, custom normals, shape keys, non-finite/coincident coordinates, and oversized meshes are rejected before Edit Mode.

## De-duplication

FACE matches MESH-145 ONLY_FACE and EDGE_FACE with edge selection matches MESH-148 EDGE; this leaf is restricted to face_ids + native EDGE_FACE. It does not touch shared CORE files or collaborator MESH-120–123.

## Evidence

Blender4.3.2 native guards, valid EDGE_FACE deletion, count/topology/UV/material readback, .blend save/reopen, py_compile, node --check, App sanity, and Vite build.
