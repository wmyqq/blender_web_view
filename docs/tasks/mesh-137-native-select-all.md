# MESH-137 · Native Select All

- Issue: [#490](https://github.com/wmyqq/blender_web_view/issues/490)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_all`.
- Scope: isolated leaf under `server/modules/mesh-137/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[],"action":"SELECT"}
```

`mode` is vertex (`v`), edge (`e`), or face (`f`); `ids` is a unique visible
selection in that domain and may be empty; and `action` is one of Blender's
native `TOGGLE`, `SELECT`, `DESELECT`, or `INVERT` values. The scratch
selection is reconstructed before the native operation, preserving the action's
selection semantics without exposing source data to the operator.

Malformed, duplicate, stale, hidden, or invalid-action requests are rejected
without source writes. Active modifiers, custom normals, shape keys, and
oversized meshes are also rejected. Native output is checked for topology and
hidden-element invariants before only the requested domain's selection state is
copied back.

## Evidence target

Native Blender4.3.2 v/e/f Select All action matrix, empty/seeded selection,
deterministic repeat, invalid/hidden/modifier guards, source-byte preservation,
`.blend` save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
