# MESH-90 native Fill Holes

Uses Blender's native `bpy.ops.mesh.fill_holes` in a disposable scene. This strict subset requires the source edge selection to equal all currently boundary edges, keeps the source datablock and attributes, and publishes only when native readback adds bounded faces without changing vertex/edge counts. Active modifiers, custom split normals, shape keys, hidden boundaries and ambiguous partial selections reject before write.
