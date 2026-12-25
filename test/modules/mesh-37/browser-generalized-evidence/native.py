import bpy,bmesh,json,sys,math
mode,*args=sys.argv[sys.argv.index('--')+1:]
V=[(0,0,0),(1,0,0),(2,0,.3),(3,0,.2),(0,1,0),(1,1,.6),(2,1,0),(3,1,.2),
  (7,0,0),(10,0,.2),(10,3,-.2),(8.5,1.2,.65),(7,3,0)]
F=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(8,9,10,11,12)]
if mode=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('M37 authored mesh');m.from_pydata(V,[],F);m.update()
    o=bpy.data.objects.new('Nonplanar witness',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
    for name,domain,base in [('Witness Point','POINT',100),('Witness Edge','EDGE',200),('Witness Face','FACE',300),('Witness Corner','CORNER',400)]:
        a=m.attributes.new(name,'INT',domain)
        a.data.foreach_set('value',range(base,base+len(a.data)))
    for mat in ('M37 A','M37 B'):m.materials.append(bpy.data.materials.new(mat))
    for i,f in enumerate(m.polygons):f.material_index=i%2;f.use_smooth=bool(i%2)
    for i,e in enumerate(m.edges): e.use_seam=i%2==0;e.use_edge_sharp=i%3==0
    uv=m.uv_layers.new(name='M37 authored UV')
    for i,l in enumerate(m.loops):uv.uv[i].vector=(i*.125,i*.0625);uv.pin[i].value=i%3==0
    m.attributes.active=m.attributes['Witness Point'];o.location=(.5,-.2,1.4)
    o.rotation_euler=(.2,.1,.05);o.scale=(1.2,.9,1.3)
    control=bpy.data.objects.new('Independent marker',None);bpy.context.collection.objects.link(control);control.location=(5,4,-3)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=args[0],check_existing=False)
    sys.exit(0)
o=bpy.data.objects['Nonplanar witness'];m=o.data
def attr(name,i):return m.attributes[name].data[i].value
def pid(i):return attr('Witness Point',i)-100
def canonical(seq):
    k=seq.index(min(seq));return seq[k:]+seq[:k]
def read():
    u=m.uv_layers['M37 authored UV']
    points=sorted([pid(v.index),tuple(v.co)] for v in m.vertices)
    edges=sorted([sorted(pid(i) for i in e.vertices),attr('Witness Edge',e.index),e.use_seam,e.use_edge_sharp] for e in m.edges)
    faces=[]
    for f in m.polygons:
        pids=canonical([pid(i) for i in f.vertices])
        corner=sorted([pid(m.loops[i].vertex_index),attr('Witness Corner',i),tuple(u.uv[i].vector),u.pin[i].value] for i in f.loop_indices)
        faces.append([attr('Witness Face',f.index)-300,pids,f.material_index,f.use_smooth,corner,f.select])
    return {'version':bpy.app.version_string,'points':points,'edges':edges,'faces':sorted(faces),
       'indexOrder':{'vertices':[pid(v.index)for v in m.vertices],
         'edges':[attr('Witness Edge',e.index)-200 if attr('Witness Edge',e.index)>=200 else None for e in m.edges],
         'faces':[attr('Witness Face',f.index)-300 for f in m.polygons]},
       'schema':sorted((a.name,a.domain,a.data_type) for a in m.attributes),
       'roles':[m.attributes.active.name,m.uv_layers.active.name,m.uv_layers.active.active_render],
       'materials':[m.name for m in m.materials],'count':[len(q)for q in (m.vertices,m.edges,m.polygons)],
       'objects':sorted(x.name for x in bpy.data.objects),'meshIDs':sorted(x.name for x in bpy.data.meshes),
       'other':tuple(bpy.data.objects['Independent marker'].location),
       'matrix':[[v for v in row]for row in o.matrix_world]}
if mode=='oracle':
    selection=json.loads(args[1]);bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(m)
    for q in (bm.faces,bm.edges,bm.verts):
        q.ensure_lookup_table()
        for el in q:el.select_set(False)
    for i in selection['ids']:bm.faces[i].select_set(True)
    bm.select_flush_mode()
    bm.faces.active=bm.faces[selection['ids'][-1]];bm.select_history.clear();bm.select_history.add(bm.faces.active)
    bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
    assert bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(selection['angle']))=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    m.attributes.active=m.attributes['Witness Point']
with open(args[0],'w') as f:json.dump(read(),f)
