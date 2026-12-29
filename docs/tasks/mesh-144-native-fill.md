# MESH-144 · Native Fill 单闭合边界环

- Issue: [#504](https://github.com/wmyqq/blender_web_view/issues/504)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.fill`.
- Scope: isolated leaf under `server/modules/mesh-144/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

```json
{"edge_ids":[0,1,2,3]}
```

`edge_ids` is a unique non-empty list describing exactly one connected cycle:
every selected vertex has degree 2, selected edges have no linked faces, and the
mesh has no existing faces. The adapter rejects hidden/stale/branched/disconnected
selection, active viewport modifiers, custom normals, shape keys, and oversized
meshes before entering Edit Mode. It then selects only the ring, invokes the
single native `bpy.ops.mesh.fill`, and verifies that original vertices, edges,
coordinates, hidden state, UV-layer names, and material slots remain unchanged;
only the native faces/loops are added.

No scratch reconstruction or custom attribute migration is performed.

## Evidence

Blender4.3.2 guards, valid ring fill, count/geometry readback, `.blend`
save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
