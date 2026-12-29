# MESH-140 · Native Select Linked Flat Faces

- Issue: [#496](https://github.com/wmyqq/blender_web_view/issues/496)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.faces_select_linked_flat(sharpness=...)`.
- Scope: isolated leaf under `server/modules/mesh-140/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"ids":[0],"sharpness":0.017453292519943295}
```

`ids` is a unique non-empty list of visible face seeds. `sharpness` is a
strict finite float in Blender's hard native range `0.00017453292093705386`
to `3.1415927410125732` radians. Native flat-linked face selection expands the
seed through linked faces and the resulting vertex/edge/face selection state is
copied back exactly; geometry, topology, and hidden flags are never copied.

Malformed, duplicate, stale, hidden, wrong-range, modifier, custom-normal,
shape-key, and oversized requests are rejected without source writes.

## Evidence target

Native Blender4.3.2 low/high sharpness matrix, deterministic selection readback,
invalid/hidden/modifier guards, source geometry/topology preservation, `.blend`
save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
