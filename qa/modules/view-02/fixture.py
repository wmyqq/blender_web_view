"""Synthetic depth-picking fixture: two offset quads and an unrelated occluder."""
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

def make(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj

# Looking down +Z toward XY, the small face and its lower-left edge
# are entirely behind the larger face, but have distinct source ids.
cage = make("Depth_Cage",
    [(-2,-1.5,1), (2,-1.5,1), (2,1.5,1), (-2,1.5,1),
     (-1.3,-.7,0), (.1,-.7,0), (.1,.7,0), (-1.3,.7,0)],
    [(0,1,2,3), (4,5,6,7)])
# Separate mesh flush in XY with the upper right of the editable surface.
make("Other_Occluder", [(.6,.1,2), (1.7,.1,2), (1.7,1.1,2), (.6,1.1,2)], [(0,1,2,3)])
args=sys.argv[sys.argv.index("--") + 1:]
if "mirror" in args or "applied" in args:
    bpy.data.objects.remove(bpy.data.objects["Other_Occluder"],do_unlink=True)
    bpy.data.objects.remove(cage,do_unlink=True)
    # Offset half-cage leaves an empty gap across the mirror plane.
    cage=make("Mirror_Source",[(.35,-1,0),(1.55,-1,0),(1.55,.9,0),(.35,.9,0),
         (-2.25,-1.45,0),(2.25,1.45,0)],[(0,1,2,3)])
    mirror=cage.modifiers.new("Native_Mirror","MIRROR")
    mirror.show_viewport=True
    mirror.show_in_editmode=True
    mirror.show_on_cage=False
    if "applied" in args:
        cage.select_set(True)
        bpy.context.view_layer.objects.active=cage
        assert bpy.ops.object.modifier_apply(modifier=mirror.name)=={'FINISHED'}
elif "context" in args:
    blocker=bpy.data.objects["Other_Occluder"]
    bpy.data.objects.remove(blocker,do_unlink=True)
    bpy.data.objects.remove(cage,do_unlink=True)
    cage=make("Edit_Cage",[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[(0,1,2,3)])
    make("Other_Occluder",[(-1.4,-1.4,1),(.4,-1.4,1),(.4,.48,1),(-1.4,.48,1)],[(0,1,2,3)])
elif "silhouette" in args:
    bpy.data.objects.remove(cage, do_unlink=True)
    bpy.data.objects.remove(bpy.data.objects["Other_Occluder"], do_unlink=True)
    # Looking down +Z: at y=.45 a loose point just under the right
    # half-plane must be rejected; at y=-.45 another just outside is visible.
    cage = make("Silhouette_Cage",
        [(0,-1.5,1),(2,-1.5,1),(2,1.5,1),(0,1.5,1),
         (.06,.45,0),(-.06,-.45,0)], [(0,1,2,3)])
cage.select_set(True)
bpy.context.view_layer.objects.active = cage
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--") + 1])
