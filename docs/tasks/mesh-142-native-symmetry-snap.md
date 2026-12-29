# MESH-142 · Native Symmetry Snap

- Issue: [#500](https://github.com/wmyqq/blender_web_view/issues/500)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.symmetry_snap(...)`.
- Scope: isolated leaf under `server/modules/mesh-142/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

```json
{"ids":[0],"direction":"NEGATIVE_X","threshold":10.0,"factor":0.5,"use_center":true}
```

`ids` is a unique non-empty list of visible vertex seeds. `direction` is one of
Blender's six `NEGATIVE/POSITIVE_X/Y/Z` values; `threshold` is finite in
`[0,10]`, `factor` in `[0,1]`, and `use_center` is strict boolean. The adapter
runs native Symmetry Snap on a scratch vertex-edit mesh and copies only native
coordinates and vertex/edge/face selection flags back. Topology, face links, and
hidden flags never change.

Malformed, duplicate, stale, hidden, wrong-range, modifier, custom-normal,
shape-key, and oversized requests are rejected without source writes.

## Evidence target

Native Blender4.3.2 negative/positive X matrix, deterministic coordinate and
selection readback, invalid/hidden/modifier guards, source topology preservation,
`.blend` save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
