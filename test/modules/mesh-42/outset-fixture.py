import bpy,bmesh,json,sys
from mathutils import Euler,Vector
mode,out,*args=sys.argv[sys.argv.index('--')+1:]
if mode=='create':
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 xs=[-2,-.5,2,3];ys=[-3,0,1,2.5]
 r=Euler((.5,.25,.7)).to_matrix()
 m=bpy.data.meshes.new('Grid');m.from_pydata([tuple(r@Vector((x,y,0))+Vector((1,2,3))) for y in ys for x in xs],[],
  [(4*y+x,4*y+x+1,4*(y+1)+x+1,4*(y+1)+x)for y in range(3)for x in range(3)]);m.update()
 o=bpy.data.objects.new('Outset Grid',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
 for i in range(9):m.materials.append(bpy.data.materials.new(str(i)))
 uv=m.uv_layers.new(name='UV')
 for p in m.polygons:
  p.material_index=p.index
  for k in p.loop_indices:
   idx=m.loops[k].vertex_index;uv.data[k].uv=(xs[idx%4]+p.index*10,ys[idx//4]+p.index*10)
 for e in m.edges:
  if e.index%2==0:e.use_seam=True
  if e.index%3==0:e.use_edge_sharp=True
 for label in ('Non-affine UV','Nonrectangular patch','Hidden patch','Custom attribute'):
  clone=bpy.data.objects.new(label,m.copy());bpy.context.collection.objects.link(clone)
  if label=='Non-affine UV':clone.data.uv_layers[0].data[2].uv[0]+=.5
  if label=='Nonrectangular patch':clone.data.vertices[0].co.x+=.2;clone.data.update()
  if label=='Hidden patch':clone.data.vertices[0].hide=True
  if label=='Custom attribute':clone.data.attributes.new('id-test','INT','POINT')
 # Unselected isolated quad must not be mistaken for an outset target.
 m2=bpy.data.meshes.new('Isolated');m2.from_pydata([(0,0,4),(1,0,4),(1,1,4),(0,1,4)],[],[(0,1,2,3)]);m2.update()
 isolated=bpy.data.objects.new('Isolated',m2);bpy.context.collection.objects.link(isolated)
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='oracle':
 o=bpy.context.view_layer.objects.active;m=o.data;even,outer,t=args
 bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
 bm=bmesh.from_edit_mesh(m);bm.faces.ensure_lookup_table();bm.faces[4].select_set(True);bm.select_flush_mode()
 assert bpy.ops.mesh.inset(thickness=float(t),depth=0,use_outset=True,use_even_offset=even=='true',use_select_inset=outer=='true',
    use_boundary=False,use_edge_rail=False,use_individual=False,use_interpolate=True)=={'FINISHED'}
 bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='inspect':
 m=bpy.data.objects['Outset Grid'].data
 def key(p):return tuple(round(v,6) for v in p)
 verts=[key(v.co)for v in m.vertices]
 data={'verts':sorted(verts),'edges':sorted((sorted(verts[i]for i in e.vertices),e.use_seam,e.use_edge_sharp,e.select)for e in m.edges),
       'faces':sorted((sorted(verts[i]for i in p.vertices),p.material_index,p.use_smooth,p.select,
         sorted((verts[m.loops[k].vertex_index],key(m.uv_layers[0].data[k].uv))for k in p.loop_indices))for p in m.polygons),
       'count':[len(m.vertices),len(m.edges),len(m.polygons)],'uv':[u.name for u in m.uv_layers],
       'areas':round(sum(p.area for p in m.polygons),4),'selected':sum(p.select for p in m.polygons)}
 with open(out,'w')as f:json.dump(data,f)
