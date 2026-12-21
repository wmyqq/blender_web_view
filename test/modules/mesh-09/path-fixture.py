"""Generate the two-quad test mesh with different material slots and planar UV."""
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new("Path Strip")
mesh.from_pydata([(x,y,0) for y in range(2) for x in range(3)],[],[(0,1,4,3),(1,2,5,4)])
mesh.update()
for name in ("Left","Right"):
    mesh.materials.append(bpy.data.materials.new(name))
mesh.polygons[1].material_index=1
uv=mesh.uv_layers.new(name="Planar")
for loop in mesh.loops:
    x,y,_=mesh.vertices[loop.vertex_index].co
    uv.data[loop.index].uv=(x/2,y)
obj=bpy.data.objects.new("Path Strip",mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
