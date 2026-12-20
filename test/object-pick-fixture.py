import bpy,sys
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def box(name,where,scale=(1,1,1)):
    bpy.ops.mesh.primitive_cube_add(size=2,location=where)
    o=bpy.context.object
    o.name=name
    o.scale=scale
    return o
rear=box("Rear wide block",(0,1.5,0),(1.65,.45,1))
front=box("Front narrow block",(0,-1.5,0),(.65,.35,.72))
other=box("Separate block",(3,0,0),(.5,.5,.5))
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=rear
rear.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
