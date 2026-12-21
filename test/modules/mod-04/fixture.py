import bpy
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_plane_add(size=4)
o=bpy.context.object
o.name="Solidify Plane"
a=o.modifiers.new("Keep Array","ARRAY")
a.count=3
a.show_viewport=False
a.show_render=False
if "with-existing" in sys.argv:
    other=o.modifiers.new("Keep Solidify","SOLIDIFY")
    other.thickness=.125
    other.show_viewport=False
    other.show_render=False
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
