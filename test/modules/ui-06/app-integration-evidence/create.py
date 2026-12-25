import bpy,sys,os
d=sys.argv[-1];bpy.ops.wm.read_factory_settings(use_empty=True)
for name,x,h in [('A',0,.4),('B',4,.65)]:
 m=bpy.data.meshes.new(name);m.from_pydata([(-1,-1,0),(1,-1,0),(1,1,h),(-1,1,0)],[],[(0,1,2,3)]);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.location.x=x
 if name=='A':o.select_set(True);bpy.context.view_layer.objects.active=o
 else:o.select_set(False)
bpy.context.view_layer.update();bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'source.blend'))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
assert bpy.ops.mesh.face_make_planar(factor=1,repeat=1)=={'FINISHED'}
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'oracle.blend'))
