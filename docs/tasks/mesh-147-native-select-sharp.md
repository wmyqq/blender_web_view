# MESH-147 · Native Select Sharp Edges

- Issue: [#510](https://github.com/wmyqq/blender_web_view/issues/510)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native: Blender4.3.2 `bpy.ops.mesh.edges_select_sharp`.
- Scope: isolated `server/modules/mesh-147/` leaf; no CORE/App/server wiring.

Contract: exact `{"sharpness": <radians>}` with finite angle in [0, π].
The adapter clears selection, switches to Edge mode, invokes native
`edges_select_sharp`, and returns selected edge IDs. Blender may propagate
selection to connected vertices/faces; that native side effect is reported,
not reconstructed. Invalid/hidden/modifier/custom-normal/shape-key/oversized
requests are rejected before writes. Counts, coordinates, topology, UV,
material, hidden state, and existing sharp flags remain unchanged.
