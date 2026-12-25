import bpy,bmesh,json,sys,math
from mathutils import Vector
mode,*args=sys.argv[sys.argv.index('--')+1:]
V=[(0,0,0),(1,0,0),(1,0,1),(0,0,1),
 (2,0,0),(2,0,1),(2.5,.2,.6),(2.2,.4,.3),(3,.2,1.5),
 (4,0,0),(4,1,.2),(5,0,0),(6,0,0),(6,1,0),(5,1,0)]
E=[(0,1),(1,2),(2,3),(4,5),(6,5),(6,7),(7,8),(9,10)]
F=[(11,12,13,14)]
if mode=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('M41 source mesh');m.from_pydata(V,E,F);m.update()
    o=bpy.data.objects.new('Spin witness',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
    for name,domain in [('Witness Point','POINT'),('Witness Edge','EDGE'),('Witness Face','FACE'),('Witness Corner','CORNER')]:
        a=m.attributes.new(name,'INT',domain)
        a.data.foreach_set('value',range(1,len(a.data)+1))
        b=m.attributes.new(name+' float','FLOAT',domain)
        b.data.foreach_set('value',[i*.125+1 for i in range(len(b.data))])
    for name in ('Mat A','Mat B'):m.materials.append(bpy.data.materials.new(name))
    for i,f in enumerate(m.polygons):f.material_index=1;f.use_smooth=True
    for i,e in enumerate(m.edges):e.use_seam=i%3==0;e.use_edge_sharp=i%5==0
    uv=m.uv_layers.new(name='Witness UV')
    for i,l in enumerate(m.loops):uv.uv[i].vector=(i/20,i/17);uv.pin[i].value=i%3==0
    m.attributes.active=m.attributes['Witness Point'];o.location=(.5,-.2,1.4)
    o.rotation_euler=(.2,.1,.05);o.scale=(2,1,1.3)
    control=bpy.data.objects.new('Independent marker',None);bpy.context.collection.objects.link(control);control.location=(5,4,-3)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=args[0],check_existing=False);sys.exit(0)
o=bpy.data.objects['Spin witness'];m=o.data
def read():
    uv=m.uv_layers['Witness UV']
    labels={name:[x.value for x in m.attributes[name].data] for name in m.attributes.keys() if name.startswith('Witness ') and name!='Witness UV'}
    return {'version':bpy.app.version_string,
      'vertices':[tuple(v.co)for v in m.vertices],'edges':[tuple(e.vertices)for e in m.edges],'faces':[tuple(f.vertices)for f in m.polygons],
      'loops':[(l.vertex_index,l.edge_index)for l in m.loops],'starts':[f.loop_start for f in m.polygons],
      'attrs':labels,'uv':[tuple(u.vector)for u in uv.uv],'pin':[u.value for u in uv.pin],
      'edgeMeta':[(e.use_seam,e.use_edge_sharp)for e in m.edges],
      'faceMeta':[(f.material_index,f.use_smooth)for f in m.polygons],
      'selected':[[el.index for el in seq if el.select]for seq in (m.vertices,m.edges,m.polygons)],
      'schema':sorted((a.name,a.domain,a.data_type)for a in m.attributes),'roles':[m.attributes.active.name,m.uv_layers.active.name,m.uv_layers.active.active_render],
      'materials':[m.name for m in m.materials],'count':[len(x)for x in (m.vertices,m.edges,m.polygons)],
      'objects':sorted(x.name for x in bpy.data.objects),'meshIDs':sorted(x.name for x in bpy.data.meshes),
      'other':tuple(bpy.data.objects['Independent marker'].location),'matrix':[[v for v in row]for row in o.matrix_world]}
if mode=='oracle':
    selection=json.loads(args[1]);bpy.context.scene.tool_settings.mesh_select_mode=tuple(k==selection['mode'] for k in 'vef')
    bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(m)
    for seq in (bm.faces,bm.edges,bm.verts):
        seq.ensure_lookup_table()
        for el in seq:el.select=False
    for i in selection['ids']:(bm.verts if selection['mode']=='v' else bm.edges)[i].select_set(True)
    bm.select_history.clear();bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
    axis=Vector(tuple(k==selection['axis'] for k in 'XYZ'));matrix=o.matrix_world.copy()
    world_axis=(matrix.to_3x3()@axis).normalized();center=matrix@Vector(selection['center'])
    assert bpy.ops.mesh.spin('EXEC_DEFAULT',steps=selection['steps'],dupli=False,angle=math.radians(selection['angle']),use_auto_merge=selection['autoMerge'],use_normal_flip=selection['flipNormals'],center=center,axis=world_axis)=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT');m.attributes.active=m.attributes['Witness Point']
with open(args[0],'w') as f:json.dump(read(),f)
