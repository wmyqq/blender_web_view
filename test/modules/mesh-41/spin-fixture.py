import bpy,bmesh,math,json,sys
from pathlib import Path
from mathutils import Vector
p=sys.argv.index('--');action,path,*rest=sys.argv[p+1:]
def wire(name,co,edges,rich=False,faces=()):
 m=bpy.data.meshes.new(name);m.from_pydata(co,edges,faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 if rich:
  pv=m.attributes.new('Point value','FLOAT','POINT')
  for i,v in enumerate(pv.data):v.value=i*.125
  ev=m.attributes.new('Edge value','FLOAT','EDGE')
  for i,v in enumerate(ev.data):v.value=i*.25+.125
  colors=m.color_attributes.new('Point color','FLOAT_COLOR','POINT')
  for i,v in enumerate(colors.data):v.color=(i/16,.2,.8,1.)
  m.color_attributes.active_color=colors;m.color_attributes.render_color_index=0
  for i,e in enumerate(m.edges):e.use_seam=i%2==0;e.use_edge_sharp=i%2==1
  m.attributes.active=ev
 if faces:
  uv=m.uv_layers.new(name='Existing UV')
  for i,x in enumerate(uv.uv):x.vector=(i*.17,i*.23);uv.pin[i].value=i%2==0
  m.materials.append(bpy.data.materials.new(name+' material'))
  for q in m.polygons:q.use_smooth=True
  for domain in ('FACE','CORNER'):
   a=m.attributes.new('Original '+domain,'INT',domain)
   for i,row in enumerate(a.data):row.value=i+55
 return o
def canon(vs):
 a=tuple(vs);return min(a[i:]+a[:i]for i in range(len(a)))
def key(v):return tuple(v.co)
def capture(o):
 m=o.data
 # Canonicalize order by exact coordinates and original IDs rather than raw
 # BMesh allocation order. Compare floating normals separately after readback.
 return {'v':sorted([(key(v),v.select,m.attributes['Point value'].data[v.index].value if 'Point value'in m.attributes else None,
      tuple(m.color_attributes['Point color'].data[v.index].color)if 'Point color'in m.color_attributes else None)for v in m.vertices]),
    'normals':sorted((key(v),tuple(v.normal))for v in m.vertices),
    'e':sorted([(tuple(sorted(key(m.vertices[i])for i in e.vertices)),e.select,e.use_seam,e.use_edge_sharp,
         m.attributes['Edge value'].data[e.index].value if 'Edge value'in m.attributes else None)for e in m.edges]),
    'f':sorted((canon(tuple(key(m.vertices[i])for i in p.vertices)),p.select,p.material_index,p.use_smooth)for p in m.polygons),
    'uv':sorted((canon(tuple((key(m.vertices[m.loops[j].vertex_index]),tuple(m.uv_layers.active.uv[j].vector),m.uv_layers.active.pin[j].value,m.attributes['Original CORNER'].data[j].value)for j in p.loop_indices)),m.attributes['Original FACE'].data[p.index].value)for p in m.polygons)if m.uv_layers.active else [],
    'schema':sorted((a.name,a.domain,a.data_type,len(a.data))for a in m.attributes),
    'roles':(m.attributes.active.name if m.attributes.active else None,
      m.color_attributes.active_color.name if m.color_attributes.active_color else None,
      m.color_attributes.render_color_index,m.color_attributes.default_color_name,len(m.uv_layers))}
def spin(o,mode,axis,center,angle,steps,flip,ids=None,auto=False):
 ctx=bpy.context
 for z in ctx.selected_objects:z.select_set(False)
 o.select_set(True);ctx.view_layer.objects.active=o;ctx.view_layer.update()
 world=o.matrix_world.copy()
 a=Vector(tuple(float(j=='XYZ'.index(axis))for j in range(3)))
 ctx.scene.tool_settings.mesh_select_mode=(mode=='v',mode=='e',False)
 bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(o.data)
 for e in (bm.verts,bm.edges,bm.faces):
  for v in e:v.select=False
 seq=bm.verts if mode=='v' else bm.edges
 seq.ensure_lookup_table()
 for i in (range(len(seq))if ids is None else ids):seq[i].select_set(True)
 bm.select_flush_mode()
 for f in bm.faces:f.select=False
 bmesh.update_edit_mesh(o.data)
 assert bpy.ops.mesh.spin('EXEC_DEFAULT',steps=steps,dupli=False,angle=math.radians(angle),
    use_auto_merge=auto,use_normal_flip=flip,center=world@Vector(center),axis=(world.to_3x3()@a).normalized())=={'FINISHED'}
 bpy.ops.object.mode_set(mode='OBJECT')
 if 'Edge value'in o.data.attributes:o.data.attributes.active=o.data.attributes['Edge value']
cases=[('Z rich','e','Z',[0,0,0],90,4,False),('X transform','v','X',[.2,.5,-.5],-90,4,True),
       ('Max wire','e','Z',[0,0,0],315,16,False),
 ('Large subset','e','Z',[0,0,0],-120,6,False,list(range(3,18)),False),
 ('Axis full','e','Z',[0,0,0],360,8,False,[0,1,2],True),
 ('Nonuniform','e','Z',[0,0,0],-90,5,False,[0,1,2,3],False),
 ('Closed profile','e','Z',[0,0,0],360,8,True,[0,1,2,3],True),
 ('Point only','v','Z',[0,0,0],-90,4,False,[0],False),
 ('Multi UV','e','Z',[0,0,0],90,4,False,[0,1,2,3],False),
 ('Mixed direction','e','Z',[0,0,0],90,4,False,[0,1],False)]
if action=='create':
 bpy.ops.wm.read_factory_settings(use_empty=True)
 co=[(2,0,-1),(2,0,0),(3,0,1)];edges=[(0,1),(1,2)]
 wire('Z rich',co,edges,True)
 ob=wire('X transform',[(-.8,2.5,-.5),(.2,2.5,-.5),(1.2,3.5,-.5)],edges,True)
 ob.location=(3,-4,5);ob.rotation_euler=(.2,.4,-.5);ob.scale=(1.5,1.5,1.5)
 wire('Max wire',[(2+.01*i,0,i*.25)for i in range(16)],[(i,i+1)for i in range(15)])
 wire('On axis',[(0,0,-1),(2,0,0),(3,0,1)],edges)
 wire('Opposite',[(-2,0,-1),(2,0,0),(3,0,1)],edges)
 wire('Nonmonotonic',[(2,0,-1),(3,0,1),(2,0,0)],edges)
 wire('Branch',co+[(3,0,-2)],[(0,1),(1,2),(1,3)])
 wire('Mixed direction',co,[(0,1),(2,1)])
 wire('Large subset',[(1.2+.1*math.sin(i/3),0,i*.1)for i in range(21)],[(i,i+1)for i in range(20)])
 wire('Axis full',[(0,0,0),(1,0,0),(1,0,1),(0,0,1)],[(0,1),(1,2),(2,3)])
 ob=wire('Nonuniform',[(1,0,0),(1,0,1),(1.5,0,.6),(1.2,0,.3),(2,0,1.5)],[(0,1),(1,2),(2,3),(3,4)])
 ob.location=(2,3,4);ob.rotation_euler=(0,.2,0);ob.scale=(2,1,1)
 wire('Closed profile',[(2,0,0),(3,0,0),(3,0,1),(2,0,1)],[(0,1),(1,2),(2,3),(3,0)])
 wire('Point only',[(2,0,0),(4,1,1)],[])
 wire('Multi UV',[(1,0,0),(1,0,1),(1.5,0,.6),(3,.1,0),(3,.1,1),(4,.2,.5),(5,0,0),(6,0,0),(6,1,0),(5,1,0)],[(0,1),(1,2),(3,4),(4,5)],True,[(6,7,8,9)])
 bpy.context.scene.cursor.location=(4,5,6)
 bpy.context.view_layer.objects.active=bpy.data.objects['Z rich'];bpy.data.objects['Z rich'].select_set(True)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
elif action=='oracle':
 out={}
 for name,*v in cases:
  o=bpy.data.objects[name];spin(o,*v);out[name]=capture(o)
 Path(path).write_text(json.dumps(out))
elif action=='check':
 truth=json.loads(Path(path).read_text())
 for name,*_ in cases:
  o=bpy.data.objects[name];actual=json.loads(json.dumps(capture(o)));expected=truth[name]
  actual_n=actual.pop('normals');expected_n=expected.pop('normals')
  for k in actual:assert actual[k]==expected[k],(name,k)
  assert len(actual_n)==len(expected_n)
  for (ap,an),(ep,en) in zip(actual_n,expected_n):
   assert ap==ep and (Vector(an)-Vector(en)).length<=2e-6,(name,ap,an,en)
 assert tuple(bpy.context.scene.cursor.location)==(4.,5.,6.)
 print('MESH41_NATIVE_ORACLE_ARCHIVE_PASS')
