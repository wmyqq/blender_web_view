"""Independent actual CORE24 guarded leaf witness; authorized runtime only.

Existing direct v4 archive comparisons use the same independent raw witness;
extra setup/capture reuses only frozen CORE23 fixture definitions.  No product
expected state is used as an independent oracle.  Leaf is invoked for test
preflight/apply only; no server proof or rollback transaction claim.
"""
import ast,bpy,hashlib,json,struct,sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
ROOT=HERE/'core24-origin-to-surface-identity-leaf-v2-candidate'
REQUEST={'target':'ORIGIN_CENTER_OF_MASS','object':'A'}
EXTRA_POS=('rich-protected','small-shared-peer')
SHAPES={
    'source-order':([(-10,-10,0),(-7,-10,0),(-10,11,0)],[],[(0,1,2)]),
    'fma':([(-27,5,0),(-13,5,0),(-27,9,0),(-29,-8,0),(-23,-8,0),(-29,8,0)],[],[(0,1,2),(3,4,5)]),
    'tilted':([(2,0,0),(8,0,6),(2,6,0)],[],[(0,1,2)]),
    'quad':([(2,0,0),(8,0,0),(8,6,0),(2,6,0)],[],[(0,1,2,3)]),
    'normal-fallback':([(0,0,0),(2.**-30,0,0),(0,2.**-30,0)],[],[(0,1,2)]),
    'local-precision':([(2,0,0),(8,0,0),(2,6,0),(2.**-30,0,0)],[],[(0,1,2)]),
    'origin-precision':([(2,0,0),(8,0,0),(2,6,0)],[],[(0,1,2)]),
    'face-cap4097':([(2,0,0),(8,0,0),(2,6,0)],[],[(0,1,2)]*4097),
}
SHA={'core23-origin-to-geometry-leaf-fixtures-v3.py':'55683cce6162339f162ddde983b40023c9dd6820f3391fa26f918661dcd9d5da',
     'core24-surface-origin-oracle-v4.py':'e10641bbf321fa0b64c11d309482c5503486a6bc582381773a4f4f130e1da5ec'}


def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def defs(name):
    p=HERE/name;assert sha(p)==SHA[name]
    tree=ast.parse(p.read_text(),filename=str(p))
    stop=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)
              and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
    ns={'__file__':str(p),'__name__':'direct_fixture'}
    exec(compile(ast.Module(body=tree.body[:stop],type_ignores=[]),str(p),'exec'),ns);return ns


prior=defs('core23-origin-to-geometry-leaf-fixtures-v3.py')
v4=defs('core24-surface-origin-oracle-v4.py')
save=prior['old']['save'];dump=prior['dump'];exact=prior['exact']


def snapshot():
    # Prior CORE23 extended raw witness handles actual attribute string bytes,
    # vertex-group rows, inactive transforms, dependencies, shape keys etc.
    # Add same v4 independent native ownership and scene-membership witness.
    raw=prior['snapshot']();raw['directMembership']=v4['native_membership']();return raw


def masked(r):return prior['masked'](r)


def replace_mesh(a,verts,edges,faces):
    previous=a.data;material=previous.materials[0]
    mesh=bpy.data.meshes.new('Temporary Surface witness');mesh.from_pydata(verts,edges,faces);mesh.update()
    mesh.materials.append(material);a.data=mesh
    assert previous.users==0;bpy.data.meshes.remove(previous);mesh.name='AMesh'
    return mesh


def create(case,out):
    # Start from already-created actual v4 loose-triangle archive. This is a
    # disposable fixture setup only; no fixture modifies the original archive.
    assert not Path(out).exists();a=bpy.data.objects['A'];d=bpy.data.objects['D'];m=a.data
    s=bpy.context.scene;l=bpy.context.view_layer
    if case in SHAPES:
        m=replace_mesh(a,*SHAPES[case])
        if case=='origin-precision':a.location.x=2.**-30
    elif case=='rich-protected':
        g=a.vertex_groups.new(name='Locked authored');g.add([0,2],.375,'REPLACE');g.lock_weight=True
        a.rotation_quaternion=(.5,.5,.5,.5);a.rotation_axis_angle=(.75,1.,0.,0.)
        m.attributes['ProofScalar'].data[0].value=-0.;m.uv_layers['ProofUV'].uv[0].vector=(-0.,0.)
    elif case=='small-shared-peer':
        other=bpy.data.objects.new('Peer shared D',d.data);s.collection.objects.link(other);other.location=(20.,1.,.25)
    elif case=='loc-lock':a.lock_location=(True,False,False)
    elif case=='rot-lock':a.lock_rotation=(False,True,False)
    elif case=='scale-lock':a.lock_scale=(False,False,True)
    elif case=='parent':a.parent=d
    elif case=='child':d.parent=a
    elif case=='shared-mesh':
        other=bpy.data.objects.new('Shared owner',m);s.collection.objects.link(other)
    elif case=='linked-mesh':
        lib=Path(out).with_name('linked-source.blend');assert not lib.exists()
        bpy.data.libraries.write(str(lib),{m})
        with bpy.data.libraries.load(str(lib),link=True,relative=False)as(src,dst):dst.meshes=[m.name]
        linked=dst.meshes[0];assert linked.library is not None;a.data=linked
        mats=list(m.materials);assert m.users==0;bpy.data.meshes.remove(m)
        for mat in mats:
            if mat is not None and mat.users==0:bpy.data.materials.remove(mat)
    elif case=='modifier':a.modifiers.new('Native Array','ARRAY')
    elif case=='shape-key':a.shape_key_add(name='Basis',from_mix=False);a.shape_key_add(name='ProofKey',from_mix=False)
    elif case=='unknown-string':m.attributes.new(name='UnsupportedString',type='STRING',domain='POINT').data[0].value=b'proof'
    elif case=='custom-id':m['unsupported-proof']=1
    elif case=='auto-key':s.tool_settings.use_keyframe_insert_auto=True
    elif case=='origin-only':s.tool_settings.use_transform_data_origin=True
    elif case=='skip-children':s.tool_settings.use_transform_skip_children=True
    elif case=='animated':assert a.keyframe_insert(data_path='location',frame=1)
    elif case=='incoming':d.constraints.new('COPY_LOCATION').target=a
    elif case=='negative-zero-position':m.vertices[0].co.x=-0.
    elif case=='nonidentity':a.rotation_euler=(.35,-.2,.7);a.scale=(2.,3.,4.)
    elif case=='hidden-object':a.hide_set(True)
    elif case=='vertex-cap1025':
        m.vertices.add(1025-len(m.vertices));assert len(m.vertices)==1025
    elif case=='group-cap65':
        for i in range(65):a.vertex_groups.new(name=f'Actual Group {i}')
    else:raise AssertionError(case)
    if a.data.library is None:a.data.update()
    l.update()
    for o in l.objects:o.select_set(o==d,view_layer=l)
    l.objects.active=d;l.update();save(out)


def discriminate(case,r):
    # Assert authentic authored unusual state survived archive save/reopen.
    a=bpy.data.objects['A'];d=bpy.data.objects['D'];m=a.data;s=bpy.context.scene
    assert r['active']=='D' and r['objects']['D']['selected'] and not r['objects']['A']['selected']
    if case in SHAPES:
        vs,es,fs=SHAPES[case];raw=r['mesh'][m.name_full]
        assert raw['verts']==exact([list(map(float,v))for v in vs]) and raw['faces']==[list(f)for f in fs]
        if case=='origin-precision':assert a.location.x==2.**-30
    elif case=='rich-protected':
        raw=r['mesh'][m.name_full];o=r['objects']['A']
        assert raw['attributes']['ProofScalar'][2][0]==['f32','00000080'] and raw['uv'][0][1][0][0]==['f32','00000080']
        assert o['quat']==exact([.5,.5,.5,.5]) and o['axis']==exact([.75,1.,0.,0.])
        assert len(a.vertex_groups)==1 and a.vertex_groups[0].lock_weight and len(m.vertices[0].groups)==1
    elif case=='small-shared-peer':assert bpy.data.objects['Peer shared D'].data==d.data and d.data.users==2
    elif case=='loc-lock':assert a.lock_location[0]
    elif case=='rot-lock':assert a.lock_rotation[1]
    elif case=='scale-lock':assert a.lock_scale[2]
    elif case=='parent':assert a.parent==d
    elif case=='child':assert d.parent==a
    elif case=='shared-mesh':assert m.users==2 and bpy.data.objects['Shared owner'].data==m
    elif case=='linked-mesh':assert m.library is not None
    elif case=='modifier':assert a.modifiers[0].type=='ARRAY'
    elif case=='shape-key':assert len(m.shape_keys.key_blocks)==2
    elif case=='unknown-string':assert m.attributes['UnsupportedString'].data[0].value==b'proof'
    elif case=='custom-id':assert m['unsupported-proof']==1
    elif case=='auto-key':assert s.tool_settings.use_keyframe_insert_auto
    elif case=='origin-only':assert s.tool_settings.use_transform_data_origin
    elif case=='skip-children':assert s.tool_settings.use_transform_skip_children
    elif case=='animated':assert a.animation_data and a.animation_data.action
    elif case=='incoming':assert d.constraints[0].target==a
    elif case=='negative-zero-position':assert r['mesh'][m.name_full]['verts'][0][0]==['f32','00000080']
    elif case=='nonidentity':assert tuple(a.rotation_euler)!=(0.,0.,0.) and tuple(a.scale)==(2.,3.,4.)
    elif case=='hidden-object':assert a.hide_get()
    elif case=='vertex-cap1025':assert len(m.vertices)==1025
    elif case=='group-cap65':assert len(a.vertex_groups)==65


def leaf():
    sys.path[:0]=[str(ROOT/'server/modules'/p)for p in ('core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset','core-16','core-object-delete','mesh-27')]
    import origin_to_surface as mod
    assert Path(mod.__file__).resolve()==ROOT/'server/modules/core-24-origin-to-surface/origin_to_surface.py'
    return mod


def direct(case,archive,report):
    # Separate stock native comparator for newly setup positive fixtures only.
    assert case in EXTRA_POS;before=snapshot();discriminate(case,before)
    l=bpy.context.view_layer;a=bpy.data.objects['A'];saved=[(o,o.select_get(view_layer=l))for o in l.objects];active=l.objects.active
    try:
        for o,_ in saved:o.select_set(o==a,view_layer=l)
        l.objects.active=a;assert tuple(bpy.context.selected_editable_objects)==(a,)and bpy.ops.object.origin_set.poll()
        assert bpy.ops.object.origin_set(type='ORIGIN_CENTER_OF_MASS',center='MEDIAN')=={'FINISHED'}
    finally:
        for o,value in saved:o.select_set(value,view_layer=l)
        l.objects.active=active;l.update()
    after=snapshot();assert masked(before)==masked(after)
    assert before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    dump(report,{'case':case,'before':before,'after':after,'nativeResult':['FINISHED']});save(archive)


def positive(case,archive,report):
    original=Path(bpy.data.filepath);h=sha(original);before=snapshot();discriminate(case,before)
    mod=leaf();o,b,x,source,center=mod.plan(bpy.context,bpy.data,REQUEST,bpy.app.version)
    assert o==bpy.data.objects['A'] and source=='SURFACE_AREA'
    plan={'center':list(center),'centerSource':source,'originBeforeBits':b['transform']['originBits'],
          'originAfterBits':x['transform']['originBits'],'positionsBeforeBits':[mod.typed.f32_hex(p)for p in b['positions']],
          'positionsAfterBits':[mod.typed.f32_hex(p)for p in x['positions']],'worldBits':[mod.typed.f32_hex(p)for p in x['world']]}
    assert before==snapshot()and sha(original)==h,'Read-only guarded preflight changed native or input archive'
    receipt=mod.apply(bpy.context,bpy.data,REQUEST,enabled=True);after=snapshot()
    assert masked(before)==masked(after) and before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    assert receipt=={'target':REQUEST['target'],'object':'A',**plan} and sha(original)==h
    dump(report,{'case':case,'before':before,'after':after,'inputSha256':h,'plan':plan,'receipt':receipt});save(archive)


def negative(case,reason,report,mode='reject'):
    original=Path(bpy.data.filepath);h=sha(original);before=snapshot();discriminate(case,before);mod=leaf()
    attempts={'preflight':lambda:mod.plan(bpy.context,bpy.data,REQUEST,bpy.app.version),
              'apply':lambda:mod.apply(bpy.context,bpy.data,REQUEST,enabled=True)}if mode=='reject'else{
              'default-off':lambda:mod.apply(bpy.context,bpy.data,REQUEST,enabled=False)}
    refusals={}
    for name,attempt in attempts.items():
        try:attempt()
        except ValueError as e:assert reason in str(e),(case,name,str(e),reason);refusals[name]=str(e)
        else:raise AssertionError('Actual unsupported guard admitted '+case+'/'+name)
        assert snapshot()==before and sha(original)==h,'Rejected guarded operation changed native/archive'
    dump(report,{'case':case,'before':before,'refusals':refusals,'unchanged':True,'inputSha256':h})


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='inspect':
    report=snapshot();discriminate(args[0],report);dump(args[1],report)
elif action=='direct':direct(*args)
elif action=='positive':positive(*args)
elif action=='negative':negative(*args)
else:raise AssertionError(action)
