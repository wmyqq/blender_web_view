import bpy,bmesh,json,sys
from mathutils import Vector
mode,out=sys.argv[sys.argv.index('--')+1:][:2]
if mode=='create':
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Bisect Shell';m=o.data
 for name in ('Red','Blue'):m.materials.append(bpy.data.materials.new(name))
 for p in m.polygons:p.material_index=p.index%2
 m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
 o.location=(10,3,2);o.rotation_euler=(.3,.2,.8);o.scale=(2,3,1);bpy.context.view_layer.update()
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='oracle':
 o=bpy.context.object
 axis,offset,keep,fill=sys.argv[sys.argv.index('--')+3:]
 j='XYZ'.index(axis);pt=[0.0]*3;n=[0.0]*3;pt[j]=float(offset);n[j]=1
 bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 assert bpy.ops.mesh.bisect(plane_co=o.matrix_world@Vector(pt),
  plane_no=(o.matrix_world.inverted().transposed().to_3x3()@Vector(n)).normalized(),threshold=1e-6,clear_inner=keep=='POSITIVE',clear_outer=keep=='NEGATIVE',use_fill=fill=='true')=={'FINISHED'}
 bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False);bpy.ops.object.mode_set(mode='OBJECT')
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='inspect':
 o=bpy.context.object;m=o.data;bm=bmesh.new();bm.from_mesh(m)
 def key(p):return tuple(round(v,6) for v in p)
 verts=[key(v.co) for v in m.vertices]
 # Canonical by geometry to avoid depending on native BMesh index reassignment.
 data={'verts':sorted(verts),'edges':sorted((sorted(verts[i] for i in e.vertices),e.use_seam,e.use_edge_sharp,e.select) for e in m.edges),
       'faces':sorted((sorted(verts[i] for i in p.vertices),p.material_index,p.use_smooth,
         sorted((verts[m.loops[k].vertex_index],key(m.uv_layers.active.data[k].uv)) for k in p.loop_indices)) for p in m.polygons),
       'count':[len(m.vertices),len(m.edges),len(m.polygons)],'uv':[u.name for u in m.uv_layers],
       'volume':round(bm.calc_volume(signed=True),5),'matrix':[[round(x,6) for x in row] for row in o.matrix_world],'boundary':sum(e.is_boundary for e in bm.edges),
       'selected':sum(e.select for e in m.edges)}
 with open(out,'w') as f:json.dump(data,f)
 bm.free()
