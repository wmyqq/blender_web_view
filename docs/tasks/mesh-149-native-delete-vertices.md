# MESH-149 · Native Delete Selected Vertices (VERT)

- Issue: [#514](https://github.com/wmyqq/blender_web_view/issues/514)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.delete(type="VERT")`.
- Scope: isolated leaf under `server/modules/mesh-149/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

`{"vertex_ids":[0]}` accepts a unique non-empty list of visible, unhidden vertex IDs. Malformed/stale/hidden selections, active viewport modifiers, custom normals, shape keys, non-finite/coincident coordinates, and oversized meshes are rejected before Edit Mode. The adapter invokes native VERT deletion only; Blender removes selected vertices and incident edges/faces/loops. Since Blender compacts vertex indices, post-operation topology and attributes are compared by stable coordinate keys. No scratch reconstruction or custom attribute migration is performed.

## De-duplication

Distinct from MESH-08 Dissolve Vertices, MESH-145 ONLY_FACE, and MESH-148 EDGE. Does not touch shared CORE files or collaborator MESH-120–123.

## Evidence

Blender 4.3.2 native guards, valid vertex deletion, count/topology/UV/material readback, .blend save/reopen, py_compile, node --check, App sanity, and Vite build.
