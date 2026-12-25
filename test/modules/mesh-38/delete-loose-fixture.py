import bpy,bmesh,json,sys
from pathlib import Path
mode,file,*args=sys.argv[sys.argv.index('--')+1:]
co=[(0,0,0),(1,0,0),(2,0,0),(0,1,0),(1,1,0),(2,1,0),(4,0,0),(5,0,0),(4,1,0),(7,0,0),(8,0,0),(9,0,0)]
faces=[(0,1,4,3),(1,2,5,4),(6,7,8)]
SHARED={'.uv_select_vert':('CORNER','BOOLEAN'),
        '.uv_select_edge':('CORNER','BOOLEAN'),
        '.uv_select_face':('FACE','BOOLEAN')}

def clear_shared(m):
 for name in SHARED:
  if a:=m.attributes.get(name):m.attributes.remove(a)

def add_shared(m,variant):
 clear_shared(m)
 for name,(domain,kind) in SHARED.items():
  if variant=='partial' and name=='.uv_select_edge':continue
  a=m.attributes.new(name,kind,domain)
  if variant=='authored':
   for i in (m.polygons[0].loop_indices if domain=='CORNER' else [0]):a.data[i].value=True

def make(name,points=co,wires=((9,10),),polys=faces):
 m=bpy.data.meshes.new(name);m.from_pydata(points,wires,polys);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 for i in range(3):m.materials.append(bpy.data.materials.new('Mat '+str(i)))
 for p in m.polygons:p.material_index=p.index%3;p.use_smooth=p.index==1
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
 shared={}
 for name in SHARED:
  a=m.attributes.get(name)
  if a is None:continue
  rows=sorted((key(m,f),a.data[f.index].value if a.domain=='FACE' else
        sorted((tuple(m.vertices[m.loops[i].vertex_index].co),a.data[i].value)for i in f.loop_indices))
        for f in m.polygons)
  shared[name]=dict(domain=a.domain,kind=a.data_type,size=len(a.data),
                    trueCount=sum(bool(row.value)for row in a.data),rows=rows)
 return dict(shared=shared,coords=sorted(tuple(v.co)for v in m.vertices),
   vert=sorted((tuple(v.co),m.attributes['Point label'].data[v.index].value)for v in m.vertices),
   edge=sorted((sorted(tuple(m.vertices[i].co)for i in e.vertices),e.use_seam,e.use_edge_sharp,m.attributes['Edge label'].data[e.index].value)for e in m.edges),
   face=sorted((key(m,f),f.material_index,f.use_smooth,m.attributes['Face label'].data[f.index].value)for f in m.polygons),
   uv=sorted((key(m,f),sorted((tuple(m.vertices[m.loops[i].vertex_index].co),(tuple(m.attributes['UV'].data[i].vector)if 'UV' in m.attributes else None),m.attributes['Corner label'].data[i].value)for i in f.loop_indices))for f in m.polygons),
   roles=[m.attributes.active.name if m.attributes.active else None,m.uv_layers.active.name if m.uv_layers.active else None],
   materials=[(a.name,a.users)for a in m.materials],selected=[[e.index for e in seq if e.select]for seq in (m.vertices,m.edges,m.polygons)],counts=[len(m.vertices),len(m.edges),len(m.polygons)])
if mode=='create':
 bpy.ops.wm.read_factory_settings(use_empty=True)
 o=make('Loose target');control=make('Independent control');hidden=make('Hidden target');hidden.data.vertices[11].hide=True
 shared=make('Shared corner',[(0,0,0),(1,0,0),(0,1,0),(-1,0,0),(0,-1,0),
      (1,1,0),(3,0,0),(4,0,0),(5,0,0),(0,1,0),(7,0,0),(8,0,0),(7,1,0),(7,-1,0),(7,0,1)],
      [(1,5),(6,7)],[(0,1,2),(0,3,4),(10,11,12),(11,10,13),(10,11,14)])
 all_loose=make('All loose',[(0,0,0),(0,0,0),(1,0,0)],[(1,2)],[])
 if bpy.app.version==(5,3,1):
  clear_shared(o.data)
  clear_shared(shared.data);clear_shared(all_loose.data)
  for name,variant in [('Loose allfalse','allfalse'),('Loose authored','authored'),
                       ('Loose partial','partial'),('Loose no UV','no_uv')]:
   v=make(name)
   if variant=='no_uv':
    v.data.uv_layers.remove(v.data.uv_layers[0]);clear_shared(v.data)
   else:add_shared(v.data,variant)
   v.data.attributes.active=v.data.attributes['Point label']
 o.select_set(True);bpy.context.view_layer.objects.active=o
 print('LOOSE_VERSION '+'.'.join(map(str,bpy.app.version)))
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=file,compress=True)
elif mode=='oracle':
 o=bpy.data.objects[args[1]if len(args)>1 else 'Loose target'];faces_opt=args[0]=='true';m=o.data
 for ob in bpy.context.selected_objects:ob.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 assert bpy.ops.mesh.delete_loose(use_verts=True,use_edges=True,use_faces=faces_opt)=={'FINISHED'}
 bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
 m.attributes.active=m.attributes['Point label']
 result=snapshot(o)
 assert result['counts']==([6,7,2] if faces_opt else [9,10,3]),result['counts']
 print('LOOSE_NATIVE '+json.dumps(result))
elif mode=='general-oracle':
 o=bpy.data.objects[args[0]];m=o.data;data=json.loads(args[1])
 for ob in bpy.context.selected_objects:ob.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.context.scene.tool_settings.mesh_select_mode=tuple(c==data['mode'] for c in 'vef')
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
 bm=bmesh.from_edit_mesh(m)
 seq={'v':bm.verts,'e':bm.edges,'f':bm.faces}[data['mode']];seq.ensure_lookup_table()
 for i in data['ids']:seq[i].select_set(True)
 bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
 assert bpy.ops.mesh.delete_loose(use_verts=data['vertices'],use_edges=data['edges'],use_faces=data['faces'])=={'FINISHED'}
 bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
 m.attributes.active=m.attributes['Point label']
 print('LOOSE_NATIVE '+json.dumps(snapshot(o)))
elif mode=='inspect':
 print('LOOSE_NATIVE '+json.dumps(snapshot(bpy.data.objects[args[0]])))
