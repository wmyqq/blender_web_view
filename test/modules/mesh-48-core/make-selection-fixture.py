import bpy,sys
target=bpy.data.objects['01_many_pairs']
bpy.ops.mesh.primitive_cube_add(size=2,location=(30,0,0))
sentinel=bpy.context.object;sentinel.name='SelectionSentinel'
target.select_set(True);sentinel.select_set(True)
bpy.context.view_layer.objects.active=sentinel
bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
assert sorted(o.name for o in bpy.context.selected_objects)==['01_many_pairs','SelectionSentinel']
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
