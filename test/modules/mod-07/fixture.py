import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
obj = bpy.context.active_object
obj.name = "Subdivision Workpiece"
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
