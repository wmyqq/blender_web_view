import bpy,bmesh,json,sys
from pathlib import Path
mode,file,*args=sys.argv[sys.argv.index('--')+1:]
co=[(0,0,0),(1,0,0),(2,0,0),(0,1,0),(1,1,0),(2,1,0),(4,0,0),(5,0,0),(4,1,0),(7,0,0),(8,0,0),(9,0,0)]
faces=[(0,1,4,3),(1,2,5,4),(6,7,8)]
def make(name):
 m=bpy.data.meshes.new(name);m.from_pydata(co,[(9,10)],faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 for i in range(3):m.materials.append(bpy.data.materials.new('Mat '+str(i)))
 for p in m.polygons:p.material_index=p.index;p.use_smooth=p.index==1
 m.uv_layers.new(name='UV')
 for l in m.loops:
  v=m.vertices[l.vertex_index].co
  m.attributes['UV'].data[l.index].vector=(v.x*.17,v.y*.29)
 for name_,kind,domain in [('Point label','FLOAT','POINT'),('Edge label','BOOLEAN','EDGE'),('Corner label','FLOAT','CORNER'),('Face label','INT','FACE')]:
  a=m.attributes.new(name_,kind,domain)
  for i,d in enumerate(a.data):d.value=(i%2==0) if kind=='BOOLEAN' else i if kind=='INT' else i*.125
 for e in m.edges:e.use_seam=e.index%2==0;e.use_edge_sharp=e.index%3==0
 m.attributes.active=m.attributes['Point label']
 return o
def key(m,f):
 x=[tuple(m.vertices[i].co)for i in f.vertices];return min(tuple(x[k:]+x[:k])for k in range(len(x)))
def snapshot(o):
 m=o.data
 return dict(coords=sorted(tuple(v.co)for v in m.vertices),
   vert=sorted((tuple(v.co),m.attributes['Point label'].data[v.index].value)for v in m.vertices),
   edge=sorted((sorted(tuple(m.vertices[i].co)for i in e.vertices),e.use_seam,e.use_edge_sharp,m.attributes['Edge label'].data[e.index].value)for e in m.edges),
   face=sorted((key(m,f),f.material_index,f.use_smooth,m.attributes['Face label'].data[f.index].value)for f in m.polygons),
   uv=sorted((key(m,f),sorted((tuple(m.vertices[m.loops[i].vertex_index].co),tuple(m.attributes['UV'].data[i].vector),m.attributes['Corner label'].data[i].value)for i in f.loop_indices))for f in m.polygons),
   roles=[m.attributes.active.name if m.attributes.active else None,m.uv_layers.active.name],
   materials=[(a.name,a.users)for a in m.materials],selected=[[e.index for e in seq if e.select]for seq in (m.vertices,m.edges,m.polygons)],counts=[len(m.vertices),len(m.edges),len(m.polygons)])
if mode=='create':
 bpy.ops.wm.read_factory_settings(use_empty=True)
 o=make('Loose target');control=make('Independent control');hidden=make('Hidden target');hidden.data.vertices[11].hide=True
 o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=file,compress=True)
elif mode=='oracle':
 o=bpy.data.objects['Loose target'];faces_opt=args[0]=='true';m=o.data
 bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 assert bpy.ops.mesh.delete_loose(use_verts=True,use_edges=True,use_faces=faces_opt)=={'FINISHED'}
 bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
 m.attributes.active=m.attributes['Point label']
 result=snapshot(o)
 assert result['counts']==([6,7,2] if faces_opt else [9,10,3]),result['counts']
 print('LOOSE_NATIVE '+json.dumps(result))
elif mode=='inspect':
 print('LOOSE_NATIVE '+json.dumps(snapshot(bpy.data.objects[args[0]])))
