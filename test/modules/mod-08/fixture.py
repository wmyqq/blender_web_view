import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

def new(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    return ob

obj = new("Triangulate Workpiece",
          [(0,0,0),(3,0,0),(2,1,0),(0,2,0),(5,0,0),(7,0,0),(8,1,0),(6,2,0),(5,1,0)],
          [(0,1,2,3),(4,5,6,7,8)])
# 10,201 verts, 20,200 edges, 10,000 quads; 30,200 edges after triangulating.
n = 101
large = new("Triangulate Budget", [(x,y,0) for y in range(n) for x in range(n)],
            [(i,i+1,i+n+1,i+n) for i in range(n*n-n) if i % n != n-1])
large.location.x = 50
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
