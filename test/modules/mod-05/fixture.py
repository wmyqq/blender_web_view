import bpy
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
obj = bpy.context.object
obj.name = "Bevel Workpiece"
if "mixed" in sys.argv:
    percent = obj.modifiers.new("Keep Percent", "BEVEL")
    percent.offset_type = "PERCENT"
    percent.width_pct = 12
    percent.show_viewport = False
    percent.show_render = False
    offset = obj.modifiers.new("Visible Offset", "BEVEL")
    offset.width = .2
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
