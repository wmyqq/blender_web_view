"""Generate an asymmetric scene and a deliberately rolled, off-origin viewport."""
import bpy, math, sys
from mathutils import Quaternion, Vector
arg=sys.argv[sys.argv.index("--")+1:]
ortho_preview=len(arg)>1 and arg[1]=="ortho"
bpy.ops.wm.read_factory_settings(use_empty=True)
def cube(name, location, scale):
    bpy.ops.mesh.primitive_cube_add(size=1,location=location)
    ob=bpy.context.object
    ob.name=name
    ob.scale=scale
    return ob
center=cube('Asymmetric Anchor',(1,2,1),(1.25,.9,1.1))
cube('Long X',(3.2,2,1),(2.5,.38,.38))
cube('Tall Z',(1,2,2.65),(.45,.42,1.6))
cube('Near minus Y',(1,.48,1),(.7,1.1,.65))
camdata=bpy.data.cameras.new("Authored lens")
camdata.lens=71
camdata.shift_x=.16
rig=bpy.data.objects.new("Offset scene camera",camdata)
bpy.context.collection.objects.link(rig)
rig.location=(7,-9,4)
rig.rotation_euler=(Vector((1,2,1))-rig.location).to_track_quat('-Z','Y').to_euler()
bpy.context.scene.camera=rig
if ortho_preview:
    c=bpy.data.cameras.new("Local Ortho Optics")
    c.type='ORTHO'; c.ortho_scale=7.6
    c.shift_x=-.12; c.shift_y=.09
    viewport_camera=bpy.data.objects.new("Local orthographic camera",c)
    bpy.context.collection.objects.link(viewport_camera)
    viewport_camera.location=(-6,-6,5)
    viewport_camera.rotation_euler=(Vector((1,2,1))-viewport_camera.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.objects.active=center
for ws in bpy.data.workspaces:
    for screen in ws.screens:
        for area in screen.areas:
            if area.type!="VIEW_3D": continue
            s=area.spaces.active; v=s.region_3d
            s.lens=58;s.clip_start=.2;s.clip_end=440
            v.view_location=(1,2,1)
            v.view_distance=8.25
            v.view_rotation=Quaternion((0,0,1),math.pi/2)
            if ortho_preview:
                s.use_local_camera=True; s.camera=viewport_camera; v.view_perspective='CAMERA'
            else:
                v.view_perspective='ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=arg[0])
