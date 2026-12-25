"""Independent Blender direct-edit reference, no product imports."""
import bpy,bmesh,sys,json

def make(name,coords=None,faces=None):
    mesh=bpy.data.meshes.new(name)
    if coords is None:coords=[(-1,-1,0),(1,-1,0),(1,1,.4),(-1,1,0)]
    if faces is None:faces=[(0,1,2,3)]
    mesh.from_pydata(coords,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    return o


def authored(o):
    o.location=(1.2,2.4,-1.1);o.rotation_euler=(.4,.3,.2);o.scale=(1.1,1.4,2)
    m=o.data;uv=m.uv_layers.new(name='UV')
    for i,p in enumerate(uv.uv):p.vector=(i*.125,i*.25)
    # Blender 4.3 may lazily allocate this attribute via uv.pin; Blender
    # 5.3 does not. Allocate the same native Boolean CORNER layer explicitly.
    pin=m.attributes.get('.pn.'+uv.name) or m.attributes.new('.pn.'+uv.name,'BOOLEAN','CORNER')
    pin.data[1].value=True
    m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True;m.polygons[0].use_smooth=True
    m.materials.append(bpy.data.materials.new('Material'));m.polygons[0].material_index=0
    attrib=m.attributes.new('Corner property','FLOAT','CORNER')
    for i,v in enumerate(attrib.data):v.value=i*.25
    point=m.attributes.new('Point property','FLOAT_VECTOR','POINT')
    for i,v in enumerate(point.data):v.vector=(i*.5,1,2)
    vg=o.vertex_groups.new(name='Weights');vg.add([1,2],.25,'REPLACE')
    m.vertices[1].select=True;m.edges[0].select=True;m.polygons[0].select=False


def create(path):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    o=make('Warped');authored(o)
    # Two adjacent warped quads, a disjoint concave pentagon, an unselected
    # face sharing edge 3--4, and unrelated hidden geometry.
    multi=make('Multi',
        [(-1,-1,0),(0,-1,.12),(1,-1,-.15),(-1,0,.33),(0,0,-.4),(1,0,.27),
         (-1,1,.08),(0,1,-.22),(3,-1,.2),(5,-1,0),(5,1,.4),(4,.1,-.14),(3,1,0),
         (7,0,0),(8,0,0),(7,1,0)],
        [(0,1,4,3),(1,2,5,4),(8,9,10,11,12),(3,4,7,6),(13,14,15)])
    authored(multi)
    multi.data.polygons[4].hide=True
    for i in (13,14,15):multi.data.vertices[i].hide=True
    for e in multi.data.edges:
        if all(i>=13 for i in e.vertices):e.hide=True
    scene=bpy.context.scene;scene.cursor.location=(.5,1.1,-1.3)
    scene.tool_settings.mesh_select_mode=(True,False,False)
    scene.tool_settings.transform_pivot_point='CURSOR'
    make('Already flat',[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)])
    make('Triangle',[(-1,-1,0),(1,-1,0),(1,1,.2)],[(0,1,2)])
    make('Concave',[(-1,-1,0),(1,-1,0),(.1,0,.3),(1,1,0)])
    hidden=make('Hidden');hidden.data.vertices[0].hide=True
    mod=make('Modifier');mod.modifiers.new('Bevel','BEVEL')
    shape=make('Shape key');shape.shape_key_add(name='Basis')
    shared=make('Shared');dupe=shared.copy();dupe.name='Shared copy';bpy.context.collection.objects.link(dupe)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,check_existing=False)


def read(o):
    m=o.data;uv=m.uv_layers.active
    return dict(co=[list(v.co)for v in m.vertices],edges=[list(e.vertices)for e in m.edges],faces=[list(f.vertices)for f in m.polygons],
        seam=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],
        mat=[v.name for v in m.materials],indices=[f.material_index for f in m.polygons],
        smooth=[f.use_smooth for f in m.polygons],uv=[list(p.vector)for p in uv.uv],pins=[v.value for v in m.attributes['.pn.'+uv.name].data],
        flags=[[v.select for v in group]for group in (m.vertices,m.edges,m.polygons)],
        hidden=[[v.hide for v in group]for group in (m.vertices,m.edges,m.polygons)],
        point=[list(v.vector)for v in m.attributes['Point property'].data],
        corner=[v.value for v in m.attributes['Corner property'].data],weights=[[[g.group,g.weight]for g in v.groups]for v in m.vertices],
        objects=sorted(bpy.context.scene.objects.keys()),scenes=sorted(bpy.data.scenes.keys()),meshes=sorted(bpy.data.meshes.keys()),
        transform=[list(row)for row in o.matrix_world],cursor=list(bpy.context.scene.cursor.location),
        selection=sorted(x.name for x in bpy.context.selected_objects),active=bpy.context.view_layer.objects.active.name,
        mode=list(bpy.context.scene.tool_settings.mesh_select_mode),pivot=bpy.context.scene.tool_settings.transform_pivot_point)


CASES={'Warped':[0],'Multi':[2,0,1]}


def oracle(path, target):
    o=bpy.data.objects[target];before=read(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(o.data)
    bm.faces.ensure_lookup_table()
    for group in (bm.verts,bm.edges,bm.faces):
        for elem in group:elem.select=False
    for i in CASES[target]:bm.faces[i].select_set(True)
    bm.select_flush_mode();bm.select_history.clear()
    bmesh.update_edit_mesh(o.data,loop_triangles=False,destructive=False)
    assert bpy.ops.mesh.face_make_planar('EXEC_DEFAULT',factor=1,repeat=1)=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    before['co']=[list(v.co)for v in o.data.vertices]
    with open(path,'w')as f:json.dump(before,f)


def check(path,target):
    with open(path)as f:truth=json.load(f)
    result=read(bpy.data.objects[target])
    coords=result.pop('co')
    assert all(abs(a-b)<2e-6 for p,q in zip(coords,truth.pop('co'))for a,b in zip(p,q))
    assert truth==result,[(k,result[k],truth[k])for k in truth if result[k]!=truth[k]]
    print('MESH36_DIRECT_NATIVE_ARCHIVE_PASS',flush=True)


command,*args=sys.argv[sys.argv.index('--')+1:]
{'create':create,'oracle':oracle,'check':check}[command](*args)
