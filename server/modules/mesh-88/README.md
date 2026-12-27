# MESH-88 native Offset Edge Loops

Uses Blender's native `bpy.ops.mesh.offset_edge_loops` on an isolated temporary scene; no geometric approximation. The admitted subset is a visible local editable source with no active modifiers, custom split normals or shape keys, all source faces quads, one to 64 explicit visible edge seeds, and Blender's boolean `use_cap_endpoint` option. Native output must remain bounded to triangles/quads/pentagons and editor limits before BMesh transfer back to the existing source datablock.
