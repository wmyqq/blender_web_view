# MESH-132 · Native Select Axis

- Issue: [#480](https://github.com/wmyqq/blender_web_view/issues/480)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_axis`.
- Scope: isolated leaf under `server/modules/mesh-132/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[0],"orientation":"GLOBAL","sign":"POS","axis":"X"}
```

Blender 4.3.2's native operator is a vertex-domain operation in headless
context, so `mode` is deliberately restricted to `v`; edge/face requests are
rejected before any write rather than emulated. `ids` must be a non-empty,
unique, visible vertex selection; the last ID is used as Blender's deterministic
active seed. `orientation` is one of `GLOBAL`, `LOCAL`, `NORMAL`, `GIMBAL`,
`VIEW`, `CURSOR`, or `PARENT`; `sign` is `POS`, `NEG`, or `ALIGN`; and `axis`
is `X`, `Y`, or `Z`.

Malformed, duplicate, stale, hidden or non-vertex requests are rejected without
source writes. Active modifiers, custom normals, shape keys, and over-budget
meshes are also rejected. Blender's native operator runs on a scratch copy;
topology and hidden-element invariants are verified before only vertex
selection is copied back.

## Evidence target

Native Blender4.3.2 combinations across all orientations/signs/axes, repeated
request determinism, invalid/hidden/modifier guards, source-byte preservation,
`.blend` save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
