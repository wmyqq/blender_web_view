# MESH-138 · Native Hide Selected

- Issue: [#492](https://github.com/wmyqq/blender_web_view/issues/492)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.hide`.
- Scope: isolated leaf under `server/modules/mesh-138/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[0],"unselected":false}
```

`mode` is vertex (`v`), edge (`e`), or face (`f`); `ids` is a unique visible
selection in that domain and may be empty; and `unselected` is a strict boolean
passed to Blender's native Hide Selected operator. Native propagation of hidden
flags and selection clearing across connected domains is preserved and copied
back exactly; geometry and topology are never copied.

Malformed, duplicate, stale, hidden, or invalid-domain requests are rejected
without source writes. Active modifiers, custom normals, shape keys, and
oversized meshes are also rejected. Hidden and selection state are checked
against native readback before commit.

## Evidence target

Native Blender4.3.2 v/e/f Hide Selected with unselected false/true,
deterministic hidden/selection readback, invalid/hidden/modifier guards,
source geometry/topology preservation, `.blend` save/reopen, `py_compile`,
`node --check`, and Vite/App sanity.
