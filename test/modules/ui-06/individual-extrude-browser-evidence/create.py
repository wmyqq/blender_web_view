import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('Separate');m.from_pydata([(-4,-1,0),(-2,-1,0),(-2,1,0),(-4,1,0),(2,-1,0),(4,-1,0),(4,1,0),(2,1,0)],[],[(0,1,2,3),(4,5,6,7)]);m.update()
o=bpy.data.objects.new('Separate',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
