import bpy,bmesh,json,sys
from mathutils import Vector
mode,out,*extras=sys.argv[sys.argv.index('--')+1:]
IS53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def shared_state(m):
 return {k:None if (a:=m.attributes.get(k)) is None else [a.domain,a.data_type,[x.value for x in a.data]]for k in SHARED}
def remove_shared(m):
 for k in SHARED:
  if m.attributes.get(k):m.attributes.remove(m.attributes[k])
def select_obj(name):
 ob=bpy.data.objects[name]
 for other in bpy.context.selected_objects:other.select_set(False)
 ob.select_set(True);bpy.context.view_layer.objects.active=ob
 return ob
if mode=='create':
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='Bisect Shell';m=o.data
 for name in ('Red','Blue'):m.materials.append(bpy.data.materials.new(name))
 for p in m.polygons:p.material_index=p.index%2
 m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
 o.location=(10,3,2);o.rotation_euler=(.3,.2,.8);o.scale=(2,3,1);bpy.context.view_layer.update()
 if IS53:
  baseline=shared_state(m)
  assert all(a is not None and not any(a[2]) for a in baseline.values())
  for name in ('Bisect authored UV selected','Bisect partial UV flags','Bisect absent UV flags','Bisect no UV'):
   ob=o.copy();ob.data=m.copy();ob.name=name;bpy.context.collection.objects.link(ob)
   ob.select_set(False)
   c=ob.data
   if name=='Bisect authored UV selected':
    for k,d in SHARED.items():
     a=c.attributes[k]
     selected=[0] if d=='FACE' else list(c.polygons[0].loop_indices)
     for i in selected:a.data[i].value=True
   elif name=='Bisect partial UV flags':
    c.attributes.remove(c.attributes['.uv_select_edge'])
   else:
    if name=='Bisect no UV':c.uv_layers.remove(c.uv_layers.active)
    remove_shared(c)
  assert shared_state(m)==baseline,'source copy must not alter the original flags'
  select_obj('Bisect Shell')
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='oracle':
 axis,offset,keep,fill,*names=extras
 o=select_obj(names[0]) if names else bpy.context.object
 j='XYZ'.index(axis);pt=[0.0]*3;n=[0.0]*3;pt[j]=float(offset);n[j]=1
 bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 assert bpy.ops.mesh.bisect(plane_co=o.matrix_world@Vector(pt),
  plane_no=(o.matrix_world.inverted().transposed().to_3x3()@Vector(n)).normalized(),threshold=1e-6,clear_inner=keep=='POSITIVE',clear_outer=keep=='NEGATIVE',use_fill=fill=='true')=={'FINISHED'}
 bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False);bpy.ops.object.mode_set(mode='OBJECT')
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='inspect':
 o=bpy.data.objects[extras[0]] if extras else bpy.context.object;m=o.data;bm=bmesh.new();bm.from_mesh(m)
 def key(p):return tuple(round(v,6) for v in p)
 verts=[key(v.co) for v in m.vertices]
 # Canonical by geometry to avoid depending on native BMesh index reassignment.
 data={'verts':sorted(verts),'edges':sorted((sorted(verts[i] for i in e.vertices),e.use_seam,e.use_edge_sharp,e.select) for e in m.edges),
       'faces':sorted((sorted(verts[i] for i in p.vertices),p.material_index,p.use_smooth,
         sorted((verts[m.loops[k].vertex_index],key(m.uv_layers.active.data[k].uv)) for k in p.loop_indices) if m.uv_layers.active else []) for p in m.polygons),
       'count':[len(m.vertices),len(m.edges),len(m.polygons)],'uv':[u.name for u in m.uv_layers],
       'volume':round(bm.calc_volume(signed=True),5),'matrix':[[round(x,6) for x in row] for row in o.matrix_world],'boundary':sum(e.is_boundary for e in bm.edges),
       'selected':sum(e.select for e in m.edges)}
 if IS53:
  data['sharedUV']=shared_state(m)
  data['schema']=sorted([a.name,a.domain,a.data_type,len(a.data)]for a in m.attributes)
 with open(out,'w') as f:json.dump(data,f)
 bm.free()

elif mode=='guard53':
 assert IS53
 from pathlib import Path
 sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-32'))
 from native_bisect import schema_53
 original=bpy.context.object.data
 # Actual Mesh attribute faults, including possible output-only side effects.
 def case(label,change,after,want):
  m=original.copy()
  change(m)
  try:schema_53(m,after=after)
  except ValueError as e:assert want and want in str(e),(label,str(e))
  else:assert want is None,label
  bpy.data.meshes.remove(m)
 case('Complete all-false retained',lambda m:None,True,None)
 case('Absent source flags',remove_shared,False,None)
 case('Missing native output flags',remove_shared,True,'结构')
 for k in SHARED:
  def true_value(m,k=k):m.attributes[k].data[0].value=True
  case('Unexpected true '+k,true_value,True,'非空共享')
 case('Incomplete native output',lambda m:m.attributes.remove(m.attributes['.uv_select_vert']),True,'缺失')
 def wrong_shape(m):
  m.attributes.remove(m.attributes['.uv_select_edge']);m.attributes.new('.uv_select_edge','FLOAT','CORNER')
 case('Wrong output attribute type',wrong_shape,True,'属性异常')
 def wrong_seam(m):
  m.attributes.remove(m.attributes['uv_seam']);m.attributes.new('uv_seam','BOOLEAN','POINT')
 case('Wrong seam domain',wrong_seam,False,'属性异常')
 case('Unexpected attr',lambda m:m.attributes.new('Unexpected','BOOLEAN','EDGE'),True,'属性异常')
 def no_uv(m):m.uv_layers.remove(m.uv_layers.active);remove_shared(m)
 case('No UV no shared output',no_uv,True,None)
 def no_uv_shared(m):
  m.uv_layers.remove(m.uv_layers.active)
  for k,domain in SHARED.items():
   if m.attributes.get(k) is None:m.attributes.new(k,'BOOLEAN',domain)
 case('No UV but shared output',no_uv_shared,True,'缺失')
 print('BISECT_SCHEMA53_PASS 12 cases')
