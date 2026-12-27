# MESH-85 restricted Edge Slide

This is an isolated candidate only. Blender's modal `bpy.ops.transform.edge_slide` depends on a `VIEW_3D` region and is not available in the headless worker. The candidate therefore exposes a conservative, auditable subset rather than pretending to support modal edge slide:

- object must be a visible, selectable, local editable original mesh;
- exactly one visible boundary edge, with exactly one linked convex planar quad;
- `mode: "e"`, one source edge ID, and `0 < factor < 1`;
- both endpoints interpolate toward the opposite edge in face winding order;
- topology, face winding, UVs, custom attributes and all non-selected coordinates must remain unchanged;
- custom split normals, shape keys, hidden elements, interior edges, non-quads, non-planar/concave/degenerate faces, invalid factor and over-budget meshes reject before write.

The signed/interior multi-edge modal behavior remains explicitly unsupported. Receipt:
`{mode:"e", edge, vertices:[a,b], from:[[...],[...]], to:[[...],[...]], factor, faces:[face], selected:[edge]}`.
