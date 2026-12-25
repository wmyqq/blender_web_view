import bpy,bmesh,json,sys,math
mode,*args=sys.argv[sys.argv.index('--')+1:]
V=[(x,y,.5*max(0,x-2)+.23*max(0,y-2))for y in range(5)for x in range(5)]+[(7,0,0),(9,0,0),(8.9,2,0),(7,1.6,0)]
F=[(5*y+x,5*y+x+1,5*y+x+6,5*y+x+5)for y in range(4)for x in range(4)]+[(25,26,27,28)]
if mode=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('M35 source mesh');m.from_pydata(V,[],F);m.update()
    o=bpy.data.objects.new('Extrude witness',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
    for name,domain in [('Witness Point','POINT'),('Witness Edge','EDGE'),('Witness Face','FACE'),('Witness Corner','CORNER')]:
        a=m.attributes.new(name,'INT',domain)
        a.data.foreach_set('value',range(1,len(a.data)+1))
        b=m.attributes.new(name+' float','FLOAT',domain)
        b.data.foreach_set('value',[i*.125+1 for i in range(len(b.data))])
    for name in ('Mat A','Mat B'):m.materials.append(bpy.data.materials.new(name))
    for i,f in enumerate(m.polygons):f.material_index=i%2;f.use_smooth=bool(i%2)
    for i,e in enumerate(m.edges):e.use_seam=i%3==0;e.use_edge_sharp=i%5==0
    uv=m.uv_layers.new(name='Witness UV')
    for i,l in enumerate(m.loops):uv.uv[i].vector=(math.sin(i)*.1+i*.03,math.cos(i)*.2+i*.015);uv.pin[i].value=i%5==0
    m.attributes.active=m.attributes['Witness Point'];o.location=(.5,-.2,1.4)
    control=bpy.data.objects.new('Independent marker',None);bpy.context.collection.objects.link(control);control.location=(5,4,-3)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=args[0],check_existing=False);sys.exit(0)
o=bpy.data.objects['Extrude witness'];m=o.data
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
    selection=json.loads(args[1]);bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(m)
    for seq in (bm.faces,bm.edges,bm.verts):
        seq.ensure_lookup_table()
        for el in seq:el.select=False
    for i in selection['ids']:bm.faces[i].select_set(True)
    bm.select_flush_mode();bm.select_history.clear();bm.faces.active=bm.faces[selection['ids'][-1]];bm.select_history.add(bm.faces.active)
    bm.normal_update();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
    assert bpy.ops.mesh.extrude_region_shrink_fatten('EXEC_DEFAULT',MESH_OT_extrude_region={'use_normal_flip':False,'use_dissolve_ortho_edges':False,'mirror':False},TRANSFORM_OT_shrink_fatten={'value':selection['distance'],'use_even_offset':selection['even'],'mirror':False,'use_proportional_edit':False,'snap':False})=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT');m.attributes.active=m.attributes['Witness Point']
with open(args[0],'w') as f:json.dump(read(),f)
