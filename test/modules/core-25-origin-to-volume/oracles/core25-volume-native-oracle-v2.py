"""Standalone actual stock Blender Volume oracle, source-only until slot.

No product modules/guards imported. The native origin operation is sole
mutation under test; disposable authored fixture setup is independent. For
negative/diagnostic cases preserve actual native status/coordinates and
archive; FINISHED is never a product admission.
"""
import ast,bpy,hashlib,json,struct,sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
PINS={'core25-volume-native-fixture-spec.py':'90bce841180c13cecb9c2e6e371e6174c777be0ced4f4f649477446c26533ce2',
      'core23-origin-to-geometry-leaf-fixtures-v3.py':'55683cce6162339f162ddde983b40023c9dd6820f3391fa26f918661dcd9d5da',
      'core24-surface-origin-oracle-v4.py':'e10641bbf321fa0b64c11d309482c5503486a6bc582381773a4f4f130e1da5ec'}


def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def defs(name,truncate=True):
    p=HERE/name;assert sha(p)==PINS[name]
    tree=ast.parse(p.read_text(),filename=str(p));body=tree.body
    if truncate:
        stop=next(i for i,n in enumerate(body)if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets));body=body[:stop]
    ns={'__file__':str(p),'__name__':'independent_volume_oracle'}
    exec(compile(ast.Module(body=body,type_ignores=[]),str(p),'exec'),ns);return ns


spec=defs('core25-volume-native-fixture-spec.py',False)
prior=defs('core23-origin-to-geometry-leaf-fixtures-v3.py')
v4=defs('core24-surface-origin-oracle-v4.py')
POS=spec['POS'];DIAG=spec['DIAG'];PIVOTS=spec['PIVOTS']
save=prior['old']['save'];dump=prior['dump'];exact=prior['exact'];masked=prior['masked']
TARGET='ORIGIN_CENTER_OF_VOLUME'


def bits(x):return struct.pack('<f',x).hex()
def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]


def snapshot():
    r=prior['snapshot']();r['directMembership']=v4['native_membership']()
    r['raw4DLocks']={o.name:[bool(o.lock_rotation_w),bool(o.lock_rotations_4d)]for o in bpy.data.objects}
    return r


def create(case,pivot,out):
    assert case in POS or case in DIAG
    assert pivot in PIVOTS and not Path(out).exists()
    prior['old']['create']('identity-'+pivot,out)
    a=bpy.data.objects['A'];d=bpy.data.objects['D'];old=a.data;l=bpy.context.view_layer
    vs,es,fs=spec['shape'](case);m=bpy.data.meshes.new('Temporary Volume oracle mesh')
    m.from_pydata(vs,es,fs);m.update();m.materials.append(old.materials[0]);a.data=m
    assert old.users==0;bpy.data.meshes.remove(old);m.name='AMesh';a.location=spec['origin'](case)
    # Explicit fixture-only 4D lock values; raw selected XYZ identity channels
    # and every lock/delta are checked after independent native base reopen.
    a.lock_rotation_w=False;a.lock_rotations_4d=False
    uv=m.uv_layers.new(name='ProofUV')
    for i,v in enumerate(uv.uv):v.vector=(i/64.,(i%3)/4.)
    attr=m.attributes.new(name='ProofScalar',type='FLOAT',domain='POINT')
    for i,v in enumerate(attr.data):v.value=i/8.
    for e in m.edges:e.use_seam=e.index==1;e.use_edge_sharp=e.index==2
    m.vertices[1].select=True
    if len(m.polygons):m.polygons[0].use_smooth=True
    if case in ('pyramid','pyramid-reversed'):
        # Authored nonspatial signed-zero, groups and inactive raw rotation
        # channels; verify actual native archive persistence, not public JSON.
        attr.data[0].value=-0.;uv.uv[0].vector=(-0.,0.)
        g=a.vertex_groups.new(name='Locked weighted Volume');g.add([0,2],.375,'REPLACE');g.lock_weight=True
        a.rotation_quaternion=(.5,.5,.5,.5);a.rotation_axis_angle=(.75,1.,0.,0.)
        assert a.rotation_mode=='XYZ' and tuple(a.rotation_euler)==(0.,0.,0.)
    m.update();l.update();assert l.objects.get('D')==d
    for o in l.objects:o.select_set(o==d,view_layer=l)
    l.objects.active=d;l.update();save(out)


def check_base(case,pivot,r):
    vs,es,fs=spec['shape'](case);m=r['mesh']['AMesh'];a=r['objects']['A']
    assert r['pivot']==PIVOTS[pivot]and r['flags']==[False,False,False]and r['active']=='D'
    assert not a['selected'] and r['objects']['D']['selected'] and not a['hidden']
    assert m['verts']==exact([list(map(float,p))for p in vs])and m['faces']==[list(f)for f in fs]
    edges=[tuple(sorted(e))for e in m['edges']];expected=spec['expected_edges'](es,fs)
    assert len(edges)==len(set(edges))and tuple(sorted(edges))==expected
    loose=(set(tuple(sorted(e))for e in es)-set(spec['expected_edges']((),fs)))if fs else set()
    assert m['flags']==[[[True,False]for _ in vs],[[e not in loose,False]for e in edges],[[True,False]for _ in fs]]
    assert m['sharp']==[i==2 for i in range(len(edges))]and m['seam']==[i==1 for i in range(len(edges))]
    assert m['smooth']==[i==0 for i in range(len(fs))]and m['materialIndex']==[0]*len(fs)and m['mats']==['AMaterial']
    loc=list(spec['origin'](case));zero=[0.,0.,0.];one=[1.,1.,1.]
    identity=[[1.,0.,0.,loc[0]],[0.,1.,0.,loc[1]],[0.,0.,1.,loc[2]],[0.,0.,0.,1.]]
    assert a['rotationMode']=='XYZ' and a['loc']==exact(loc) and a['euler']==exact(zero) and a['scale']==exact(one)
    assert a['matrix']==exact(identity) and a['delta']==exact([zero,zero,[1.,0.,0.,0.],one])
    assert a['locks']==[[False]*3 for _ in range(3)] and r['raw4DLocks']['A']==[False,False]
    # Independent exact authored initial UV/corner and point-scalar payloads,
    # including every ordinary row and the deliberate two nonspatial -0 bits.
    rich=case in ('pyramid','pyramid-reversed')
    expected_uv=[[j/64.,(j%3)/4.]for j in range(sum(len(f)for f in fs))]
    expected_scalar=[j/8. for j in range(len(vs))]
    if rich:expected_uv[0]=[-0.,0.];expected_scalar[0]=-0.
    assert [x[0]for x in m['loops']]==[i for f in fs for i in f]
    roles=['ProofUV',True,r['version']==[4,3,2]]  # actual dual CORE24 initial roles
    assert m['uv']==[[roles,exact(expected_uv)]] and m['activeUV']==0
    assert m['activeAttr']==('ProofScalar'if r['version']==[4,3,2]else None)
    assert m['attributes']['ProofUV']==['CORNER','FLOAT2',exact(expected_uv)]
    assert m['attributes']['ProofScalar']==['POINT','FLOAT',exact(expected_scalar)]
    assert m['attributes']['position'][2]==m['verts']
    expected_owner={mesh:{'objects':[obj],'users':1,'fake':False,'library':False,'override':False}for mesh,obj in [('AMesh','A'),('DMesh','D')]}
    members=r['directMembership'];assert members=={'scene':['A','D'],'viewLayer':['A','D'],'rootCollection':['A','D'],'owner':expected_owner}
    authored=r['extraObjects']['A'];weights=r['extraMeshes']['AMesh']['weights']
    if rich:
        assert m['attributes']['ProofScalar'][2][0]==['f32','00000080'] and m['uv'][0][1][0][0]==['f32','00000080']
        assert a['quat']==exact([.5,.5,.5,.5])and a['axis']==exact([.75,1.,0.,0.])
        assert authored['groups']==[['Locked weighted Volume',0,True]] and authored['activeGroup']==0
        assert weights==[[[0,exact(.375)]]if i in (0,2)else []for i in range(len(vs))]
    else:
        assert a['quat']==exact([1.,0.,0.,0.]) and a['axis']==exact([0.,0.,1.,0.])
        assert authored['groups']==[] and authored['activeGroup']==-1 and weights==[[]for _ in vs]


def apply(case,pivot,center,archive,report_path):
    assert center in ('AUTO','MEDIAN','BOUNDS')and not Path(archive).exists()and not Path(report_path).exists()
    a=bpy.data.objects['A'];l=bpy.context.view_layer;assert bpy.context.mode=='OBJECT'
    before=snapshot();check_base(case,pivot,before)
    original=Path(bpy.data.filepath);original_sha=sha(original)
    loc=tuple(a.location);positions=tuple(tuple(v.co)for v in a.data.vertices)
    old_world=tuple(tuple(a.matrix_world@v.co)for v in a.data.vertices)
    saved=tuple((o,o.select_get(view_layer=l))for o in l.objects);active=l.objects.active
    result=None;error=None
    try:
        for o,_ in saved:o.select_set(o==a,view_layer=l)
        l.objects.active=a;assert tuple(bpy.context.selected_editable_objects)==(a,)and bpy.ops.object.origin_set.poll()
        kw={'type':TARGET}
        if center!='AUTO':kw['center']=center
        # Stock native op only. No calculated center or product guard fed in.
        try:result=sorted(bpy.ops.object.origin_set(**kw))
        except RuntimeError as e:error=str(e)
    finally:
        for o,on in saved:o.select_set(on,view_layer=l)
        l.objects.active=active;l.update()
    after=snapshot();new_loc=tuple(a.location)
    assert masked(before)==masked(after),'Unexpected protected native witness change'
    assert after['mesh']['AMesh']['attributes']['position'][2]==after['mesh']['AMesh']['verts']
    assert tuple(a.matrix_world.translation)==new_loc and sha(original)==original_sha
    delta=tuple(x-y for x,y in zip(new_loc,loc));new_world=tuple(tuple(a.matrix_world@v.co)for v in a.data.vertices)
    drift=[[x-y for x,y in zip(q,p)]for q,p in zip(new_world,old_world)];max_drift=max(abs(x)for row in drift for x in row)
    if case in POS:
        chosen=POS[case];assert result==['FINISHED']and error is None,(case,result,error)
        assert new_loc==tuple(f32(x+y)for x,y in zip(loc,chosen))
        assert after['mesh']['AMesh']['verts']==exact([[f32(x-y)for x,y in zip(p,chosen)]for p in positions])
        assert before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']and max_drift==0.
    diagnostics=spec['diagnostic_predictions'](case)
    if case=='overflow-fallback':
        # Actual observed result vs distinct predicted fallback reference and
        # geometric center; evidence is consistent with official fallback,
        # not direct branch instrumentation or a product admission claim.
        diagnostics={**diagnostics,'actualMatchesSourceFallbackReference':list(delta)==diagnostics['sourceFallbackReference'],
                     'actualMatchesGeometricVolumeCenter':list(delta)==diagnostics['geometricVolumeCenter']}
    dump(report_path,{'case':case,'mode':'exact-positive'if case in POS else'native-diagnostic-only',
                     'pivot':pivot,'requestedCenter':center,'operator':TARGET,'nativeResult':result,'nativeError':error,
                     'expectedVolumeCenterBits':[bits(x)for x in POS[case]]if case in POS else None,
                     'actualLocationDeltaBits':[bits(x)for x in delta],'worldFloat32Drift':drift,'maxAbsWorldDrift':max_drift,
                     'diagnostics':diagnostics,'originalArchiveSha256':original_sha,'before':before,'after':after})
    save(archive);assert sha(original)==original_sha


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='apply':apply(*args)
elif action=='inspect':dump(args[0],snapshot())
else:raise AssertionError(action)
