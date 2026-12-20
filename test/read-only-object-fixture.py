import bpy,sys
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0))
mesh=bpy.context.object
mesh.name="Protected Mesh"
bpy.ops.object.camera_add(location=(-2,-4,3))
cam=bpy.context.object
cam.name="Inspection Camera"
cam.data.lens=64
cam.data.shift_x=.14
bpy.context.scene.camera=cam
bpy.ops.object.light_add(type="AREA",location=(2,0,2))
light=bpy.context.object
light.name="Inspection Area"
light.data.energy=350
light.data.size=2.3
bpy.ops.object.empty_add(type="ARROWS",location=(3,0,0))
empty=bpy.context.object
empty.name="Inspection Empty"
empty.empty_display_size=.85
bpy.ops.object.select_all(action="DESELECT")
cam.select_set(True)
bpy.context.view_layer.objects.active=cam
args=sys.argv[sys.argv.index("--")+1:]
if "--no-mesh" in args:
    bpy.data.objects.remove(mesh,do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=args[0])
