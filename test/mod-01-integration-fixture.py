import bpy
import sys
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Mirror Cage")
mesh.from_pydata([(.0005,0,1),(1,0,1),(1,0,-1),(.0005,0,-1)],[],[(0,3,2,1)])
obj=bpy.data.objects.new("Mirror Cage",mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
mod=obj.modifiers.new("Mirror","MIRROR")
mod.use_clip=True
mod.use_mirror_merge=False
mod.merge_threshold=.001
variant, dest = sys.argv[-2:]
if variant == "hidden":
    mod.show_viewport = False
elif variant == "singular":
    ref = bpy.data.objects.new("Singular Reference", None)
    bpy.context.collection.objects.link(ref)
    ref.scale.x = 0
    mod.mirror_object = ref
elif variant != "clip":
    raise ValueError(variant)
bpy.ops.wm.save_as_mainfile(filepath=dest)
