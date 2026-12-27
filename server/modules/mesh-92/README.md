# MESH-92 native Convex Hull

Uses Blender's native `bpy.ops.mesh.convex_hull` in a disposable scene with fixed conservative options (`delete_unused`, `use_existing_faces`, no holes, joined triangles; no UV/material rewriting). The admitted subset requires every visible vertex of a local editable mesh to be explicitly selected, no active modifiers, custom split normals or shape keys. Native output must be bounded to triangles/quads and editor limits before BMesh transfer back to the existing datablock.
