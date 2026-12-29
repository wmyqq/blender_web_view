# MESH-135 · Native Select Previous Element

- Issue: [#486](https://github.com/wmyqq/blender_web_view/issues/486)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_prev_item`.
- Scope: isolated leaf under `server/modules/mesh-135/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[5,6]}
```

`mode` is vertex (`v`), edge (`e`), or face (`f`); `ids` is a non-empty,
unique selection in that domain; and the final ID becomes Blender's active
selection-history seed. Blender's native Select Previous Element may
legitimately return the unchanged selection when no topology pair is available,
so the adapter does not emulate or require a contraction.

Malformed, duplicate, stale, hidden, or wrong-domain requests are rejected
without source writes. Active modifiers, custom normals, shape keys, and
oversized meshes are also rejected. Native output is checked for topology and
hidden-element invariants before only the requested domain's selection state is
copied back.

## Evidence target

Native Blender4.3.2 vertex/edge/face selection walks, pair-based selection
history, legitimate native no-op, deterministic repeat, invalid/hidden/modifier
guards, source-byte preservation, `.blend` save/reopen, `py_compile`,
`node --check`, and Vite/App sanity.
