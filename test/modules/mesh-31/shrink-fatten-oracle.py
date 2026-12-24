"""Independent native direct-edit oracle, no imports from the worker."""
import sys,json
import bpy,bmesh

def spawn(name,primitive='cube'):
    if primitive=='tetra':
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(1,1,1),(1,-1,-1),(-1,1,-1),(-1,-1,1)],[],[(0,2,1),(0,1,3),(0,3,2),(1,2,3)])
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
        o=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(o)
    else:
        (bpy.ops.mesh.primitive_plane_add if primitive=='plane' else bpy.ops.mesh.primitive_cube_add)()
        o=bpy.context.object;o.name=o.data.name=name
    return o


CASES={'Box positive':('v',.35),'Box negative':('e',-.35),'Tetra positive':('f',.2)}
def create(path):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for k, (name, (mode,distance)) in enumerate(CASES.items()):
        o=spawn(name,'tetra' if name.startswith('Tetra') else 'cube')
        o.location=(3*k,-1.2,.4);o.rotation_euler=(.1,.72,.41);o.scale=(1.4,)*3
        m=o.data
        layer=m.uv_layers.active or m.uv_layers.new(name='UVLayer')
        for i, d in enumerate(layer.uv):d.vector=(i*.03125,i*.015625)
        for i,d in enumerate(layer.pin):d.value=i%7==0
        mat=bpy.data.materials.new(name+' material');m.materials.append(mat)
        m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
        special=m.attributes.new('test attribute','FLOAT_VECTOR','POINT')
        for i,x in enumerate(special.data):x.vector=(i*.125,.5,2)
        vg=o.vertex_groups.new(name='Web weights');vg.add([1],.5,'REPLACE')
        for x in m.vertices:x.select=x.index in (1,2)
        for x in m.edges:x.select=x.index==2
        for x in m.polygons:x.select=x.index==1
    spawn('Open','plane')
    o=spawn('Hidden');o.data.vertices[0].hide=True
    o=spawn('Modifier');o.modifiers.new('Subdiv','SUBSURF')
    o=spawn('Uneven scale');o.scale=(1,2,1)
    o=spawn('Inward');m=o.data;bm=bmesh.new();bm.from_mesh(m);bmesh.ops.reverse_faces(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
    o=spawn('Nonplanar');o.data.vertices[0].co.z+=.25
    skew=bpy.data.meshes.new('Skew pyramid')
    skew.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(.45,.30,1.4)],[],
                     [(3,2,1,0),(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
    ob=bpy.data.objects.new('Skew pyramid',skew);bpy.context.collection.objects.link(ob)
    o=spawn('Shape keys');o.shape_key_add(name='Basis')
    o=spawn('Shared');dupe=o.copy();dupe.name='Another shared';bpy.context.collection.objects.link(dupe)
    scene=bpy.context.scene;scene.cursor.location=(.4,1.1,-2)
    scene.tool_settings.mesh_select_mode=(False,True,False)
    scene.tool_settings.transform_pivot_point='CURSOR'
    scene.render.fps=27
    for ob in bpy.context.selected_objects:ob.select_set(False)
    main=bpy.data.objects['Box positive'];main.select_set(True);bpy.context.view_layer.objects.active=main
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,check_existing=False)


def capture(o):
    m=o.data;uv=m.uv_layers.active
    return dict(co=[list(v.co) for v in m.vertices],edges=[list(e.vertices) for e in m.edges],
        faces=[list(f.vertices) for f in m.polygons],materials=[x.name if x else None for x in m.materials],
        areaVolume=volume(m),faceMat=[p.material_index for p in m.polygons],
        flags=[[v.select for v in group] for group in (m.vertices,m.edges,m.polygons)],
        seams=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],
        uv=[list(dp.vector) for dp in uv.uv],pins=[x.value for x in uv.pin],
        custom=[list(a.vector) for a in m.attributes['test attribute'].data],
        groups=[[(g.group,g.weight) for g in v.groups] for v in m.vertices],
        transform=[list(row) for row in o.matrix_world])


def volume(mesh):
    bm=bmesh.new();bm.from_mesh(mesh)
    value=bm.calc_volume(signed=True);bm.free();return value


def scene():
    s=bpy.context.scene
    return dict(names=sorted(bpy.data.scenes.keys()),objects=sorted(s.objects.keys()),meshes=sorted(bpy.data.meshes.keys()),
      cursor=list(s.cursor.location),selection=sorted(o.name for o in bpy.context.selected_objects),
      active=bpy.context.view_layer.objects.active.name,fps=s.render.fps,
      mode=list(s.tool_settings.mesh_select_mode),pivot=s.tool_settings.transform_pivot_point)


def oracle(path):
    original={n:capture(bpy.data.objects[n]) for n in CASES}
    truth={'scene':scene(),'data':original}
    for name,(mode,dist) in CASES.items():
        o=bpy.data.objects[name]
        for xy in bpy.context.selected_objects:xy.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.context.scene.tool_settings.mesh_select_mode=tuple(x==mode for x in 'vef')
        assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
        assert bpy.ops.mesh.select_all(action='SELECT')=={'FINISHED'}
        assert bpy.ops.transform.shrink_fatten('EXEC_DEFAULT',value=dist,use_even_offset=False,mirror=False,
                                             use_proportional_edit=False,snap=False)=={'FINISHED'}
        bpy.ops.object.mode_set(mode='OBJECT')
        original[name]['co']=[list(v.co) for v in o.data.vertices]
        original[name]['areaVolume']=volume(o.data)
    with open(path,'w') as f:json.dump(truth,f)


def check(path):
    with open(path) as f:truth=json.load(f)
    assert truth['scene']==scene(),(truth['scene'],scene())
    for name,expected in truth['data'].items():
        actual=capture(bpy.data.objects[name])
        assert all(abs(x-y)<=2e-6 for a,b in zip(actual.pop('co'),expected.pop('co')) for x,y in zip(a,b)),name
        assert abs(actual.pop('areaVolume')-expected.pop('areaVolume'))<=3e-6,name
        assert json.loads(json.dumps(actual))==expected,(name,[(k,actual[k],expected[k]) for k in actual if json.loads(json.dumps(actual[k]))!=expected[k]])
    print('MESH31_DIRECT_NATIVE_ORACLE_AND_ARCHIVE_PASS',flush=True)


command,path=sys.argv[sys.argv.index('--')+1:]
{'create':create,'oracle':oracle,'check':check}[command](path)
