import bpy,sys,os
from mathutils import Vector
d=sys.argv[-1]
for name in ('sphere','shrink','bisect'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 if name=='sphere':
  m=bpy.data.meshes.new('Diamond');m.from_pydata([(2,0,0),(0,1,0),(-2,0,0),(0,-1,0)],[],[(0,1,2,3)]);m.update()
  o=bpy.data.objects.new('Diamond',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
 else:
  bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Cube'
 bpy.context.scene.tool_settings.transform_pivot_point='MEDIAN_POINT'
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,name+'.blend'))
 bpy.context.scene.tool_settings.mesh_select_mode=((False,False,True) if name=='bisect' else (True,False,False))
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 if name=='sphere':
  result=bpy.ops.transform.tosphere(value=1,center_override=(0,0,0),mirror=False,use_proportional_edit=False,snap=False)
 elif name=='shrink':
  result=bpy.ops.transform.shrink_fatten(value=.25,use_even_offset=False,mirror=False,use_proportional_edit=False,snap=False)
 else:
  result=bpy.ops.mesh.bisect(plane_co=(0,0,0),plane_no=(1,0,0),threshold=1e-6,clear_inner=False,clear_outer=False,use_fill=False)
  bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
 assert result=={'FINISHED'},result
 bpy.ops.object.mode_set(mode='OBJECT')
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,name+'-oracle.blend'))
