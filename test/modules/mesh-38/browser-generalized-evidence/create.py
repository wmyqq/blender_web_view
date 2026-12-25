import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('Loose point');m.from_pydata([(0,0,0)],[],[]);m.update()
o=bpy.data.objects.new('Loose point',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
