"""Independent native fixture and direct bpy.ops oracle. Never imports production."""
import bpy,sys,json
from pathlib import Path
IS_53=bpy.app.version==(5,3,1)
VERTS=[(0,0,0),(2,0,0),(0,2,0),(0,0,2),(0,3,2)]
FACES=[(0,1,2),(1,0,3),(0,2,4)]
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
RICH='Shade rich';SIBLING='Archived sibling';PLAIN='Shade no UV';ABSENT='Shade no shared group'

def mesh(name,vs=VERTS,fs=FACES):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update();return m

def obj(name,m=None):
 o=bpy.data.objects.new(name,m if m is not None else mesh(name));bpy.context.scene.collection.objects.link(o);return o

def attr(m,name,kind,domain):
 a=m.attributes.get(name)or m.attributes.new(name,kind,domain);assert (a.data_type,a.domain)==(kind,domain);return a

def shared(m,mode):
 for n in SHARED:
  if a:=m.attributes.get(n):m.attributes.remove(a)
 if mode=='absent':return
 for n,d in SHARED.items():
  if mode=='partial' and n=='.uv_select_edge':continue
  a=attr(m,n,'INT'if mode=='wrong'and n=='.uv_select_edge'else'BOOLEAN',d)
  a.data[-1].value=1 if a.data_type=='INT'else True

def rich(o,with_uv=True,shared_mode='full',role_drift=False):
 m=o.data
 for n in ('Shade A','Shade B'):m.materials.append(bpy.data.materials.get(n)or bpy.data.materials.new(n))
 o.active_material_index=1
 for p in m.polygons:p.material_index=p.index%2;p.use_smooth=p.index==2;p.select=p.index==1
 for v in m.vertices:v.select=v.index in (0,2)
 for e in m.edges:
  e.use_edge_sharp=set(e.vertices)=={0,2};e.use_seam=set(e.vertices)=={1,2};e.select=e.index==0
 for n,domain in [('crease_edge','EDGE'),('bevel_weight_edge','EDGE'),('crease_vert','POINT')]:
  a=attr(m,n,'FLOAT',domain)
  for i,row in enumerate(a.data):row.value=(i%5)/8
 if with_uv:
  for j,n in enumerate(('UV A','UV B')):
   u=m.uv_layers.new(name=n);a=attr(m,n,'FLOAT2','CORNER')
   for i,row in enumerate(a.data):row.vector=((i+j)/32,(2*i+j)/32)
   pin=attr(m,'.pn.'+n,'BOOLEAN','CORNER');pin.data[j+1].value=True
   if not IS_53:
    attr(m,'.vs.'+n,'BOOLEAN','CORNER').data[j].value=True
    attr(m,'.es.'+n,'BOOLEAN','CORNER').data[j+2].value=True
  m.uv_layers.active_index=1;m.uv_layers[0].active_render=True;m.uv_layers[0].active_clone=True
  if IS_53:shared(m,shared_mode)
 c=m.color_attributes.new(name='Shade color',type='BYTE_COLOR',domain='CORNER')
 for i,row in enumerate(c.data):row.color_srgb=(i/16,0.25,0.5,1)
 m.color_attributes.active_color=c;m.color_attributes.render_color_index=0;m.color_attributes.default_color_name=c.name
 a=attr(m,'Shade guard','FLOAT','POINT')
 for i,row in enumerate(a.data):row.value=-i/8
 a=attr(m,'Face labels','INT','FACE')
 for i,row in enumerate(a.data):row.value=i+4
 m.attributes.active=m.attributes['Shade guard'if role_drift else 'position'];assert m.attributes.active.name==('Shade guard'if role_drift else'position');vg=o.vertex_groups.new(name='Preserve weight');vg.add([0,1],0.375,'REPLACE')
 m.update();return o

FIELDS={'BOOLEAN':('value',1),'INT':('value',1),'INT8':('value',1),'FLOAT':('value',1),
 'FLOAT_VECTOR':('vector',3),'FLOAT2':('vector',2),'FLOAT_COLOR':('color',4),'BYTE_COLOR':('color_srgb',4),'INT32_2D':('value',2)}

def record(o):
 m=o.data;m.calc_loop_triangles();attrs={}
 for a in m.attributes:
  field,n=FIELDS[a.data_type]
  vals=[getattr(r,field)for r in a.data];attrs[a.name]=[a.domain,a.data_type,vals if n==1 else [list(x)for x in vals]]
 colors=m.color_attributes;ri=colors.render_color_index
 return dict(name=o.name,mesh=m.name,coords=[list(v.co)for v in m.vertices],edges=[list(e.vertices)for e in m.edges],
  faces=[list(p.vertices)for p in m.polygons],loops=[[l.vertex_index,l.edge_index]for l in m.loops],smooth=[p.use_smooth for p in m.polygons],
  flags=[[bool(x.select)for x in seq]for seq in(m.vertices,m.edges,m.polygons)],hides=[[bool(x.hide)for x in seq]for seq in(m.vertices,m.edges,m.polygons)],
  seams=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],materials=[p.material_index for p in m.polygons],slots=[[s.link,s.material.name if s.material else None]for s in o.material_slots],
  activeMaterial=o.active_material_index,roles=[m.attributes.active.name if m.attributes.active else None,colors.active_color.name if colors.active_color else None,colors[ri].name if 0<=ri<len(colors)else None,colors.default_color_name,m.uv_layers.active_index,[[u.name,u.active_render,u.active_clone]for u in m.uv_layers]],
  attrs=attrs,weights=[[[g.group,g.weight]for g in v.groups]for v in m.vertices],groups=[[g.name,g.lock_weight]for g in o.vertex_groups],matrix=[list(x)for x in o.matrix_world],
  modifiers=[[x.name,x.type]for x in o.modifiers],custom=m.has_custom_normals,normals=[[list(m.corner_normals[i].vector)for i in t.loops]for t in m.loop_triangles],
  tri=[[list(t.vertices),t.polygon_index]for t in m.loop_triangles])

def native_selection():
 layer=bpy.context.view_layer;return dict(active=layer.objects.active.name if layer.objects.active else None,selected=sorted(o.name for o in layer.objects if o.select_get()))

def snapshot(names):return dict(selection=native_selection(),objects={n:record(bpy.data.objects[n])for n in names})

def direct(name,smooth):
 # Independent oracle: native actual isolated object selection, no app modules.
 layer=bpy.context.view_layer;active=layer.objects.active;selected=list(bpy.context.selected_objects);o=bpy.data.objects[name]
 for t in selected:t.select_set(False)
 layer.objects.active=o;o.select_set(True)
 op=bpy.ops.object.shade_smooth if smooth else bpy.ops.object.shade_flat
 assert op('EXEC_DEFAULT',keep_sharp_edges=True)=={'FINISHED'}
 o.select_set(False)
 for t in selected:t.select_set(True)
 layer.objects.active=active;layer.update()

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':
 p=Path(args[1]);bpy.ops.wm.read_factory_settings(use_empty=True)
 a=rich(obj(RICH));b=rich(obj(SIBLING));b.location.x=10
 rich(obj(PLAIN),with_uv=False);rich(obj('Shade role drift'),role_drift=True)
 if IS_53:
  rich(obj(ABSENT),shared_mode='absent');rich(obj('Shade partial shared'),shared_mode='partial');rich(obj('Shade malformed shared'),shared_mode='wrong')
  shared(rich(obj('Shade no UV shared'),with_uv=False).data,'full')
 hidden=obj('Shade hidden face');hidden.data.polygons[0].hide=True
 hidden_obj=obj('Shade hidden object');hidden_obj.hide_set(True)
 obj('Shade wire',mesh('Empty surface',VERTS,[]))
 obj('Shade nonplanar',mesh('Nonplanar',[(0,0,0),(1,0,0),(1,1,.25),(0,1,0)],[(0,1,2,3)]))
 custom=obj('Shade custom');custom.data.normals_split_custom_set([(0,0,1)]*len(custom.data.loops))
 keyed=obj('Shade shape keys');keyed.shape_key_add(name='Basis')
 mod=obj('Shade modifier');mod.modifiers.new('Array proof','ARRAY').count=2
 shared_target=obj('Shade shared');obj('Shade shared peer',shared_target.data)
 lib=p.with_name('shade-external.blend');ext=mesh('Shade external data');extob=bpy.data.objects.new('Shade linked object',mesh('Linked object data'))
 bpy.data.libraries.write(str(lib),{ext,extob});extobmesh=extob.data;bpy.data.objects.remove(extob,do_unlink=True);bpy.data.meshes.remove(extobmesh);bpy.data.meshes.remove(ext)
 with bpy.data.libraries.load(str(lib),link=True,relative=False)as(src,to):to.meshes=['Shade external data'];to.objects=['Shade linked object']
 linked=to.objects[0];bpy.context.scene.collection.objects.link(linked);linked_data=to.meshes[0]
 obj('Shade linked mesh',linked_data)
 override=linked.override_create(remap_local_usages=False);override.name='Shade object override';bpy.context.scene.collection.objects.link(override);assert override.override_library
 mesh_override=linked_data.override_create(remap_local_usages=False)
 if IS_53:
  # Mesh.override_create behavior depends on real local linked usage. Keep a
  # genuine local Object override on local independent Mesh in either case.
  override.data=linked_data.copy();assert override.data.library is None and override.data.override_library is None and override.data.users==1
 if mesh_override is not None:
  assert mesh_override.library is None and mesh_override.override_library;obj('Shade mesh override',mesh_override)
 else:assert IS_53
 for o in bpy.context.selected_objects:o.select_set(False)
 b.select_set(True);bpy.context.view_layer.objects.active=b
 bpy.ops.wm.save_as_mainfile(filepath=str(p))
elif args[0]=='oracle':
 names=[RICH,SIBLING,PLAIN]+([ABSENT]if IS_53 else[])
 before=snapshot(names)
 assert before['selection']==dict(active=SIBLING,selected=[SIBLING]);assert before['objects'][RICH]['smooth']==[False,False,True]
 if IS_53:
  assert all(any(before['objects'][RICH]['attrs'][n][2])for n in SHARED)
  assert not any(n in before['objects'][ABSENT]['attrs']for n in SHARED)
  assert set(SHARED)&{a.name for a in bpy.data.objects['Shade partial shared'].data.attributes}==set(SHARED)-{'.uv_select_edge'}
  assert bpy.data.objects['Shade malformed shared'].data.attributes['.uv_select_edge'].data_type=='INT'
  assert not bpy.data.objects['Shade no UV shared'].data.uv_layers and all(bpy.data.objects['Shade no UV shared'].data.attributes.get(n)is not None for n in SHARED)
 assert bpy.data.objects['Shade linked object'].library and bpy.data.objects['Shade linked mesh'].data.library and bpy.data.objects['Shade object override'].override_library
 has_mesh_override='Shade mesh override'in bpy.data.objects
 if has_mesh_override:assert bpy.data.objects['Shade mesh override'].data.override_library
 else:assert IS_53
 direct(RICH,True);smoothed=snapshot(names);direct(RICH,False);flat=snapshot(names)
 direct(PLAIN,True);plain=snapshot(names)
 absent=None
 if IS_53:direct(ABSENT,True);absent=snapshot(names)
 drift_before=record(bpy.data.objects['Shade role drift']);direct('Shade role drift',True);drift_after=record(bpy.data.objects['Shade role drift'])
 role_drift=drift_before['roles'][0]!=drift_after['roles'][0]
 if IS_53:assert role_drift, (drift_before['roles'],drift_after['roles'])
 for key in ('smoothed','flat','plain','absent'):
  snap=locals()[key]
  if snap is not None:
   for n in names:assert snap['objects'][n]['roles']==before['objects'][n]['roles'],(key,n,before['objects'][n]['roles'],snap['objects'][n]['roles'])
 Path(args[1]).write_text(json.dumps(dict(version=list(bpy.app.version),meshOverride=has_mesh_override,roleDrift=role_drift,roleDriftBefore=drift_before['roles'][0],roleDriftAfter=drift_after['roles'][0],before=before,smoothed=smoothed,flat=flat,plain=plain,absent=absent)))
elif args[0]=='inspect':
 names=[RICH,SIBLING,PLAIN]+([ABSENT]if IS_53 else[])
 Path(args[1]).write_text(json.dumps(snapshot(names)))
else:raise RuntimeError('Unknown fixture mode')
