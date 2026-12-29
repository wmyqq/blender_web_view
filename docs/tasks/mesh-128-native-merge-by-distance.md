# MESH-128 · Native Merge by Distance

- Issue: [#472](https://github.com/wmyqq/blender_web_view/issues/472)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.remove_doubles` (Edit Mode “Merge by Distance”).
- Scope: an isolated leaf under `server/modules/mesh-128/` with independent native fixture tests. No shared worker, HTTP route, menu, or App.vue wiring is included.

## Contract

The adapter accepts one visible/selectable local mesh object in Object mode and exactly:

```json
{"mode":"v","ids":[0],"threshold":0.001,"use_unselected":false,"use_sharp_edge_from_normals":false}
```

The vertex IDs must be unique, visible, and bounded; the threshold is finite and in Blender’s native 0–50 range; both native switches are strict booleans. Active viewport modifiers, custom normals, shape keys, hidden selections, stale IDs, malformed payloads, and over-budget meshes are rejected without writing the source mesh. Blender’s operator runs only on a scratch scene/mesh copy. Counts and UV/attribute layout are checked before copyback.

## Evidence target

The fixture covers valid merging, `use_unselected`, invalid/stale/hidden/modifier guards, source byte preservation, native `.blend` save/reopen, `py_compile`, `node --check`, and Vite/App sanity. Performance is intentionally out of scope.
