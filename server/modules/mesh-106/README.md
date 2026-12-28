# MESH-106 Native Fill Grid

Uses Blender 4.3.2 `bpy.ops.mesh.fill_grid` on a disposable scene. This is
separate from the existing BMesh `grid_fill` operation. The accepted subset is
one visible editable mesh, one complete visible boundary loop, and bounded
triangle/quad native output.
