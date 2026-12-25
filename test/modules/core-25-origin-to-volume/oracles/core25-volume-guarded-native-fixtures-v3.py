"""Isolated real guarded leaf fixture, not authorized until native slot.

Independent stock setup/direct/raw inspector are the frozen prior Volume
oracle v2 and CORE24 negative fixture definitions. Only guarded test actions
import the separate Volume native leaf. No product worker/server/HTTP/UI.
"""
import ast,bpy,hashlib,inspect,json,sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
ROOT=HERE/'core25-origin-to-volume-native-leaf-v2-candidate'
REQUEST={'target':'ORIGIN_CENTER_OF_VOLUME','object':'A'}
PINS={'core25-volume-native-oracle-v2.py':'73ed483883a411b3458f1fe4803be27b241e092eec5e90c075462a0c2ef947dd',
      'core24-surface-leaf-native-fixtures-v2.py':'2f9165e2ebcdc0942d7e12074e45c9481cc95b45092c5dcd093fa466d010d9a9'}


def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def defs(name):
    p=HERE/name;assert sha(p)==PINS[name];tree=ast.parse(p.read_text(),filename=str(p))
    stop=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
    ns={'__file__':str(p),'__name__':'independent_volume_guarded_fixture'}
    exec(compile(ast.Module(body=tree.body[:stop],type_ignores=[]),str(p),'exec'),ns);return ns


direct=defs('core25-volume-native-oracle-v2.py')
legacy=defs('core24-surface-leaf-native-fixtures-v2.py')
spec=direct['spec'];POS=spec['POS'];DIAG=spec['DIAG']
snapshot=direct['snapshot'];save=direct['save'];dump=direct['dump'];masked=direct['masked']
DEPS=('loc-lock','rot-lock','scale-lock','parent','child','shared-mesh','linked-mesh','modifier','shape-key','unknown-string','custom-id',
      'auto-key','origin-only','skip-children','animated','incoming','negative-zero-position','nonidentity','hidden-object','vertex-cap1025','group-cap65',
      'peer-modifier','peer-object-slot')
MULTI=('two-shell-same-winding','two-shell-opposite-winding')


def multishell(case):
    # Equal exact-volume disjoint tetrahedra. No shared indices or vertices.
    # Both outside single-shell scope; second fully reversed means zero
    # algebraic total, not a legitimate physical centroid certificate.
    vertices=((0,0,0),(4,0,0),(0,4,0),(0,0,4));faces=((0,2,1),(0,1,3),(1,2,3),(2,0,3))
    other=tuple((a+4,c+4,b+4)if case==MULTI[1]else(a+4,b+4,c+4)for a,b,c in faces)
    return vertices+tuple((x+8,y,z)for x,y,z in vertices),(),faces+other


# Extend only in-memory *independent fixture namespace* for two new stock
# diagnostics. Frozen standalone direct oracle/spec and its 35-case matrix
# remain byte-identical; the actual stock mutate/check routine is reused.
original_shape=spec['shape'];original_diag=spec['diagnostic_predictions']
spec['shape']=lambda case:multishell(case)if case in MULTI else original_shape(case)
spec['diagnostic_predictions']=lambda case:({'twoDisjointClosedEqualVolumeShells':True,'secondShellReversed':case==MULTI[1],
                                           'analyticSignedVolume6':0 if case==MULTI[1]else 128,
                                           'actualCoordinatesNotPredetermined':True}if case in MULTI else original_diag(case))
direct['DIAG']={**DIAG,**dict.fromkeys(MULTI)}


def create(case,pivot,out):
    assert not Path(out).exists()
    if case in POS or case in DIAG or case in MULTI:direct['create'](case,pivot,out);return
    assert case in DEPS
    base=Path(out).with_name('unmodified-tetra.blend');assert not base.exists();direct['create']('tetra',pivot,str(base));h=sha(base)
    if case in ('peer-modifier','peer-object-slot'):
        # Real independent sibling dependency/latent material owner fixtures.
        peer=bpy.data.objects['D'];layer=bpy.context.view_layer
        if case=='peer-modifier':peer.modifiers.new('Actual peer Array','ARRAY')
        else:peer.material_slots[0].link='OBJECT'
        layer.update();save(out)
    else:legacy['create'](case,out)
    assert sha(base)==h,'Independent extra fixture modified its pristine original'


def check_original(case,pivot,r):
    if case in POS or case in DIAG or case in MULTI:direct['check_base'](case,pivot,r);return
    if case=='peer-modifier':
        assert bpy.data.objects['D'].modifiers[0].type=='ARRAY' and r['extraObjects']['D']['modifiers']==[['Actual peer Array','ARRAY']]
    elif case=='peer-object-slot':
        assert bpy.data.objects['D'].material_slots[0].link=='OBJECT' and r['objects']['D']['slots'][0][0]=='OBJECT'
    else:legacy['discriminate'](case,r)
    assert r['active']=='D' and r['objects']['D']['selected'] and not r['objects']['A']['selected']


def leaf():
    sys.path[:0]=[str(ROOT/'server/modules'/p)for p in ('core-25-origin-to-volume','core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset','core-16','core-object-delete','mesh-27')]
    import origin_to_volume_native as m
    assert Path(m.__file__).resolve()==ROOT/'server/modules/core-25-origin-to-volume/origin_to_volume_native.py'
    return m


STOCK_MARKERS={'lookup':'op=bpy.ops.object.origin_set','poll':'need(op.poll()',
               'dispatch':"need(op(type='ORIGIN_CENTER_OF_VOLUME'"}
STAGE_MARKERS={'begin':'for o,was in saved:', 'select':'if was!=(o==ob):o.select_set',
               'active':'layer.objects.active=ob'}


def trace_lines(m):
    src,start=inspect.getsourcelines(m.apply)
    def locate(markers):
        found={}
        for name,marker in markers.items():
            hits=[start+i for i,line in enumerate(src)if marker in line]
            if name=='begin':
                # Same loop header in finally; distinguish the earlier staging loop.
                assert len(hits)==2 and hits==sorted(hits);hits=hits[:1]
            assert len(hits)==1;found[name]=hits[0]
        return found
    return locate(STOCK_MARKERS),locate(STAGE_MARKERS)


def trace_call(m,attempt,record,artifact):
    # Record entries and source lines in actual leaf functions, without replacing
    # the native op, or adding a second operation. A line hit is not a C-level
    # success claim; subsequent actual state/receipt witnesses supply that.
    stock,stage=trace_lines(m);record.update({'entry':{'plan':0,'apply':0},'stock':[],'stage':[],'events':[]})
    stock_rev={line:name for name,line in stock.items()};stage_rev={line:name for name,line in stage.items()}
    def trace(frame,event,arg):
        name='apply'if frame.f_code is m.apply.__code__ else'plan'if frame.f_code is m.plan.__code__ else None
        if name is None:return None
        if event=='call':
            record['entry'][name]+=1;record['events'].append(['entry',name,frame.f_lineno,frame.f_lasti])
        if name=='apply'and event=='line':
            if frame.f_lineno in stock_rev:
                marker=stock_rev[frame.f_lineno];record['stock'].append([marker,frame.f_lineno]);record['events'].append(['stock',marker,frame.f_lineno,frame.f_lasti])
            if frame.f_lineno in stage_rev:
                marker=stage_rev[frame.f_lineno];record['stage'].append([marker,frame.f_lineno]);record['events'].append(['stage',marker,frame.f_lineno,frame.f_lasti])
        return trace
    assert sys.gettrace()is None;sys.settrace(trace)
    try:return attempt()
    finally:
        sys.settrace(None)
        # Persist original source-event evidence even if apply/trace checks
        # raise. This does not save a modified Blender archive.
        dump(artifact,record)


def require_trace(m,record,kind):
    stock,stage=trace_lines(m)
    if kind in ('positive','fault'):
        ordered=[[name,line]for name,line in stock.items()]
        # CPython can revisit the first line of a multiline call after its
        # continuation. Only one trailing dispatch-line revisit is allowed.
        # Trace line count is not C/operator invocation count.
        assert record['entry']=={'plan':1,'apply':1} and record['stock'] in (ordered,ordered+[ordered[-1]]),record
        assert [stage['begin'],stage['active']]==[next(row[1]for row in record['stage']if row[0]==key)for key in ('begin','active')]
        assert [name for name,line in record['stage']].count('active')==1
        assert all(stage[name]==line for name,line in record['stage'])
    else:
        assert record['entry']['apply']==(kind!='preflight') and record['entry']['plan']==(kind=='preflight'or kind=='apply')
        assert record['stock']==[] and record['stage']==[]


def guarded(case,pivot,archive,report):
    assert case in POS and not Path(archive).exists()and not Path(report).exists()
    original=Path(bpy.data.filepath);h=sha(original);before=snapshot();check_original(case,pivot,before);m=leaf()
    ob,b,e,source,center=m.plan(bpy.context,bpy.data,REQUEST,bpy.app.version)
    assert ob==bpy.data.objects['A'] and source=='VOLUME' and tuple(center)==POS[case]
    plan={'center':list(center),'centerSource':source,'originBeforeBits':b['transform']['originBits'],
          'originAfterBits':e['transform']['originBits'],'positionsBeforeBits':[m.typed.f32_hex(p)for p in b['positions']],
          'positionsAfterBits':[m.typed.f32_hex(p)for p in e['positions']],'worldBits':[m.typed.f32_hex(p)for p in e['world']]}
    assert snapshot()==before and sha(original)==h,'Read-only native Volume plan changed archive/witness'
    trace={};receipt=trace_call(m,lambda:m.apply(bpy.context,bpy.data,REQUEST,enabled=True),trace,report+'.trace.json');require_trace(m,trace,'positive');after=snapshot()
    assert receipt=={'target':REQUEST['target'],'object':'A',**plan}
    assert masked(before)==masked(after)and before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    assert sha(original)==h
    dump(report,{'case':case,'mode':'actual-guarded-positive','before':before,'after':after,'inputSha256':h,'plan':plan,'receipt':receipt,'executionTrace':trace});save(archive)
    assert sha(original)==h


def negative(case,pivot,reason,report,mode='reject'):
    original=Path(bpy.data.filepath);h=sha(original);before=snapshot();check_original(case,pivot,before);m=leaf()
    attempts={'preflight':lambda:m.plan(bpy.context,bpy.data,REQUEST,bpy.app.version),
              'apply':lambda:m.apply(bpy.context,bpy.data,REQUEST,enabled=True)}if mode=='reject'else{
              'default-off':lambda:m.apply(bpy.context,bpy.data,REQUEST,enabled=False)}
    refusals={};stock_trace={};execution_trace={}
    for name,attempt in attempts.items():
        trace={};execution_trace[name]=trace
        try:trace_call(m,attempt,trace,report+'.'+name+'.trace.json')
        except ValueError as e:assert reason in str(e),(case,name,reason,str(e));refusals[name]=str(e)
        else:raise AssertionError('Real unsupported Volume admission: '+case+'/'+name)
        require_trace(m,trace,name);stock_trace[name]=[line for _,line in trace['stock']]
        assert snapshot()==before and sha(original)==h,'Refused native Volume operation changed native witness or archive'
    dump(report,{'case':case,'mode':'actual-guarded-refusal'if mode=='reject'else'actual-default-off',
                 'before':before,'refusals':refusals,'stockDispatchSourceLineTrace':stock_trace,'executionTrace':execution_trace,'inputSha256':h,'unchanged':True})


def restore_original(original,h,before):
    # Test-only checkpoint owner. This is not a product server txn and never
    # writes original or unpublished output. Fresh independent reopen also
    # follows in the runner. Reload restores original selection and raw data.
    assert sha(original)==h
    assert bpy.ops.wm.open_mainfile(filepath=str(original),use_scripts=False)=={'FINISHED'}
    after=snapshot();assert after==before and sha(original)==h
    return after


def rollback(case,pivot,kind,report):
    assert case=='pyramid'and kind in ('caller-before-save','actual-peer-drift') and not Path(report).exists()
    original=Path(bpy.data.filepath);h=sha(original);before=snapshot();check_original(case,pivot,before);m=leaf()
    receipt=None;calls=[];native_capture=m.capture;error=None;trace={}
    if kind=='actual-peer-drift':
        # Test-only hook on third capture: plan has exactly two read-only
        # captures, then real stock op, then postflight capture. Alter actual
        # unrelated native peer transform before postflight witness capture.
        def injected(*args):
            calls.append(len(calls)+1)
            if len(calls)==3:
                peer=bpy.data.objects['D'];peer.location.x+=1.;bpy.context.view_layer.update()
            return native_capture(*args)
        m.capture=injected
    try:
        try:
            receipt=trace_call(m,lambda:m.apply(bpy.context,bpy.data,REQUEST,enabled=True),trace,report+'.trace.json')
            if kind=='caller-before-save':raise ValueError('TEST ONLY: caller rejected genuine native change before save')
            raise AssertionError('Protected actual peer drift was not rejected')
        except ValueError as e:
            error=str(e)
            assert ('TEST ONLY: caller rejected genuine native change before save' if kind=='caller-before-save'else'rollback required')in error
    finally:m.capture=native_capture
    require_trace(m,trace,'fault');changed=snapshot()
    assert before['objects']['A']['loc']!=changed['objects']['A']['loc'],'No real Volume mutation occurred before fault'
    assert before['objects']['A']['worldVerts']==changed['objects']['A']['worldVerts']
    if kind=='caller-before-save':assert receipt and masked(before)==masked(changed)
    else:
        assert receipt is None and calls==[1,2,3]and before['objects']['D']['loc']!=changed['objects']['D']['loc']
        assert before['active']==changed['active']=='D' and not changed['objects']['A']['selected']
    assert sha(original)==h;restored=restore_original(original,h,before)
    dump(report,{'case':case,'mode':'isolated-caller-rollback','fault':kind,'inputSha256':h,'error':error,
                 'nativeMutationBeforeFault':True,'before':before,'mutated':changed,'restored':restored,
                 'receiptBeforeCallerFailure':receipt,'captureCalls':calls,'executionTrace':trace,'archiveUnchanged':True})


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='inspect':
    case,pivot,path=args;r=snapshot();check_original(case,pivot,r);dump(path,r)
elif action=='inspect-result':dump(args[0],snapshot())
elif action=='direct':direct['apply'](*args)
elif action=='guarded':guarded(*args)
elif action=='negative':negative(*args)
elif action=='rollback':rollback(*args)
else:raise AssertionError(action)
