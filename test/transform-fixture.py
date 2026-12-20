# Synthetic edit-transform target with authored nonuniform object scale.
import bpy,math,sys
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
mesh=bpy.data.meshes.new("Asymmetric test mesh")
mesh.from_pydata([(0,0,0),(2,0,0),(2,1,0),(0,1,0),(0,0,1)],[],[(0,1,2,3),(0,4,1)])
target=bpy.data.objects.new("Transform Target",mesh)
bpy.context.scene.collection.objects.link(target)
target.location=(4,-1,2)
target.rotation_euler.z=math.pi/2
target.scale=(2,.5,1)
bpy.context.view_layer.objects.active=target
target.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--")+1])
