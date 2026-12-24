import bpy,bmesh,sys,os,math,json
from mathutils import Vector
d=sys.argv[-1]; info={}
for name in ('normals','spin','loose','degenerate','planar','nonplanar'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 if name=='normals':
  bpy.ops.mesh.primitive_cube_add();o=bpy.context.object
 else:
  if name=='spin':co=[(2,0,-1),(2,0,0),(3,0,1)];e=[(0,1),(1,2)];f=[]
  elif name=='loose':co=[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(3,-1,0),(4,-1,0),(5,1,0)];e=[(4,5)];f=[(0,1,2,3)]
  elif name=='degenerate':co=[(-1,-1,0),(-.92,-1,0),(1,1,0),(-1,1,0)];e=[];f=[(0,1,2,3)]
  else:
   co=[(-1,-1,0),(1,-1,0),(1,1,.4),(-1,1,0)];e=[];f=[(0,1,2,3)]
   if name=='nonplanar':co += [(3,-1,0),(5,-1,0),(5,1,0),(3,1,0)];f += [(4,5,6,7)]
  m=bpy.data.meshes.new(name);m.from_pydata(co,e,f);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
 o.name=name;m=o.data
 mode='v' if name=='loose' else 'e' if name in ('spin','degenerate') else 'f'
 if name=='normals':
  ids=[p.index for p in m.polygons if p.normal.y<-.9 or p.normal.z>.9]; normals=[m.polygons[i].normal.copy() for i in ids]
 elif name=='degenerate':ids=[e.index for e in m.edges if set(e.vertices)=={0,1}]
 elif name=='nonplanar':ids=[0,1]
 else:ids=list(range(len({'v':m.vertices,'e':m.edges,'f':m.polygons}[mode])))
 info[name]={'ids':ids,'mode':mode}
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,name+'.blend'))
 bpy.context.scene.tool_settings.mesh_select_mode=tuple(x==mode for x in 'vef');bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
 bm=bmesh.from_edit_mesh(m);seq={'v':bm.verts,'e':bm.edges,'f':bm.faces}[mode];seq.ensure_lookup_table()
 for i in ids:seq[i].select_set(True)
 bm.select_flush_mode();bmesh.update_edit_mesh(m)
 if name=='normals':
  result=bpy.ops.mesh.extrude_region('EXEC_DEFAULT',use_normal_flip=False,use_dissolve_ortho_edges=False,mirror=False);bm=bmesh.from_edit_mesh(m)
  for v in bm.verts:
   if v.select:
    n=sum((n for n in normals if abs(v.co.dot(n)-1)<1e-6),Vector((0,0,0))).normalized();v.co+=n*.2
  bm.normal_update();bmesh.update_edit_mesh(m,loop_triangles=True,destructive=True)
 elif name=='spin':result=bpy.ops.mesh.spin('EXEC_DEFAULT',steps=4,dupli=False,angle=math.radians(90),use_auto_merge=False,use_normal_flip=False,center=(0,0,0),axis=(0,0,1))
 elif name=='loose':result=bpy.ops.mesh.delete_loose(use_verts=True,use_edges=True,use_faces=False)
 elif name=='degenerate':result=bpy.ops.mesh.dissolve_degenerate(threshold=.09)
 elif name=='planar':result=bpy.ops.mesh.face_make_planar(factor=1,repeat=1)
 else:result=bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(5))
 assert result=={'FINISHED'},result
 bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,name+'-oracle.blend'))
open(os.path.join(d,'fixture-info.json'),'w').write(json.dumps(info))
