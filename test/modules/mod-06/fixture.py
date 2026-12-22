import sys
import bpy

file, mode = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
if mode == "wide":
    cubes = []
    for i in range(5):
        bpy.ops.mesh.primitive_cube_add(location=(0, 3*i, 0))
        cubes.append(bpy.context.active_object)
    for cube in cubes:
        cube.select_set(True)
    bpy.ops.object.join()
else:
    bpy.ops.mesh.primitive_cube_add()
o = bpy.context.active_object
o.name = "Array Workpiece"
o.scale.x = 2
bpy.ops.wm.save_as_mainfile(filepath=file)
