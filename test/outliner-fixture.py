import bpy,sys
scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def collection(n):
    c=bpy.data.collections.new(n)
    scene.collection.children.link(c)
    return c
left,middle,right=map(collection,["01 Left","02 Middle","03 Right"])
def box(name,x,group):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,0,0))
    o=bpy.context.object
    o.name=name
    for c in list(o.users_collection):c.objects.unlink(o)
    group.objects.link(o)
    return o
a=box("A Span Start",-2,left)
b=box("B Shared Row",-1,left)
right.objects.link(b)
d=box("C Middle Skip",0,middle)
z=box("D Span End",1,right)
e=box("E Extra",2,right)
d.hide_set(False)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=a
a.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
