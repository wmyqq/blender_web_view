import bpy,bmesh,json
out=[]
for kind in ('equal','nonmanifold','nonmanifold_reverse'):
 for larger in (False,True):
  bpy.ops.wm.read_factory_settings(use_empty=True)
  m=bpy.data.meshes.new(kind)
  if kind=='equal':
   verts=[(0,0,0),(1,0,0),(0,1,0),(0,-3,0)]; faces=[(0,1,2),(1,0,3)]
  else:
   verts=[(0,0,0),(1,0,0),(0,1,0),(0,-1,0),(0,0,1)]
   faces=[(0,1,2),(1,0,3),(0,1,4)]
   if kind.endswith('reverse'): faces.reverse()
  m.from_pydata(verts,[],faces);m.update()
  o=bpy.data.objects.new(kind,m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='EDGE');bpy.ops.mesh.select_all(action='DESELECT')
  bm=bmesh.from_edit_mesh(m)
  e=next(e for e in bm.edges if set(v.index for v in e.verts)=={0,1})
  e.select_set(True)
  print("RADIAL",kind,[l.face.index for l in e.link_loops])
  selected=[e.index]; data=dict(vertices=verts,edges=[[v.index for v in ed.verts] for ed in bm.edges],faces=faces)
  bpy.ops.mesh.loop_to_region(select_bigger=larger)
  out.append(dict(kind=kind,larger=larger,selected=selected,mesh=data,expected=[e.index for e in bm.edges if e.select]))
print('JSON',json.dumps(out))
