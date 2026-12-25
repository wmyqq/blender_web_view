"""Standalone direct native Origin to Geometry smoke, not yet executed."""
import bpy,json,math,struct,sys
from pathlib import Path
VERSION=tuple(bpy.app.version)
assert VERSION in ((4,3,2),(5,3,1))
assert VERSION!=(5,3,1) or bpy.app.build_hash==b'6dba84d904e6'
FLAGS=('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
FACES=[(0,2,1),(0,1,3),(1,2,3),(2,0,3)]
A=[(2,0,0),(6,0,0),(2,4,0),(2,0,2)]
D=[(1,1,0),(3,1,0),(1,2,0),(1,1,3)]
CASES={'identity-median':(False,'MEDIAN_POINT'),'identity-bounds':(False,'BOUNDING_BOX_CENTER'),
       'transformed-median':(True,'MEDIAN_POINT'),'transformed-bounds':(True,'BOUNDING_BOX_CENTER')}
FIELDS={'FLOAT':'value','INT':'value','INT8':'value','BOOLEAN':'value','FLOAT_VECTOR':'vector','FLOAT2':'vector',
        'FLOAT_COLOR':'color','BYTE_COLOR':'color','INT32_2D':'value','INT16_2D':'value'}


def bits(v):return struct.pack('<f',v).hex()


def exact(v):
    if type(v)is float:
        assert math.isfinite(v)
        return ['f32',bits(v)]
    if v is None or type(v)in (bool,int,str):return v
    if type(v)is dict:return {k:exact(x)for k,x in v.items()}
    return [exact(x)for x in v]


def save(p):
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)=={'FINISHED'}


def create(case,output):
    rotated,pivot=CASES[case]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;l=bpy.context.view_layer
    s.tool_settings.transform_pivot_point=pivot
    for k in FLAGS:setattr(s.tool_settings,k,False)
    s.cursor.location=(8.,-3.,7.);s.cursor.rotation_mode='XYZ';s.cursor.rotation_euler=(.125,.25,-.5)
    for name,verts in [('A',A),('D',D)]:
        m=bpy.data.meshes.new(name+'Mesh');m.from_pydata(verts,[],FACES);m.update()
        o=bpy.data.objects.new(name,m);s.collection.objects.link(o)
        mat=bpy.data.materials.new(name+'Material');mat.diffuse_color=(.125,.25,.5,1.);m.materials.append(mat)
        uv=m.uv_layers.new(name='ProofUV')
        for j,x in enumerate(uv.uv):x.vector=(j/16.,(j%3)/4.)
        at=m.attributes.new(name='ProofScalar',type='FLOAT',domain='POINT')
        for j,x in enumerate(at.data):x.value=j/8.
        for e in m.edges:e.use_seam=e.index==1;e.use_edge_sharp=e.index==2
        m.vertices[1].select=True;m.polygons[0].use_smooth=True
        if name=='A':
            o.location=(10.,-5.,2.)
            if rotated:o.rotation_euler=(.35,-.2,.7);o.scale=(2.,3.,4.)
        else:o.location=(-10.,3.,.5)
        m.update()
    l.update()
    d=bpy.data.objects['D']
    assert l.objects.get('D')==d,'Freshly linked sibling absent from native view layer'
    d.select_set(True);l.objects.active=d;l.update();save(output)


def mesh_record(m):
    attrs={a.name:[a.domain,a.data_type,[exact(getattr(e,FIELDS[a.data_type]))for e in a.data]]for a in m.attributes}
    return {'name':m.name,'verts':exact([list(v.co)for v in m.vertices]),
        'edges':[list(e.vertices)for e in m.edges],'faces':[list(f.vertices)for f in m.polygons],
        'loops':[[x.vertex_index,x.edge_index]for x in m.loops],
        'flags':[[[x.select,x.hide]for x in seq]for seq in (m.vertices,m.edges,m.polygons)],
        'sharp':[e.use_edge_sharp for e in m.edges],'seam':[e.use_seam for e in m.edges],
        'smooth':[f.use_smooth for f in m.polygons],'materialIndex':[f.material_index for f in m.polygons],
        'mats':[mat.name if mat else None for mat in m.materials],'attributes':attrs,
        'uv':[[[u.name,u.active_render,u.active_clone],exact([list(v.vector)for v in u.uv])]for u in m.uv_layers],
        'activeUV':m.uv_layers.active_index,'activeAttr':m.attributes.active.name if m.attributes.active else None}


def obj_record(o):
    mw=o.matrix_world
    return {'name':o.name,'mesh':o.data.name,'loc':exact(list(o.location)),'matrix':exact([list(row)for row in mw]),
        'worldVerts':exact([list(mw@v.co)for v in o.data.vertices]),'rotationMode':o.rotation_mode,
        'euler':exact(list(o.rotation_euler)),'quat':exact(list(o.rotation_quaternion)),
        'axis':exact(list(o.rotation_axis_angle)),'scale':exact(list(o.scale)),
        'delta':exact([list(o.delta_location),list(o.delta_rotation_euler),list(o.delta_rotation_quaternion),list(o.delta_scale)]),
        'locks':[list(o.lock_location),list(o.lock_rotation),list(o.lock_scale)],
        'slots':[[s.link,s.material.name if s.material else None]for s in o.material_slots],
        'activeMaterial':o.active_material_index,'hidden':o.hide_get(),'selected':o.select_get()}


def snapshot():
    s=bpy.context.scene;l=bpy.context.view_layer;c=s.cursor
    return {'version':list(VERSION),'build':bpy.app.build_hash.decode(),'scene':s.name,'frame':[s.frame_current,bits(s.frame_subframe)],
        'pivot':s.tool_settings.transform_pivot_point,'flags':[getattr(s.tool_settings,k)for k in FLAGS],
        'cursor':{'mode':c.rotation_mode,'location':exact(list(c.location)),'matrix':exact([list(row)for row in c.matrix]),
                  'euler':exact(list(c.rotation_euler)),'quat':exact(list(c.rotation_quaternion)),'axis':exact(list(c.rotation_axis_angle))},
        'active':l.objects.active.name if l.objects.active else None,
        'objects':{o.name:obj_record(o)for o in l.objects if o.type=='MESH'},
        'mesh':{m.name:mesh_record(m)for m in bpy.data.meshes},
        'materials':{m.name:[m.users,m.use_fake_user,exact(list(m.diffuse_color))]for m in bpy.data.materials},
        'inventory':sorted([v.bl_rna.identifier,v.name_full,v.users,
              sorted([u.bl_rna.identifier,u.name_full,u.user_of_id(v)]for u in users)]
              for v,users in bpy.data.user_map().items())}


def dump(path,data):Path(path).write_text(json.dumps(data,sort_keys=True,allow_nan=False),encoding='utf-8')


def masked(report):
    # Exclude only the target position payloads and translation cells, plus
    # diagnostic world positions checked independently. All others exact.
    x=json.loads(json.dumps(report));o=x['objects']['A'];del o['loc'];del o['worldVerts']
    for i in range(3):o['matrix'][i][3]='AUTHORIZED_TARGET'
    m=x['mesh']['AMesh'];del m['verts'];del m['attributes']['position'][2]
    return x


def apply(case,center,archive,report_path):
    rotated,pivot=CASES[case];s=bpy.context.scene;l=bpy.context.view_layer;a=l.objects['A']
    assert s.tool_settings.transform_pivot_point==pivot and bpy.context.mode=='OBJECT'
    before=snapshot();wb=[tuple(a.matrix_world@v.co)for v in a.data.vertices]
    raw_loc=list(a.location);raw_m=[list(row)for row in a.matrix_world]
    mode=('BOUNDS'if pivot=='BOUNDING_BOX_CENTER'else'MEDIAN')if center=='AUTO'else center
    assert mode in ('MEDIAN','BOUNDS');c=(4.,2.,1.)if mode=='BOUNDS'else(3.,1.,.5)
    saved=tuple((o,o.select_get(view_layer=l))for o in l.objects);active=l.objects.active
    try:
        for o,_ in saved:o.select_set(o==a,view_layer=l)
        l.objects.active=a
        assert tuple(bpy.context.selected_editable_objects)==(a,) and bpy.ops.object.origin_set.poll()
        kwargs={'type':'ORIGIN_GEOMETRY'}
        if center!='AUTO':kwargs['center']=center
        assert bpy.ops.object.origin_set(**kwargs)=={'FINISHED'}
    finally:
        for o,value in saved:o.select_set(value,view_layer=l)
        l.objects.active=active;l.update()
    after=snapshot();wa=[tuple(a.matrix_world@v.co)for v in a.data.vertices]
    assert masked(before)==masked(after),'Native protected fields changed'
    assert [[x[1]for x in row]for row in after['mesh']['AMesh']['verts']]==[[bits(x-y)for x,y in zip(p,c)]for p in A]
    assert after['mesh']['AMesh']['attributes']['position'][2]==after['mesh']['AMesh']['verts']
    assert list(a.location)!=raw_loc and tuple(a.matrix_world.translation)==tuple(a.location)
    if not rotated:
        assert tuple(a.location)==tuple(x+y for x,y in zip(raw_loc,c))
        assert before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    # Source-order rounded prediction is diagnostic only, never a mutation.
    f=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
    pred=[f(raw_loc[i]+f(f(f(raw_m[i][0]*c[0])+f(raw_m[i][1]*c[1]))+f(raw_m[i][2]*c[2])))for i in range(3)]
    drift=[[av[i]-bv[i]for i in range(3)]for bv,av in zip(wb,wa)]
    dump(report_path,{'case':case,'requestedCenter':center,'effectiveCenter':mode,'centerBits':[bits(v)for v in c],
       'operator':'ORIGIN_GEOMETRY','before':before,'after':after,'diagnosticLocationBits':[bits(v)for v in pred],
       'diagnosticMatchesNative':tuple(pred)==tuple(a.location),'worldFloat32Drift':drift,
       'maxAbsWorldDrift':max(abs(v)for row in drift for v in row)})
    save(archive)


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='apply':apply(*args)
elif action=='inspect':dump(args[0],snapshot())
else:raise AssertionError(action)
