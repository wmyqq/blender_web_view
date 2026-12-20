import bpy,sys
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
def box(name,center,extents):
    x,y,z=extents
    mesh=bpy.data.meshes.new(name+' mesh')
    mesh.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj);obj.location=center
    return obj
base=box('Lower plate',(-.25,0,.75),(2,1.3,.25))
box('Upper plate',(-.7,.1,2.75),(1.1,.7,.25))
hidden=box('Hidden plate',(-.7,.1,4.75),(1.1,.7,.25));hidden.hide_set(True);hidden.hide_viewport=True
base.select_set(True);bpy.context.view_layer.objects.active=base
scene.cursor.location=(.9,1.5,.4)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--')+1])
