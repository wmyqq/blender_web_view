"""Asymmetric two-mesh fixture, no user files."""
from pathlib import Path
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
for name,location,scale in [
    ("LeftBox",(-1.1,0,0),(.45,.36,.63)),
    ("RightBox",(1.1,0,0),(.36,.62,.43)),
]:
    bpy.ops.mesh.primitive_cube_add(size=2,location=location)
    o=bpy.context.object
    o.name=name
    o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
# Deliberately pick LeftBox before export, with the original valid user
# perspective independent of the future temporary 4-up arrangement.
for o in bpy.context.scene.objects:
    o.select_set(o.name=="LeftBox")
bpy.context.view_layer.objects.active=bpy.data.objects["LeftBox"]
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            v=area.spaces.active.region_3d
            if v:
                v.view_location=(0,0,0)
                v.view_distance=8
                v.view_perspective="PERSP"
bpy.context.preferences.filepaths.save_version=0
dest=Path(sys.argv[sys.argv.index("--")+1]).resolve()
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
