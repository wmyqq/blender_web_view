"""Detached archive-copy child adapter, initial ONE pair only, no public routing.

Caller owns private job dir, actual independent subprocesses, source archive
SHA and final transaction. These functions never open the main working file
or promote a checkpoint. No execution is possible until an explicit native
scope is certified in the sibling disabled wrapper. No scripts/recovery imports.
"""
from pathlib import Path
import hashlib
import json
import os
import stat
from beautify_native_contract import (need, Refused, keys, same, canon, digest, preflight,
                                      verify_stock, verify_in_memory_stock, _angle, _context, _edit_view, cycle)
from beautify_stock_wrapper import dispatch_certified, CERTIFIED_SCOPES
from beautify_measured_protection53 import private_reference_available
from beautify_archive_capture import (owner_scope,actual_override,read_full,read_edit,edit_context,eqptr,ptr,f)

MAX_ARCHIVE=16*1024*1024
SCHEMA='BEAUTIFY_ARCHIVE_LEASE_V1'
INITIAL_PAIRS=1
PREPARED='BEAUTIFY_PREPARED_V1'
STAGED='BEAUTIFY_STAGED_V1'
REOPENED='BEAUTIFY_REOPEN_VERIFIED_V1'

def _hex(x):
    return type(x)is str and len(x)==64 and all(c in '0123456789abcdef' for c in x)

def _txt(x):
    return type(x)is str and 0<len(x)<=256 and '\0'not in x

def _nonce(x):
    return _hex(x)

def _stat(path,readonly=False):
    s=path.lstat()
    need(stat.S_ISREG(s.st_mode) and s.st_nlink==1 and s.st_uid==os.getuid() and not s.st_mode&0o077 and 0<s.st_size<=MAX_ARCHIVE,
         'archive not a private bounded ordinary file')
    if readonly:need(not(s.st_mode&0o222),'private source lease not read-only')
    return s

def _sha(path,readonly=False):
    a=_stat(path,readonly)
    # Do not follow file symlink; compare real open file against path identity.
    flags=os.O_RDONLY|getattr(os,'O_NOFOLLOW',0);fd=os.open(path,flags)
    try:
        b=os.fstat(fd)
        need((a.st_dev,a.st_ino,a.st_size)==(b.st_dev,b.st_ino,b.st_size),'archive opened different identity')
        h=hashlib.sha256();size=0
        while x:=os.read(fd,1024*1024):
            size+=len(x);need(size<=MAX_ARCHIVE,'archive exceeds copy budget');h.update(x)
        c=os.fstat(fd);d=_stat(path,readonly)
        def sig(q):return (q.st_dev,q.st_ino,q.st_size,q.st_mtime_ns,q.st_ctime_ns,q.st_mode)
        need(sig(a)==sig(b)==sig(c)==sig(d) and size==a.st_size,'archive changed during native read')
        return h.hexdigest()
    finally:os.close(fd)

def check_lease(lease,*,candidate=False):
    """Trusted-only path DTO; server must create and own this isolated dir.
    Does not prove caller authorization by path format; worker IPC private.
    """
    need(keys(lease,('schema','jobDir','sourceSha256','entry','revision','jobNonce')) and lease['schema']==SCHEMA and
         _hex(lease['sourceSha256'])and _txt(lease['entry'])and type(lease['revision'])is int and lease['revision']>=0 and
         _nonce(lease['jobNonce']) and type(lease['jobDir'])is str,'invalid trusted archive lease')
    root=Path(lease['jobDir'])
    need(root.is_absolute() and root.resolve(strict=True)==root and root.name.startswith('beautify-job-'),'not a private canonical archive job path')
    st=root.lstat();need(stat.S_ISDIR(st.st_mode) and st.st_uid==os.getuid() and not st.st_mode&0o077,'archive job dir must be private')
    source=root/'source.blend';out=root/'candidate.blend'
    # Source and output are fixed names under unique private job dir; never
    # accept arbitrary per-client filenames or version/history paths.
    need(_sha(source,True)==lease['sourceSha256'],'source archive lease SHA mismatched')
    if candidate:_stat(out,True)
    else:need(not out.exists() and not out.is_symlink(),'unpublished candidate must not exist')
    return source,out

def _process(nonce):
    need(_nonce(nonce),'trusted child launch nonce missing')
    return {'pid':os.getpid(),'nonce':nonce}

def _different(a,b):
    need(keys(a,('pid','nonce'))and keys(b,('pid','nonce')) and type(a['pid'])is int and type(b['pid'])is int and
         a['pid']>0 and b['pid']>0 and a['pid']!=b['pid'] and _nonce(a['nonce']) and _nonce(b['nonce']) and a['nonce']!=b['nonce'],
         'independent child launch identity required')

def _policy(bpy,enabled):
    # Closed at the actual outermost byte/archive boundary, even before
    # bpy is accessed. Future root-approved guard fixture may qualify exact
    # runtime case in separate candidate, never via a client/env flag alone.
    if not private_reference_available() or enabled is not True or not CERTIFIED_SCOPES:raise Refused('archive stock adapter disabled; private source qualification unavailable; no Blender access')
    need(bpy.app.background is True,'isolated Blender background required')
    rt=(tuple(bpy.app.version),bpy.app.build_hash.decode('ascii',errors='strict'),INITIAL_PAIRS)
    need(rt in CERTIFIED_SCOPES,'native initial single-pair scope not certified')

def _request(object_name,request,history):
    need(_txt(object_name) and keys(request,('mode','ids','activeFace','angle')) and request['mode']=='f' and request['angle']=='DEFAULT_180' and
         type(request['ids'])is list and len(request['ids'])==2 and all(type(i)is int and i>=0 for i in request['ids']) and len(set(request['ids']))==2 and type(request['activeFace'])is int and request['activeFace']==request['ids'][-1] and
         same(history,[['f',request['activeFace']]]),'initial exact one pair/default angle/actual singleton active history only')

def _loaded(bpy,path):
    need(Path(bpy.data.filepath).resolve(strict=True)==path,'child not independently loaded on exact leased archive copy')

def _angle_witness(bpy):
    prop=bpy.ops.mesh.beautify_fill.get_rna_type().properties['angle_limit']
    need(prop.type=='FLOAT','native angle RNA property type mismatch')
    row={'rnaDefaultAngle':f(prop.default),'rnaHardMin':f(prop.hard_min),'rnaHardMax':f(prop.hard_max),
         'explicitAngle':None,'effectiveInput':f(prop.default),'angleMode':'default'}
    _angle(row)
    return row

def _capture(bpy,object_name,request):
    owner=owner_scope(bpy)
    with actual_override(bpy,owner):
        target,summary,supplemental,pointers=read_full(bpy,owner,object_name,request)
        p=preflight(summary,object_name,request)
        need(len(p['pairs'])==INITIAL_PAIRS and p['counts']==[4,5,2,6],'only full target initial single-pair runtime scope')
    return owner,target,summary,supplemental,pointers,p

def inspect_source(bpy,lease,object_name,request,history,process_nonce,*,enabled=False):
    """First independently opened private archive, read-only preflight only."""
    _policy(bpy,enabled);_request(object_name,request,history)
    source,_=check_lease(lease);_loaded(bpy,source)
    owner,target,before,supplemental,pointers,plan=_capture(bpy,object_name,request)
    # Double actual capture catches read-side native normalization or owner
    # movement. No .blend output and no operator dispatch.
    owner2,target2,b2,s2,k2,p2=_capture(bpy,object_name,request)
    need(eqptr(target,target2)and same(before,b2)and same(supplemental,s2)and same(pointers,k2)and same(plan,p2),'read-side native scope changed')
    check_lease(lease)
    return {'schema':PREPARED,'lease':json.loads(canon(lease)),'object':object_name,'request':json.loads(canon(request)),
            'history':json.loads(canon(history)),'referenceProcess':_process(process_nonce),'summary':before,
            'protection':supplemental,'plan':plan,'publicationAuthorized':False}

def _prepared(p,lease,object_name,request,history,now):
    need(keys(p,('schema','lease','object','request','history','referenceProcess','summary','protection','plan','publicationAuthorized')) and
         p['schema']==PREPARED and p['publicationAuthorized'] is False and same(p['lease'],lease) and p['object']==object_name and
         same(p['request'],request) and same(p['history'],history),'wrong trusted source-read receipt')
    _different(p['referenceProcess'],now)

def _seed(bpy,bmesh,target,owner,request,history):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    bm=bmesh.from_edit_mesh(target.data)
    for seq in (bm.faces,bm.edges,bm.verts):
        seq.ensure_lookup_table();seq.index_update()
    # Exact real FACE selection flags, no .select raw bypass.
    need(sorted(bm.select_mode)==['FACE'],'native FACE mode unavailable')
    bm.select_history.clear()
    for seq in (bm.faces,bm.edges,bm.verts):
        for elem in seq:
            if elem.select:elem.select_set(False)
    for i in request['ids']:
        face=bm.faces[i];need(not face.hide,'selected face hidden at native seed')
        face.select_set(True)
    bm.select_flush_mode()
    bm.faces.active=bm.faces[request['activeFace']]
    for k,i in history:
        need(k=='f' and bm.faces[i].select,'actual native selected history unavailable')
        bm.select_history.add(bm.faces[i])
    # Real edit selection flush; no coordinate/topology operation.
    bmesh.update_edit_mesh(target.data,loop_triangles=False,destructive=False)
    return bm

def _run_edit(bpy,bmesh,owner,target,before,plan,request,history):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    layer=owner['layer'];tools=owner['scene'].tool_settings
    saved=[(o,o.select_get(view_layer=layer)) for o in layer.objects]
    active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode);mesh=target.data
    with actual_override(bpy,owner):
        try:
            for o,on in saved:
                want=eqptr(o,target)
                if on!=want:o.select_set(want,view_layer=layer)
            layer.objects.active=target;tools.mesh_select_mode=(False,False,True)
            need(list(bpy.context.selected_editable_objects)==[target] and eqptr(layer.objects.active,target),'native editable selection seed failed')
            need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and eqptr(target.data,mesh),'native edit entry failed')
            context0=edit_context(bpy,target,owner);_context(context0,before,plan)
            bm=_seed(bpy,bmesh,target,owner,request,history)
            eb=read_edit(bm);w=_edit_view(eb,before['meshes'][plan['mesh']],plan['seedDomains'],True)
            need(w['activeFace']==request['activeFace']and same(w['history'],history),'native active/history seed differs')
            angle=_angle_witness(bpy)
            # The sibling wrapper contains the sole stock call.
            status=dispatch_certified(bpy,enabled=True,before=before,object_name=plan['object'],
                      request=request,plan=plan,native_edit=eb,native_context=context0,angle_witness=angle)
            need(same(status,{'nativeStatus':['FINISHED'],'publicationAuthorized':False}),'unexpected stock adapter status')
            # Reacquire real actual edit mesh. No post-selection repair.
            bm=bmesh.from_edit_mesh(target.data)
            ea=read_edit(bm);context1=edit_context(bpy,target,owner);_context(context1,before,plan)
        finally:
            # Only disposable archive-copy child is touched, never main.
            try:
                if bpy.context.mode!='OBJECT':
                    need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'native edit exit failed')
            finally:
                for o,on in saved:
                    if o.select_get(view_layer=layer)!=on:o.select_set(on,view_layer=layer)
                layer.objects.active=active;tools.mesh_select_mode=oldmode;layer.update()
        need(bpy.context.mode=='OBJECT'and eqptr(target.data,mesh) and ptr(layer.objects.active)==ptr(active) and
             tuple(tools.mesh_select_mode)==oldmode and all(o.select_get(view_layer=layer) is on for o,on in saved),'original archived object/scene selection not restored')
    return eb,ea,context0,context1,angle

def verify_protected_change(before,after,mesh_name,live_after,mesh_after):
    # Only target stored face active/history/selection may change with
    # actual native edit output. Do not wildcard target mesh metadata.
    need(type(before) is dict and type(after) is dict and set(before)==set(after) and 'storedSelection'in before,
         'protected project witness schema')
    need(same({k:v for k,v in before.items() if k!='storedSelection'},
              {k:v for k,v in after.items() if k!='storedSelection'}),'protected native project changed')
    bs,as_=before['storedSelection'],after['storedSelection']
    need(type(bs)is dict and type(as_)is dict and set(bs)==set(as_) and mesh_name in bs and
         same({k:v for k,v in bs.items() if k!=mesh_name},{k:v for k,v in as_.items() if k!=mesh_name}),
         'peer stored selection history changed')
    derived={cycle(f['v']):i for i,f in enumerate(mesh_after['faces'])}
    ff=live_after['faces']
    # Map actual live BMesh face ID through its oriented cyclic vertices to
    # actual serialized mesh index. Never infer active from array order.
    def mapped(i):
        need(type(i)is int and 0<=i<len(ff),'invalid actual live face history')
        k=cycle(ff[i]['v']);need(k in derived,'actual live face absent from archive')
        return derived[k]
    expected_active=None if live_after['activeFace'] is None else mapped(live_after['activeFace'])
    hist=live_after['selectHistory'];need(all(type(h)is list and len(h)==2 and h[0]=='f' for h in hist),'unexpected native nonface output history')
    expected_history=[['f',mapped(i)] for k,i in hist]
    actual=as_[mesh_name]
    need(keys(actual,('activeFace','history','domains')) and same(actual['activeFace'],expected_active) and
         same(actual['history'],expected_history),'actual archive active/selection history differs from live native result')
    expected={'v':[i for i,x in enumerate(mesh_after['vertices']) if x['select']],
              'e':[i for i,x in enumerate(mesh_after['edges']) if x['select']],
              'f':[i for i,x in enumerate(mesh_after['faces']) if x['select']]}
    need(same(actual['domains'],expected),'actual stored selection domains differ')

def _save_candidate(bpy,out):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    need(not out.exists() and not out.is_symlink(),'candidate path already populated')
    # No external refs in supported source, no path remap, save only own
    # unpublished private candidate. Source clone permission/hash unchanged.
    old=bpy.context.preferences.filepaths.save_version
    oldmask=os.umask(0o077)
    try:
        bpy.context.preferences.filepaths.save_version=0
        need(bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False)=={'FINISHED'},'native candidate save failed')
    finally:
        try:bpy.context.preferences.filepaths.save_version=old
        finally:os.umask(oldmask)
    _loaded(bpy,out)
    out.chmod(0o400)
    return _sha(out,True)

def stage_candidate(bpy,bmesh,lease,object_name,request,history,prepared,process_nonce,*,enabled=False):
    """Second independently loaded private archive. Stock then actual raw
    postflight; save private candidate only if actual topology changed."""
    _policy(bpy,enabled);_request(object_name,request,history)
    source,out=check_lease(lease);_loaded(bpy,source);now=_process(process_nonce)
    _prepared(prepared,lease,object_name,request,history,now)
    owner,target,before,protected,live,plan=_capture(bpy,object_name,request)
    need(same(before,prepared['summary'])and same(protected,prepared['protection'])and same(plan,prepared['plan']),'source independent actual raw read mismatch')
    try:
        eb,ea,cb,ca,angle=_run_edit(bpy,bmesh,owner,target,before,plan,request,history)
        # Result capture cannot rerun source preflight: changed topology
        # could requalify or no-op; read actual new values only.
        from beautify_archive_capture import read_summary,protected as capture_protected
        with actual_override(bpy,owner):
            target2,after=read_summary(bpy,owner,object_name)
            after_protected,after_live=capture_protected(bpy,owner)
        need(eqptr(target,target2) and same(live,after_live),'actual native ID pointers changed')
        verify_protected_change(protected,after_protected,plan['mesh'],ea,after['meshes'][plan['mesh']])
        native={'case':'isolated-archive-one-pair','operator':'mesh.beautify_fill','poll':True,'dispatched':True,'prevalidated':True,'postvalidated':True,
                'nativeError':None,'nativeResult':['FINISHED'],'angle':angle,'contextBefore':cb,'contextAfter':ca,'before':before,'after':after,
                'editBefore':eb,'editAfter':ea,'independentBaseMatched':True,'inputSha256':lease['sourceSha256'],'expectedArchiveSha256':lease['sourceSha256']}
        in_memory=verify_in_memory_stock(before,object_name,request,plan,native,lease['sourceSha256'])
        need(in_memory['publicationAuthorized'] is False and in_memory['schema']=='BEAUTIFY_IN_MEMORY_ONLY_V1','invalid in-memory result')
        if not in_memory['wouldWrite']:
            check_lease(lease)
            return {'schema':STAGED,'lease':json.loads(canon(lease)),'object':object_name,'request':json.loads(canon(request)),
                    'history':json.loads(canon(history)),'process':now,'referenceProcess':prepared['referenceProcess'],'native':native,
                    'protectedBefore':protected,'protectedAfter':after_protected,'plan':plan,'inMemory':in_memory,
                    'candidateSha256':None,'publicationAuthorized':False}
        h=_save_candidate(bpy,out)
        # Verify immediate post-save actual native readback before child exit;
        # separate independent reopen remains mandatory.
        with actual_override(bpy,owner):
            again_target,again=read_summary(bpy,owner,object_name)
            again_protected,again_live=capture_protected(bpy,owner)
        need(eqptr(target,again_target) and same(again,after) and same(again_protected,after_protected) and same(again_live,live),
             'native candidate save normalized protected state')
        need(check_lease(lease,candidate=True)==(source,out) and _sha(out,True)==h,'candidate/source lease changed after save')
        return {'schema':STAGED,'lease':json.loads(canon(lease)),'object':object_name,'request':json.loads(canon(request)),
                'history':json.loads(canon(history)),'process':now,'referenceProcess':prepared['referenceProcess'],'native':native,
                'protectedBefore':protected,'protectedAfter':after_protected,'plan':plan,'inMemory':in_memory,
                'candidateSha256':h,'publicationAuthorized':False}
    except BaseException:
        # Own private filename only; main archive never supplied here. A
        # supervisor must remove the entire job on timeout/abrupt child death.
        if out.is_symlink():raise Refused('unexpected candidate symlink; parent cleanup required')
        if out.exists() and out.is_file():out.unlink()
        raise

def indexed_private_witness(certificate,reopened,reopen_protected):
    # Private actual archive rows, NOT the public state projection. Future
    # backend must compare genuine worker.display_bits/scene payload; never
    # regenerate indexed faces from canonical connectivity keys.
    name=certificate['mesh'];m=reopened['meshes'][name]
    fmap={cycle(x['v']):i for i,x in enumerate(m['faces'])}
    need(len(fmap)==len(m['faces']),'duplicate actual archived oriented face')
    pairs=[]
    for pair in certificate['pairs']:
        actual=[]
        for k in pair['newFaceKeys']:
            key=cycle(k);need(key in fmap,'actual native face key missing in archive')
            actual.append(fmap[key])
        need(len(set(actual))==len(actual)==2,'actual archive pair face IDs ambiguous')
        pairs.append({'beforeFaces':pair['sourceFaces'],'oldEdge':pair['oldDiagonal'],'newEdge':pair['actualDiagonal'],
                      'afterFaces':sorted(actual)})
    sel=reopen_protected['storedSelection'][name]
    return {'mesh':name,'verticesRaw':[x['co'] for x in m['vertices']],'edges':[x['v'] for x in m['edges']],
            'faces':[x['v'] for x in m['faces']],'loops':m['loops'],'triangles':m['triangles'],
            'pairs':pairs,'storedSelection':sel,
            'ownershipDigest':digest({'target':reopened['targetOwnership'],'ids':reopen_protected['ids'],
                'owner':reopen_protected['owner'],'materialsAndOwners':reopen_protected['materialsAndOwners']})}

def verify_candidate_reopen(bpy,lease,object_name,request,history,staged,process_nonce,*,enabled=False):
    """Third independent Blender process opened on actual candidate bytes.
    No save, no operators. Never authorizes native publication by itself.
    """
    _policy(bpy,enabled);_request(object_name,request,history)
    need(keys(staged,('schema','lease','object','request','history','process','referenceProcess','native','protectedBefore','protectedAfter','plan','inMemory','candidateSha256','publicationAuthorized')) and
         staged['schema']==STAGED and staged['publicationAuthorized'] is False and same(staged['lease'],lease)and staged['object']==object_name and
         same(staged['request'],request)and same(staged['history'],history)and _hex(staged['candidateSha256']) and
         staged['inMemory']['schema']=='BEAUTIFY_IN_MEMORY_ONLY_V1'and staged['inMemory']['wouldWrite'] is True,'invalid changed candidate stage')
    now=_process(process_nonce);_different(staged['process'],now);_different(staged['referenceProcess'],now)
    source,out=check_lease(lease,candidate=True);_loaded(bpy,out)
    need(_sha(out,True)==staged['candidateSha256'],'actual candidate readback SHA mismatch')
    owner=owner_scope(bpy)
    with actual_override(bpy,owner):
        _,reopened,reopen_protected,_=read_full(bpy,owner,object_name,request)
    need(same(reopen_protected,staged['protectedAfter']),'independent protected project reopen differs')
    verify_protected_change(staged['protectedBefore'],reopen_protected,staged['plan']['mesh'],staged['native']['editAfter'],reopened['meshes'][staged['plan']['mesh']])
    native=staged['native'];certificate=verify_stock(native['before'],object_name,request,staged['plan'],native,reopened,lease['sourceSha256'])
    need(certificate['wouldWrite'] is True and same({**certificate,'schema':'BEAUTIFY_IN_MEMORY_ONLY_V1'},staged['inMemory']),'actual reopened native certificate differs')
    check_lease(lease,candidate=True);need(_sha(out,True)==staged['candidateSha256'],'independent reopen altered candidate')
    return {'schema':REOPENED,'lease':json.loads(canon(lease)),'candidateSha256':staged['candidateSha256'],'sourceSha256':lease['sourceSha256'],
            'referenceProcess':staged['referenceProcess'],'operationProcess':staged['process'],'reopenProcess':now,
            'actualCertificate':certificate,'actualAfter':reopened,'protectedDigest':digest(reopen_protected),
            'actualIndexedWitness':indexed_private_witness(certificate,reopened,reopen_protected),
            'publicationAuthorized':False}
