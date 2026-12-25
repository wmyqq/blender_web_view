import bpy,bmesh,sys,os
from mathutils import Vector
d=sys.argv[-1]
for kind in ('isolated','wire'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 coords=[(0,0,0)] if kind=='isolated' else [(0,-.5,0),(0,.5,0),(0,1.5,0),(3,0,0),(4,0,0),(5,2,0)]
 edges=[] if kind=='isolated' else [(0,1),(1,2),(3,4)]
 m=bpy.data.meshes.new(kind);m.from_pydata(coords,edges,[]);m.update()
 o=bpy.data.objects.new(kind,m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,kind+'.blend'))
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table()
 bm.verts[0].select_set(True);bm.select_history.add(bm.verts[0]);bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
 offset=Vector((1,0,0) if kind=='isolated' else (0,0,-.5))
 assert bpy.ops.mesh.extrude_region_move('EXEC_DEFAULT',TRANSFORM_OT_translate={'value':tuple(offset),'orient_type':'GLOBAL','constraint_axis':(False,False,False),'mirror':False,'use_proportional_edit':False,'snap':False,'use_automerge_and_split':False})=={'FINISHED'}
 bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,kind+'-oracle.blend'))
