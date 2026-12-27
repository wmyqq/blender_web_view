# Use the original author's native multi-pair fixture, preserve its mesh
# and attributes; isolate only its scene membership for actual browser QA.
import bpy,sys
target=bpy.data.objects['01_many_pairs']
for ob in list(bpy.data.objects):
    if ob!=target:bpy.data.objects.remove(ob,do_unlink=True)
target.select_set(True);bpy.context.view_layer.objects.active=target
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=10
            area.spaces.active.region_3d.view_location=target.matrix_world @ target.data.vertices[4].co
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
