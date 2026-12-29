# MESH-130 · Native Select Less

- Issue: [#476](https://github.com/wmyqq/blender_web_view/issues/476)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_less`.
- Scope: isolated leaf under `server/modules/mesh-130/`; no shared worker, HTTP route, menu, or App.vue wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[0,1],"use_face_step":false}
```

`mode` is one of vertex/edge/face, IDs are unique visible seeds, and
`use_face_step` is a strict boolean. Empty, stale, duplicate, hidden or
modifier-backed requests are rejected without source writes. Blender's native
operator runs on a scratch copy; geometry counts and hidden-element rules are
verified before only the resulting selection state is copied back. Native
Select Less may legitimately clear all seeds at a boundary, so an empty
selection is a valid result.

## Evidence target

Native Blender4.3.2 vertex/edge/face contraction, `use_face_step`, invalid/hidden/
modifier guards, source-byte preservation, `.blend` save/reopen, py_compile,
node-check, and Vite/App sanity. Performance is out of scope.
