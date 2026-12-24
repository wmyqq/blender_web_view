import bpy,bmesh,sys,os
d=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('Independent Wires')
m.from_pydata([(.1,0,0),(1.234567,0,0),(5.3,0,0),(12.2,2.3,0),(16.4,2.3,0),(30,0,0),(32,1,0),(40,0,0)],[(0,1),(1,2),(3,4),(5,6)],[]);m.update()
o=bpy.data.objects.new('Independent Wires',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'source.blend'))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table()
for i in range(5):bm.verts[i].select_set(True)
bm.select_flush_mode();bmesh.update_edit_mesh(m);assert bpy.ops.mesh.merge(type='COLLAPSE',uvs=False)=={'FINISHED'}
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'oracle.blend'))
