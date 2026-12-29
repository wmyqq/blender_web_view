# MESH-139 · Native Reveal Hidden

- Issue: [#494](https://github.com/wmyqq/blender_web_view/issues/494)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.reveal(select=...)`.
- Scope: isolated leaf under `server/modules/mesh-139/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"select":true}
```

`select` is a strict boolean passed to Blender's native Reveal Hidden operator.
Blender reveals all hidden vertices, edges, and faces in the edit mesh. Native
propagation of hidden flags and selection is preserved and copied back exactly;
geometry and topology are never copied.

Malformed requests, an empty hidden set, active modifiers, custom normals,
shape keys, and oversized meshes are rejected without source writes. Hidden and
selection state are checked against native readback before commit.

## Evidence target

Native Blender4.3.2 Reveal Hidden with `select` false/true, deterministic hidden
and selection readback, invalid/empty/modifier guards, source geometry/topology
preservation, `.blend` save/reopen, `py_compile`, `node --check`, and Vite/App
sanity.
