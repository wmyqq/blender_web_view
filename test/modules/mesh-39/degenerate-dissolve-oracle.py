"""Independent Blender native oracle, no product imports."""
import bpy,sys,bmesh,json

def make(name,problem=None):
    m=bpy.data.meshes.new(name)
    corners=[(-3,-1,0),(-2.92,-1,0),(-1,1,0),(-3,1,0),(1,-1,0),(3,-1,0),(3,1,0),(1,1,0)]
    if problem=='long':corners[1]=(-1,-1,0)
    m.from_pydata(corners,[],[(0,1,2,3),(4,5,6,7)]);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    uv=m.uv_layers.new(name='UV')
    for i,p in enumerate(uv.uv):p.vector=(i*.125,(i%4)*.25)
    pin=m.attributes.get('.pn.'+uv.name)or m.attributes.new('.pn.'+uv.name,'BOOLEAN','CORNER')
    pin.data[3].value=True
    if problem=='pin':pin.data[0].value=True
    a=m.attributes.new('Color','FLOAT_COLOR','POINT')
    for i,p in enumerate(a.data):p.color=(i*.125,.5,.25,1)
    if problem!='color':a.data[1].color=a.data[0].color
    material=bpy.data.materials.new(name);m.materials.append(material)
    other=bpy.data.materials.new(name+' other');m.materials.append(other);m.polygons[1].material_index=1
    for e in m.edges:
        if set(e.vertices)=={2,3}:e.use_seam=True;e.use_edge_sharp=True
        if problem=='sharp'and set(e.vertices)=={0,1}:e.use_edge_sharp=True
    if problem=='hide':m.vertices[0].hide=True
    if problem=='mod':o.modifiers.new('Bevel','BEVEL')
    return o

def create(path):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for name,problem in [('Edge',None),('Vertex',None),('Color conflict','color'),('Pin conflict','pin'),
        ('Sharp edge','sharp'),('Long','long'),('Hidden','hide'),('Modifier','mod')]:
        make(name,problem)
    active=bpy.data.objects['Edge'];active.select_set(True);bpy.context.view_layer.objects.active=active
    bpy.context.scene.cursor.location=(.2,.5,1.4)
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,check_existing=False)

def capture(o):
    m=o.data;uv=m.uv_layers.active
    return dict(co=[list(v.co)for v in m.vertices],edges=[list(e.vertices)for e in m.edges],faces=[list(f.vertices)for f in m.polygons],
        seam=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],
        material=[p.material_index for p in m.polygons],slots=[v.name for v in m.materials],
        colors=[list(v.color)for v in m.attributes['Color'].data],uv=[list(v.vector)for v in uv.uv],pins=[x.value for x in m.attributes['.pn.'+uv.name].data],
        uv_selection={a.name:[v.value for v in a.data]for a in m.attributes if a.name in
                      {'.uv_select_vert','.uv_select_edge','.uv_select_face'}},
        select=[[v.index for v in group if v.select]for group in (m.vertices,m.edges,m.polygons)])

def oracle(path):
    truth={}
    for name,mode in [('Edge','e'),('Vertex','v')]:
        o=bpy.data.objects[name]
        for x in bpy.context.selected_objects:x.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.context.scene.tool_settings.mesh_select_mode=tuple(x==mode for x in 'vef')
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(o.data);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table()
        if mode=='v':
            bm.verts[0].select_set(True);bm.verts[1].select_set(True)
        else:next(x for x in bm.edges if {v.index for v in x.verts}=={0,1}).select_set(True)
        bm.select_flush_mode();bmesh.update_edit_mesh(o.data)
        assert bpy.ops.mesh.dissolve_degenerate(threshold=.09)=={'FINISHED'}
        bpy.ops.object.mode_set(mode='OBJECT');truth[name]=capture(o)
    with open(path,'w')as f:json.dump(truth,f)

def check(path):
    with open(path)as f:truth=json.load(f)
    for name,want in truth.items():
        actual=capture(bpy.data.objects[name])
        assert want==actual,(name,[(k,actual[k],want[k])for k in want if actual[k]!=want[k]])
    assert all(abs(a-b)<1e-6 for a,b in zip(bpy.context.scene.cursor.location,(.2,.5,1.4)))
    assert bpy.context.view_layer.objects.active.name=='Edge'
    print('MESH39_DIRECT_NATIVE_ARCHIVE_PASS',flush=True)

command,path=sys.argv[sys.argv.index('--')+1:]
{'create':create,'oracle':oracle,'check':check}[command](path)
