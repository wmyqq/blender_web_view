# MESH-145 · Native Delete Selected Faces (`ONLY_FACE`)

- Issue: [#506](https://github.com/wmyqq/blender_web_view/issues/506)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.delete(type="ONLY_FACE")`.
- Scope: isolated leaf under `server/modules/mesh-145/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

```json
{"face_ids":[0]}
```

`face_ids` is a unique non-empty list of visible, unhidden polygon IDs. The
adapter rejects malformed/stale/hidden selections, active viewport modifiers,
custom normals, shape keys, and oversized meshes before entering Edit Mode. It
then selects only those faces and calls the single native `ONLY_FACE` delete
mode. Vertices and edges remain untouched; selected faces and their loops are
removed. Surviving geometry, coordinates, hidden state, UV corner values,
and material slots/indices are verified after the operation.

No scratch reconstruction or custom attribute migration is performed.

## Evidence

Blender4.3.2 guards, valid face deletion, count/topology/UV/material readback,
`.blend` save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
