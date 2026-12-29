# MESH-146 · Native Sort Elements

- Issue: [#508](https://github.com/wmyqq/blender_web_view/issues/508)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native: Blender 4.3.2 `bpy.ops.mesh.sort_elements`.
- Scope: isolated `server/modules/mesh-146/` leaf; no CORE/App/server wiring.

Contract: exactly one domain (`VERT`, `EDGE`, or `FACE`) and only native
`REVERSE`, `RANDOMIZE`, `SELECTED`, or `MATERIAL` types; view-dependent sorts
are excluded. IDs are unique, visible, bounded. Native Sort Elements is called
directly, with guards before write and canonical count/coordinate/topology,
UV/material, hidden, and selection-count verification. VERT+REVERSE verifies
selected coordinate order reversal.
