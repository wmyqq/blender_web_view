# MESH-131 · Native Select Random

- Issue: [#478](https://github.com/wmyqq/blender_web_view/issues/478)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_random`.
- Scope: isolated leaf under `server/modules/mesh-131/`; no shared worker, HTTP route, menu, or App.vue wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[],"ratio":0.5,"seed":17,"action":"SELECT"}
```

`mode` is one of vertex/edge/face; IDs define the initial selection and may be
empty; `ratio` is finite in 0–1; `seed` is a non-negative 32-bit integer; and
Blender 4.3.2's native action is `SELECT` or `DESELECT` (no `INVERT` enum).
Malformed, duplicate, stale, hidden or modifier-backed requests are rejected
without source writes. Blender's native operator runs on a scratch copy;
topology and hidden-element rules are verified before only the selection state
is copied back.

## Evidence target

Native Blender4.3.2 vertex/edge/face random selection, both native actions,
repeatable seed, invalid/hidden/modifier guards, source-byte preservation,
`.blend` save/reopen, py_compile, node-check, and Vite/App sanity.
