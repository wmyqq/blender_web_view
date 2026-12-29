# MESH-133 · Native Select Mirror

- Issue: [#482](https://github.com/wmyqq/blender_web_view/issues/482)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_mirror`.
- Scope: isolated leaf under `server/modules/mesh-133/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[0],"axis":["X"],"extend":false}
```

`mode` is vertex (`v`), edge (`e`), or face (`f`); `ids` is a non-empty,
unique selection in that domain; `axis` contains one to three distinct values
from `X`, `Y`, and `Z`; and `extend` is a strict boolean. Blender's native
operator runs on an isolated scratch copy, with the last supplied ID retained
as active selection history for deterministic context.

Malformed, duplicate, stale, hidden, or invalid-axis requests are rejected
without source writes. Active modifiers, custom normals, shape keys, and
oversized meshes are also rejected. Native output is checked for topology and
hidden-element invariants before only the requested domain's selection state is
copied back.

## Evidence target

Native Blender4.3.2 vertex/edge/face mirror selection for every axis subset and
both extend values, deterministic repeat, invalid/hidden/modifier guards,
source-byte preservation, `.blend` save/reopen, `py_compile`, `node --check`,
and Vite/App sanity.
