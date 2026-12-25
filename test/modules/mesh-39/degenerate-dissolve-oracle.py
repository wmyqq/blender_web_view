"""Independent Blender native oracle, no product imports."""
import bpy,sys,bmesh,json

legacy=[(-3,-1,0),(-2.92,-1,0),(-1,1,0),(-3,1,0),(1,-1,0),(3,-1,0),(3,1,0),(1,1,0)]
legacy_faces=[(0,1,2,3),(4,5,6,7)]


def make(name,coords=legacy,faces=legacy_faces,wires=(),problem=None):
    m=bpy.data.meshes.new(name);coords=list(coords)
    if problem=='long':coords[1]=(-1,-1,0)
    m.from_pydata(coords,wires,faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    if faces:
        uv=m.uv_layers.new(name='UV')
        for i,p in enumerate(uv.uv):p.vector=(i*.125,(i%4)*.25)
        pin=m.attributes.get('.pn.'+uv.name) or m.attributes.new('.pn.'+uv.name,'BOOLEAN','CORNER')
        if len(pin.data):pin.data[min(3,len(pin.data)-1)].value=True
        if problem=='pin':pin.data[0].value=True
    a=m.attributes.new('Color','FLOAT_COLOR','POINT')
    for i,p in enumerate(a.data):p.color=(i*.03125,.5,.25,1)
    if problem is None and coords==legacy:a.data[1].color=a.data[0].color
    for domain in ('POINT','EDGE','FACE','CORNER'):
        a=m.attributes.new('Label '+domain,'INT',domain)
        for i,p in enumerate(a.data):p.value=i+3
        a=m.attributes.new('Float '+domain,'FLOAT',domain)
        for i,p in enumerate(a.data):p.value=i*.25+1
    for i in range(2):m.materials.append(bpy.data.materials.new(name+str(i)))
    for f in m.polygons:f.material_index=f.index%2;f.use_smooth=bool(f.index%2)
    for e in m.edges:
        e.use_seam=e.index%2==0;e.use_edge_sharp=e.index%3==0
        if problem=='sharp' and set(e.vertices)=={0,1}:e.use_edge_sharp=True
    if problem=='hide':m.vertices[0].hide=True
    if problem=='mod':o.modifiers.new('Bevel','BEVEL')
    m.attributes.active=m.attributes['Color']
    return o


def create(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name,problem in [('Edge',None),('Vertex',None),('Color conflict','color'),('Pin conflict','pin'),
        ('Sharp edge','sharp'),('Long','long'),('Hidden','hide'),('Modifier','mod'),('Control',None)]:
        make(name,problem=problem)
    # Includes a distinct unselected vertex exactly coincident with a selected
    # endpoint and an independent wire, both preserved by native identity.
    make('Shared edge',[(0,0,0),(1,0,0),(1,.01,0),(0,1,0),(2,0,0),(2,1,0),(1,0,0),(4,0,0)],
         [(0,1,2,3),(1,4,5,2)],[(6,7)])
    make('Multiple edges',[(0,0,0),(.01,0,0),(1,.1,0),(1,.9,0),(.01,1,0),(0,1,0)],
         [(0,1,2,3,4,5)])
    make('Collinear neighbor',[(0,0,0),(1,.00001,0),(2,0,0),(0,-1,0),(2,-1,0)],
         [(0,1,2),(2,0,3,4)])
    make('Wire',[(0,0,0),(.01,0,0),(1,0,0),(2,0,0)],[],[(0,1),(1,2),(2,3)])
    make('Triangle',[(0,0,0),(.01,0,0),(1,1,0)],[(0,1,2)])
    active=bpy.data.objects['Edge'];active.select_set(True);bpy.context.view_layer.objects.active=active
    bpy.context.scene.cursor.location=(.2,.5,1.4)
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,check_existing=False)


def capture(o):
    m=o.data;uv=m.uv_layers.active
    pin=m.attributes.get('.pn.'+uv.name) if uv else None
    return dict(co=[list(v.co) for v in m.vertices],edges=[list(e.vertices) for e in m.edges],faces=[list(f.vertices) for f in m.polygons],
        seam=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],
        material=[p.material_index for p in m.polygons],smooth=[p.use_smooth for p in m.polygons],slots=[v.name for v in m.materials],
        colors=[list(v.color) for v in m.attributes['Color'].data],uv=[list(v.vector) for v in uv.uv] if uv else [],
        pins=[x.value for x in pin.data] if pin is not None else [],
        attributes={a.name:(a.domain,a.data_type,[v.value for v in a.data]) for a in m.attributes if a.name.startswith(('Label ','Float '))},
        uv_selection={a.name:[v.value for v in a.data] for a in m.attributes if a.name in
                      {'.uv_select_vert','.uv_select_edge','.uv_select_face'}},
        select=[[v.index for v in group if v.select] for group in (m.vertices,m.edges,m.polygons)],
        roles=[m.attributes.active.name if m.attributes.active else None,uv.name if uv else None])


def oracle(path):
    truth={'Control':{'unchanged':capture(bpy.data.objects['Control'])}}
    for name,mode,ids,edge_pairs,threshold in [
      ('Edge','e',None,[(0,1)],.09),('Vertex','v',[1,0],None,.09),
      ('Color conflict','v',[0,1],None,.09),('Pin conflict','v',[0,1],None,.09),('Sharp edge','v',[0,1],None,.09),
      ('Shared edge','v',[1,2],None,.05),('Multiple edges','e',None,[(0,1),(4,5),(2,3)],.05),
      ('Collinear neighbor','v',[0,1,2],None,.05),
      ('Wire','e',None,[(0,1)],.05),('Triangle','e',None,[(0,1)],.05)]:
        o=bpy.data.objects[name]
        for x in bpy.context.selected_objects:x.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o
        if ids is None:ids=[next(e.index for e in o.data.edges if set(e.vertices)==set(pair)) for pair in edge_pairs]
        bpy.context.scene.tool_settings.mesh_select_mode=tuple(x==mode for x in 'vef')
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(o.data);seq=bm.verts if mode=='v' else bm.edges;seq.ensure_lookup_table()
        for i in ids:seq[i].select_set(True)
        bm.select_flush_mode();bmesh.update_edit_mesh(o.data)
        assert bpy.ops.mesh.dissolve_degenerate('EXEC_DEFAULT',threshold=threshold)=={'FINISHED'}
        bpy.ops.object.mode_set(mode='OBJECT')
        o.data.attributes.active=o.data.attributes['Color']
        truth[name]={'data':{'mode':mode,'ids':ids,'threshold':threshold},'after':capture(o)}
    with open(path,'w') as f:json.dump(truth,f)


def check(path):
    with open(path) as f:truth=json.load(f)
    for name,entry in truth.items():
        want=entry.get('after',entry.get('unchanged'))
        actual=capture(bpy.data.objects[name])
        # Geometry, properties and actual native selection, not reimplemented math.
        actual=json.loads(json.dumps(actual))
        assert want==actual,(name,[(k,actual[k],want[k]) for k in want if actual[k]!=want[k]])
    assert all(abs(a-b)<1e-6 for a,b in zip(bpy.context.scene.cursor.location,(.2,.5,1.4)))
    assert bpy.context.view_layer.objects.active.name=='Edge'
    print('MESH39_DIRECT_NATIVE_ARCHIVE_PASS',flush=True)


command,path=sys.argv[sys.argv.index('--')+1:]
{'create':create,'oracle':oracle,'check':check}[command](path)
