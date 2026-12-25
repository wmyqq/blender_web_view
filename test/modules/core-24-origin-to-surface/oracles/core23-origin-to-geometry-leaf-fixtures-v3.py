"""CORE23 independent actual native fixture suite, SOURCE ONLY until grant.

Reuse only frozen direct-oracle setup/witness definitions, not candidate code.
Future leaf is provided through explicit bridge functions after source freeze.
Do not execute before parent grants native slot.
"""
import ast,bpy,hashlib,importlib.util,json,math,struct,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ORACLE=HERE/'origin-to-geometry-native-oracle-v2.py'
assert hashlib.sha256(ORACLE.read_bytes()).hexdigest()=='eb8ea72a83717783dee588c900f7499a8e2f9d14d714e02a57134a399a0d8fbc'
tree=ast.parse(ORACLE.read_text(),filename=str(ORACLE))
cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)
    and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
old={'__file__':str(ORACLE),'__name__':'core23_direct_oracle_base'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(ORACLE),'exec'),old)


def exact(v):
    if type(v)is bytes:return ['bytes',v.hex()]
    if type(v)is float:
        assert math.isfinite(v);return ['f32',struct.pack('<f',v).hex()]
    if v is None or type(v)in (bool,int,str):return v
    if type(v)is dict:return {str(k):exact(x)for k,x in v.items()}
    return [exact(x)for x in v]


old['exact']=exact
old['FIELDS']['STRING']='value'
POS={'median','bounds','rich-inactive','signed-zero-protected','large-dyadic','vertex-cap1024','small-dyadic','bare-point','wire-segment','small-shared-peer'}
NEG={'loc-lock','rot-lock','scale-lock','parent','child','shared-mesh','linked-mesh','modifier','shape-key',
     'unknown-string','auto-key','origin-only','skip-children','animated','incoming','negative-zero-position',
     'no-op','overflow-origin','lost-translation','world-rounding','vertex-cap1025','nonidentity','hidden-object'}


def identity(v):
    if v is None:return None
    return [v.bl_rna.identifier,v.name_full,str(Path(bpy.path.abspath(v.library.filepath)).resolve())if v.library else None]


def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dump(p,data):Path(p).write_text(json.dumps(data,sort_keys=True,allow_nan=False),encoding='utf-8')


def setup(case,output):
    assert case in POS|NEG or case=='stale-selection'
    # Frozen successful v2 setup/save. Subsequent changes are ONLY disposable
    # fixture preparation, then a fresh archive is produced for actual test.
    old['create']('identity-bounds'if case=='bounds'else'identity-median',output)
    a=bpy.data.objects['A'];d=bpy.data.objects['D'];m=a.data;l=bpy.context.view_layer;s=bpy.context.scene
    if case in ('rich-inactive','signed-zero-protected'):
        g0=a.vertex_groups.new(name='Weighted body');g1=a.vertex_groups.new(name='Locked tip')
        g0.add([0,2],.375,'REPLACE');g1.add([1,3],.625,'REPLACE');g1.lock_weight=True
        a.rotation_quaternion=(.5,.5,.5,.5);a.rotation_axis_angle=(.75,1.,0.,0.)
        assert a.rotation_mode=='XYZ' and tuple(a.rotation_euler)==(0.,0.,0.)
        if case=='signed-zero-protected':
            m.attributes['ProofScalar'].data[0].value=-0.
            m.uv_layers['ProofUV'].uv[0].vector=(-0.,0.)
    elif case=='small-shared-peer':
        # Small actual shared *unselected peer* distinct from exclusive A.
        # 4 vertices × 2 D/E owners, real reference multiplicity, no weights.
        e=bpy.data.objects.new('Peer shared D',d.data);s.collection.objects.link(e)
        e.location=(20.,1.,.25)
    elif case in ('bare-point','wire-segment'):
        # Real native point/wire original Mesh, not a degenerate polygon;
        # retain exclusive DATA ownership and eliminate only old fixture mesh.
        source=m;mat=source.materials[0]
        m=bpy.data.meshes.new('Temporary direct wire')
        vertices=[(2.,0.,0.)]if case=='bare-point'else[(2.,0.,0.),(6.,0.,0.)]
        m.from_pydata(vertices,[]if case=='bare-point'else[(0,1)],[]);m.materials.append(mat);m.update()
        a.data=m;assert source.users==0;bpy.data.meshes.remove(source);m.name='AMesh'
    elif case=='large-dyadic':
        # Center deliberately large yet origin after compensation remains
        # representable and within existing CORE20 1000-coordinate budget.
        for v,p in zip(m.vertices,[(992,0,0),(996,0,0),(992,4,0),(992,0,2)]):v.co=p
        a.location=(-990.,-5.,2.)
    elif case=='small-dyadic':
        for v in m.vertices:v.co*=2.**-10
        a.location=(.125,-.25,.5)
    elif case in ('vertex-cap1024','vertex-cap1025'):
        n=int(case.removeprefix('vertex-cap'))
        m.vertices.add(n-len(m.vertices))
        for v in list(m.vertices)[4:]:v.co=(2.,2.,2.)
        # Existing tetra topology remains, newly added vertices are loose.
    elif case=='loc-lock':a.lock_location=(True,False,False)
    elif case=='rot-lock':a.lock_rotation=(False,True,False)
    elif case=='scale-lock':a.lock_scale=(False,False,True)
    elif case=='parent':a.parent=d
    elif case=='child':d.parent=a
    elif case=='shared-mesh':
        other=bpy.data.objects.new('Shared owner',m);s.collection.objects.link(other)
    elif case=='linked-mesh':
        lib=Path(output).with_name('linked-source.blend')
        assert not lib.exists()
        bpy.data.libraries.write(str(lib),{m})
        with bpy.data.libraries.load(str(lib),link=True,relative=False)as(src,dst):
            assert m.name in src.meshes;dst.meshes=[m.name]
        linked=dst.meshes[0];assert linked.library is not None
        a.data=linked
        # Exclusive fixture removes only own now-unused local input ID to
        # avoid conflating linked-data denial with unrelated orphan denial.
        mats=list(m.materials);assert m.users==0;bpy.data.meshes.remove(m)
        for mat in mats:
            if mat is not None and mat.users==0:bpy.data.materials.remove(mat)
    elif case=='modifier':a.modifiers.new('Native Array','ARRAY')
    elif case=='shape-key':a.shape_key_add(name='Basis',from_mix=False);a.shape_key_add(name='ProofKey',from_mix=False)
    elif case=='unknown-string':m.attributes.new(name='UnsupportedString',type='STRING',domain='POINT').data[0].value=b'proof'
    elif case=='auto-key':s.tool_settings.use_keyframe_insert_auto=True
    elif case=='origin-only':s.tool_settings.use_transform_data_origin=True
    elif case=='skip-children':s.tool_settings.use_transform_skip_children=True
    elif case=='animated':assert a.keyframe_insert(data_path='location',frame=1)
    elif case=='incoming':
        c=d.constraints.new('COPY_LOCATION');c.target=a
    elif case=='negative-zero-position':m.vertices[0].co.x=-0.
    elif case=='no-op':
        for v,p in zip(m.vertices,[(-1,-1,-1),(1,1,-1),(1,-1,1),(-1,1,1)]):v.co=p
    elif case=='overflow-origin':a.location=(1000.,-5.,2.)
    elif case=='lost-translation':
        # f32 local center tiny relative to location; origin addition can
        # lose displacement while local mesh still changes. Admission must refuse.
        for v in m.vertices:v.co*=2.**-20
        a.location=(1000.,1000.,1000.)
    elif case=='world-rounding':
        # Source float32 diagnostic predicts nonzero world drift for these
        # coordinates even at identity basis; direct oracle still required.
        for v,x in zip(m.vertices,[.1,.2,.3,.4]):v.co.x=x
        a.location=(.1,-5.,2.)
    elif case=='nonidentity':a.rotation_euler=(.35,-.2,.7);a.scale=(2.,3.,4.)
    elif case=='hidden-object':a.hide_set(True)
    # median/bounds/stale-selection use validated original tetra.
    if a.data.library is None:a.data.update()
    l.update()
    # Always preserve intentionally different saved active D; no hidden tests
    # fail just because a stale active A was accidentally selected.
    for o in l.objects:o.select_set(o==d,view_layer=l)
    l.objects.active=d;l.update();old['save'](output)


def raw_constraints(o):
    return [[c.name,c.type,identity(getattr(c,'target',None))]for c in o.constraints]


def snapshot():
    base=old['snapshot']()
    # Extend independent proof for raw groups/weights and topology role
    # boundaries missing in initial direct fixture. Stable semantic IDs not
    # pointer addresses across native archive reopen.
    base['extraObjects']={}
    for o in bpy.data.objects:
        row={'id':identity(o),'data':identity(o.data),'dataUsers':o.data.users if o.data else None,
             'parents':identity(o.parent),'children':[identity(x)for x in o.children],
             'groups':[[g.name,g.index,g.lock_weight]for g in o.vertex_groups],
             'activeGroup':o.vertex_groups.active_index,'constraints':raw_constraints(o),
             'modifiers':[[m.name,m.type]for m in o.modifiers],
             'anim':identity(o.animation_data.action)if o.animation_data else None,
             'visFlags':[o.hide_select,o.hide_viewport,o.hide_render,o.hide_get()],
             'keys':list(o.keys())}
        base['extraObjects'][o.name]=row
    base['extraMeshes']={}
    for m in bpy.data.meshes:
        base['extraMeshes'][m.name_full]={'id':identity(m),'users':m.users,
          'weights':[[[g.group,exact(g.weight)]for g in v.groups]for v in m.vertices],
          'polyLoops':[[p.loop_start,p.loop_total]for p in m.polygons],
          'uvRoles':[[u.name,u.active_render,u.active_clone]for u in m.uv_layers],
          'attrActive':m.attributes.active.name if m.attributes.active else None,
          'colorRoles':[m.color_attributes.active_color_index,m.color_attributes.render_color_index,m.color_attributes.default_color_name],
          'keys':list(m.keys()),'hasCustomNormals':m.has_custom_normals,
          'shapeKeys':[[k.name,exact([list(v.co)for v in k.data])]for k in m.shape_keys.key_blocks]if m.shape_keys else None}
    base['libraries']=[[identity(lib),lib.users,lib.is_missing]for lib in bpy.data.libraries]
    return base


def strict_after_fixture(case,report):
    a=report['objects']['A'];m=report['mesh'][a['mesh']]
    # Check fixture discriminant after fresh native reopen. Never count a
    # negative as passed if its authored unusual bit/setting vanished on save.
    if case=='negative-zero-position':assert m['verts'][0][0]==['f32','00000080']
    if case=='signed-zero-protected':
        assert m['attributes']['ProofScalar'][2][0]==['f32','00000080']
        assert m['uv'][0][1][0][0]==['f32','00000080']
    if case=='rich-inactive':
        assert a['rotationMode']=='XYZ' and a['euler']==exact([0.,0.,0.])
        assert a['quat']==exact([.5,.5,.5,.5]) and a['axis']==exact([.75,1.,0.,0.])
    if case in ('vertex-cap1024','vertex-cap1025'):
        assert len(m['verts'])==int(case.removeprefix('vertex-cap'))
    if case=='linked-mesh':assert report['extraObjects']['A']['data'][2] is not None
    if case=='bare-point':assert len(m['verts'])==1 and not m['edges'] and not m['faces']
    if case=='wire-segment':assert len(m['verts'])==2 and len(m['edges'])==1 and not m['faces']
    if case=='small-shared-peer':
        d=report['extraObjects']['D'];e=report['extraObjects']['Peer shared D']
        assert d['data']==e['data'] and d['dataUsers']==e['dataUsers']==2 and not d['groups']and not e['groups']


def masked(report):
    # Independent direct witness exact non-target effects, plus extended
    # raw group/weight/loop/ownership fields retained. No generic omission.
    return old['masked'](report)


def native_direct(case,center,blend,report_path):
    assert case in POS
    before=snapshot();strict_after_fixture(case,before)
    l=bpy.context.view_layer;a=l.objects['A']
    saved=tuple((o,o.select_get(view_layer=l))for o in l.objects);active=l.objects.active
    try:
        for o,_ in saved:o.select_set(o==a,view_layer=l)
        l.objects.active=a
        assert tuple(bpy.context.selected_editable_objects)==(a,)and bpy.ops.object.origin_set.poll()
        kw={'type':'ORIGIN_GEOMETRY'}
        if center!='AUTO':kw['center']=center
        assert bpy.ops.object.origin_set(**kw)=={'FINISHED'}
    finally:
        for o,v in saved:o.select_set(v,view_layer=l)
        l.objects.active=active;l.update()
    after=snapshot()
    assert masked(before)==masked(after)
    assert before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts'],'Positive fixture not exact world f32'
    assert before['objects']['A']['loc']!=after['objects']['A']['loc']
    dump(report_path,{'case':case,'before':before,'after':after,'center':center,'operator':'ORIGIN_GEOMETRY'})
    old['save'](blend)


def bridge_from(path):
    # Future exact internal test bridge; no generic code in operation or UI.
    # This test-only module is provided separately after actual leaf freeze.
    p=Path(path).resolve();spec=importlib.util.spec_from_file_location('core23_fixture_bridge',p)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod


def test_candidate(case,bridge_path,receipt_path,archive):
    assert case in POS
    before=snapshot();strict_after_fixture(case,before);infile=Path(bpy.data.filepath);original=digest(infile)
    bridge=bridge_from(bridge_path)
    request={'target':'ORIGIN_GEOMETRY','object':'A'}
    plan=bridge.preflight(bpy,request)
    assert snapshot()==before and digest(infile)==original,'preflight wrote native/archive'
    # Leaf-only apply must independently rebuild its native admission. No
    # artificial expected-plan comparison at this level.
    receipt=bridge.apply_native(bpy,request,enabled=True)
    after=snapshot()
    assert masked(before)==masked(after)and before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    assert digest(infile)==original,'input archive rewritten'
    dump(receipt_path,{'case':case,'before':before,'after':after,'plan':plan,'receipt':receipt})
    old['save'](archive)


def test_reject(case,bridge_path,expected_reason,report_path):
    assert case in NEG
    before=snapshot();strict_after_fixture(case,before);infile=Path(bpy.data.filepath);original=digest(infile)
    bridge=bridge_from(bridge_path);request={'target':'ORIGIN_GEOMETRY','object':'A'}
    refusals={}
    for label,attempt in [('preflight',lambda:bridge.preflight(bpy,request)),
                          ('directLeafApply',lambda:bridge.apply_native(bpy,request,enabled=True))]:
        try:attempt()
        except ValueError as e:
            assert expected_reason in str(e),(case,label,str(e),expected_reason)
            refusals[label]=str(e)
        else:raise AssertionError('Unsupported native admission unexpectedly authorized: '+case+'/'+label)
        assert snapshot()==before and digest(infile)==original,'refused native operation mutated native/archive'
    dump(report_path,{'case':case,'refusals':refusals,'before':before,'unchanged':True,'inputSha256':original})


def test_disabled(case,bridge_path,expected_reason,report_path):
    assert case in POS
    before=snapshot();original=Path(bpy.data.filepath);h=digest(original)
    bridge=bridge_from(bridge_path)
    try:bridge.apply_native(bpy,{'target':'ORIGIN_GEOMETRY','object':'A'},enabled=False)
    except ValueError as e:assert expected_reason in str(e),(str(e),expected_reason)
    else:raise AssertionError('Default off unexpectedly executed native')
    assert snapshot()==before and digest(original)==h
    dump(report_path,{'case':case,'refusal':expected_reason,'unchanged':True,'inputSha256':h})


def test_stale_selection(bridge_path,expected_reason,report_path):
    # Only if final leaf/adapter binds expected plan. Not a server proof claim.
    original=Path(bpy.data.filepath);h=digest(original);before=snapshot()
    bridge=bridge_from(bridge_path);request={'target':'ORIGIN_GEOMETRY','object':'A'}
    plan=bridge.preflight(bpy,request);assert snapshot()==before
    l=bpy.context.view_layer
    for o in l.objects:o.select_set(o.name=='A',view_layer=l)
    l.objects.active=l.objects['A'];l.update();changed=snapshot()
    assert changed!=before
    assert callable(getattr(bridge,'commit_expected',None)),'Expected-plan adapter not available; stale test not run'
    try:bridge.commit_expected(bpy,request,plan)
    except ValueError as e:assert expected_reason in str(e),(str(e),expected_reason)
    else:raise AssertionError('stale archived selection plan unexpectedly authorized')
    assert snapshot()==changed and digest(original)==h
    dump(report_path,{'case':'stale-selection','refusal':expected_reason,'unchangedAfterStaleScope':True,'inputSha256':h})


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':setup(*args)
elif action=='inspect':
    report=snapshot();strict_after_fixture(args[0],report);dump(args[1],report)
elif action=='direct':native_direct(*args)
elif action=='candidate':test_candidate(*args)
elif action=='reject':test_reject(*args)
elif action=='disabled':test_disabled(*args)
elif action=='stale-selection':test_stale_selection(*args)
else:raise AssertionError(action)
