import bpy,bmesh,sys,json,math
from pathlib import Path
from mathutils import Vector
p=sys.argv.index('--');action,path,*rest=sys.argv[p+1:]
IS53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def flags(m,selected):
 loops={i for f in m.polygons if f.index in selected for i in f.loop_indices}
 for key,domain in SHARED.items():
  a=m.attributes.get(key) or m.attributes.new(key,'BOOLEAN',domain)
  assert a.domain==domain and a.data_type=='BOOLEAN'
  for i,v in enumerate(a.data):v.value=i in (selected if domain=='FACE' else loops)
def clone(o,name):
 other=o.copy();other.data=o.data.copy();other.name=name
 bpy.context.collection.objects.link(other);other.select_set(False);return other
def cycle(seq):
 a=tuple(seq);return min(a[i:]+a[:i]for i in range(len(a)))
def capture(o):
 m=o.data;coords=[tuple(v.co)for v in m.vertices]
 ee=[tuple(sorted(coords[i]for i in e.vertices))for e in m.edges]
 ff=[cycle([coords[i]for i in p.vertices])for p in m.polygons]
 corners=[None]*len(m.loops)
 for p in m.polygons:
  for i in p.loop_indices:corners[i]=(ff[p.index],coords[m.loops[i].vertex_index])
 domains={'POINT':coords,'EDGE':ee,'FACE':ff,'CORNER':corners}
 attrs={}
 fields={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT2':'vector','FLOAT_VECTOR':'vector','FLOAT_COLOR':'color','BYTE_COLOR':'color_srgb','INT32_2D':'value'}
 for attr in m.attributes:
  if attr.name in ('position','.edge_verts','.corner_vert','.corner_edge'):continue
  values=[]
  for k,x in zip(domains[attr.domain],attr.data):
   v=getattr(x,fields[attr.data_type]);values.append((k,list(v)if hasattr(v,'__len__') else v))
  attrs[attr.name]=[attr.domain,attr.data_type,sorted(values)]
 return {'coords':sorted(coords),'edges':sorted(ee),'faces':sorted(ff),'attributes':attrs,
         'vsel':sorted(coords[v.index]for v in m.vertices if v.select),
         'esel':sorted(ee[e.index]for e in m.edges if e.select),
         'fsel':sorted(ff[p.index]for p in m.polygons if p.select),
         'mat':sorted((ff[p.index],p.material_index,p.use_smooth)for p in m.polygons),
         'edgesMeta':sorted((ee[e.index],e.use_seam,e.use_edge_sharp)for e in m.edges),
         'roles':[m.attributes.active.name if m.attributes.active else None,m.uv_layers.active_index,
            [(u.name,u.active_render,u.active_clone)for u in m.uv_layers]]}
def oracle(o):
 # Independent rectangular cube reference: native connected region creation,
 # analytic per-coordinate +Y/+Z displacement, no production module imports.
 for z in bpy.context.selected_objects:z.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o
 m=o.data;bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
 assert tuple(m.polygons[1].normal)==(0.,1.,0.) and tuple(m.polygons[5].normal)==(0.,0.,1.)
 bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(m)
 for seq in (bm.verts,bm.edges,bm.faces):
  for e in seq:e.select=False
 bm.faces.ensure_lookup_table()
 for i in (1,5):bm.faces[i].select_set(True)
 bm.select_flush_mode();bmesh.update_edit_mesh(m)
 assert bpy.ops.mesh.extrude_region('EXEC_DEFAULT',use_normal_flip=False,use_dissolve_ortho_edges=False,mirror=False)=={'FINISHED'}
 bm=bmesh.from_edit_mesh(m)
 for v in bm.verts:
  if not v.select:continue
  y,z=v.co.y,v.co.z
  assert y==1 or z==1
  d=.2/math.sqrt(2) if y==1 and z==1 else .2
  bmesh.ops.translate(bm,verts=[v],vec=Vector((0.,d if y==1 else 0.,d if z==1 else 0.)))
 bm.normal_update();bmesh.update_edit_mesh(m,loop_triangles=True,destructive=True)
 bpy.ops.object.mode_set(mode='OBJECT')
 m.attributes.active=m.attributes['test_edge']
 return capture(o)
if action=='create':
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='CubeTest';m=o.data
 for i in range(6):
  mat=bpy.data.materials.new('Material '+str(i));m.materials.append(mat);m.polygons[i].material_index=i
 for p in m.polygons:p.use_smooth=False
 uv=m.uv_layers[0]
 for l in m.loops:
  if IS53:m.attributes[uv.name].data[l.index].vector=(l.index*.03,l.index*.02)
  else:uv.uv[l.index].vector=(l.index*.03,l.index*.02)
 edge=m.attributes.new('test_edge','FLOAT','EDGE')
 for e in m.edges:e.use_seam=(e.index%3==0);edge.data[e.index].value=e.index*.1
 point=m.attributes.new('test_point','FLOAT','POINT')
 for v in m.vertices:point.data[v.index].value=v.index*.2
 m.attributes.active=edge
 if IS53:
  flags(m,set())
  absent=clone(o,'Absent shared')
  for key in SHARED:absent.data.attributes.remove(absent.data.attributes[key])
  assert not set(SHARED)&{a.name for a in absent.data.attributes}
  chosen=clone(o,'Selected source');flags(chosen.data,{1,5})
  untouched=clone(o,'Selected untouched');flags(untouched.data,{0})
  # All old pin values are individually authored, not inferred from UV view.
  for other in (o,absent,chosen,untouched):
   u=other.data.uv_layers[0].name
   pin=other.data.attributes.new('.pn.'+u,'BOOLEAN','CORNER')
   assert pin.name=='.pn.'+u
   for i,v in enumerate(pin.data):v.value=i%3==0
   other.data.attributes.active=other.data.attributes['test_edge']
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
elif action=='oracle':
 out={'version':list(bpy.app.version)}
 cases=['CubeTest']+(['Absent shared','Selected untouched','Selected source']if IS53 else [])
 for name in cases:
  o=bpy.data.objects[name];before=capture(o)
  out[name]=oracle(o)
  if IS53:
   out[name]['sharedCountsBefore']={k:sum(v for _,v in before['attributes'][k][2]) if k in before['attributes'] else None for k in SHARED}
   out[name]['sharedCountsAfter']={k:sum(v for _,v in out[name]['attributes'][k][2]) for k in SHARED}
 Path(path).write_text(json.dumps(out))
elif action=='check':
 o=bpy.data.objects[rest[0] if rest else 'CubeTest'];m=o.data
 bm=bmesh.new();bm.from_mesh(m)
 assert (len(m.vertices),len(m.edges),len(m.polygons))==(14,24,12)
 assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
 assert abs(bm.calc_volume(signed=True)-9.422254)<2e-6
 assert len(m.uv_layers)==1
 caps=[p for p in m.polygons if p.select]
 assert sorted(p.material_index for p in caps)==[1,5]
 assert len([v for v in m.vertices if v.select])==6
 assert len([e for e in m.edges if e.select])==7
 if len(rest)>1:
  expected=json.loads(Path(rest[1]).read_text())[o.name]
  actual=json.loads(json.dumps(capture(o)))
  for k in actual:assert actual[k]==expected[k],(o.name,k)
 print("MESH35_ARCHIVE_PASS",bm.calc_volume(signed=True))
 bm.free()
