"""CORE23 identity-only native adapter, default off.

Only the reviewed leaf calls Blender's origin operator. This adapter proves
the native plan, protects raw state before/after snapshot and unpublished save,
and returns actual independently captured receipt fields. The serial server
owns the checkpoint, rollback and authenticated one-shot proof.
"""
import origin_to_geometry as leaf

base=leaf.base
typed=leaf.typed
need=leaf.need
TARGET=leaf.TARGET
KIND='ORIGIN_GEOMETRY_MOVE'
ERRORS=typed.ERRORS
PLAN_KEYS={'kind','target','object','mesh','nativeVersion','buildHash','pivot','flags','centerMode','center',
           'centerBits','count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','cursor',
           'scene','frame','subframe','archivedSelection','protectedDigest','transformBefore',
           'transformAfterExpected','worldBits','ownershipDigest'}
CONTEXT_KEYS=('nativeVersion','buildHash','pivot','flags','centerMode','cursor')
TRANSLATION=leaf.TRANSLATION_INDICES
MARK=('TARGET_TRANSLATION',)
_pending=None

def invalidate():
    global _pending
    _pending=None


def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY')=='1' and env.get('MODELER_DISABLE_ORIGIN_TO_GEOMETRY')!='1'


def command(name,data):
    need(leaf.request(data)==name,'Origin to Geometry singleton object mismatch')
    return {'target':TARGET,'object':name}


def public_build(version):
    import bpy
    # The established 4.3.2 build has unknown public provenance; do not
    # broaden the 5.3.1 stock runtime proof or claim 4.3 official build parity.
    if tuple(version)==(5,3,1):
        need(bpy.app.build_hash==b'6dba84d904e6','Unsupported official Blender 5.3.1 build')
        return '6dba84d904e6'
    build=bpy.app.build_hash
    if type(build)is bytes:build=build.decode('ascii',errors='replace')
    need(not (type(build)is str and 7<=len(build)<=40 and all(c in '0123456789abcdefABCDEF' for c in build)),
         'Unverified Blender 4.3.2 build provenance')
    return None


def mask_matrix(values):
    need(len(values)==16,'Invalid protected matrix width')
    return tuple(MARK if i in TRANSLATION else x for i,x in enumerate(values))


def mask_transform(t):
    leaf.identity_transform(t)
    return {**t,'matrix':mask_matrix(t['matrix']),'matrixBits':mask_matrix(t['matrixBits']),
            'origin':(MARK,MARK,MARK),'originBits':(MARK,MARK,MARK)}


def stable_catalog(rows):
    # Native pointers stay in the private leaf; public semantic digest keeps
    # every actual ID identity, count, fake-user bit and reference occurrence.
    names={};pointers={}
    def identity(ident):
        k,p=ident
        need((k not in names or names[k]==p) and (p not in pointers or pointers[p]==k),
             'Ambiguous native catalog semantic/pointer identity')
        names[k]=p;pointers[p]=k
        return k
    return tuple((identity(ident),users,fake,tuple((identity(owner),count)for owner,count in owners))
                 for ident,users,fake,owners in rows)


def stable_extras(data_api,captured):
    # Resolve each observed pointer and name against the *actual* current
    # collection / object / mesh inventory. Embedded scene roots need an
    # owner-qualified identity because every scene can use the same name.
    objects={o.as_pointer():typed.identity(o)for o in data_api.objects}
    meshes={m.as_pointer():typed.identity(m)for m in data_api.meshes}
    collections={c.as_pointer():typed.identity(c)for c in data_api.collections}
    for scene in data_api.scenes:
        root=scene.collection
        collections[root.as_pointer()]=('SceneRootCollection',typed.identity(scene),typed.identity(root))
    need(len(objects)==len(data_api.objects) and len(meshes)==len(data_api.meshes),
         'Ambiguous native extra owner identity')
    def coll(name,p):
        k=collections.get(p)
        need(k is not None and (k[-1] if k[0]=='SceneRootCollection' else k)[1]==name,
             'Unresolved native collection witness')
        return k
    poses=[]
    for r in captured['objectsExtra']:
        k=objects.get(r[1])
        need(k==('Object',r[0]),'Unresolved native object extra witness')
        poses.append((r[0],k,*r[2:5],tuple(coll(n,p)for n,p in r[5]),*r[6:]))
    extras=[]
    for r in captured['meshesExtra']:
        k=meshes.get(r[1])
        need(k==('Mesh',r[0]),'Unresolved native mesh extra witness')
        extras.append((r[0],k,*r[2:]))
    need(len(poses)==len(objects) and len(extras)==len(meshes),'Native extra inventory cardinality mismatch')
    return tuple(poses),tuple(extras)


def describe(context,data_api,ob,captured,version):
    raw,rest,mats=captured['full']
    semantic=typed.protected_projection(context,data_api,ob,captured['full'],captured['ownership'],
                                        captured['public'],captured['transform'])
    obj_id=typed.identity(ob);mesh_id=typed.identity(ob.data)
    owners=[];matched=0
    for r in semantic['owners']:
        if r[1]!=obj_id:
            need(r[2]!=mesh_id,'Duplicate target mesh owner in protected projection')
            owners.append(r);continue
        need(r[2]==mesh_id and r[0]==ob.name_full,'Native target protected identity mismatch')
        matched+=1
        owners.append((*r[:3],mask_matrix(r[3]),(MARK,MARK,MARK),*r[5:]))
    need(matched==1,'Expected one target protected owner')
    poses,extras=stable_extras(data_api,captured)
    inventory=stable_catalog(captured['catalog'])
    ownership={'owners':captured['ownership'],'catalog':inventory}
    protected={**semantic,'owners':tuple(owners),'targetTransform':mask_transform(captured['transform']),
               'objectsExtra':poses,'meshesExtra':extras,'catalog':inventory,'worldBits':position_bits(captured['world'])}
    cells=base.witness_cells(ob.data)
    count,topology=typed.topology_public(raw['meshes'][0],cells)
    need(leaf.raw_equal(base.position_schema(raw['meshes'][0]),captured['positions']),
         'Native original position witness mismatch')
    public={**captured['public'],'buildHash':public_build(version)}
    return {'native':captured,'public':public,'mesh':ob.data.name_full,'count':count,'topology':topology,
            'cells':cells,'protected':protected,'protectedDigest':typed.digest(protected),
            'ownership':ownership,'ownershipDigest':typed.digest(ownership)}


def position_bits(rows):
    return [typed.f32_hex(p)for p in rows]


def local_plan(captured,mode,version):
    p=captured['positions'];center=base.center_of(p,mode,version);q=base.targets_of(p,center)
    loc,world=leaf.exact_world_plan(p,leaf.identity_transform(captured['transform']),center,q)
    need(leaf.raw_equal(captured['world'],world),'Actual native world preflight mismatch')
    return center,leaf.expected_after(captured,q,loc,world)


def build_plan(context,data_api,name,data,version):
    d=command(name,data)
    ob,before,expected,mode,center=leaf.plan(context,data_api,d,version)
    read=describe(context,data_api,ob,before,version)
    recaptured=leaf.capture(context,data_api,ob,version)
    need(leaf.raw_equal(before,recaptured),'Native plan changed read-only witness')
    center=list(center)
    plan={'kind':KIND,**d,'mesh':read['mesh'],**read['public'],'center':center,'centerBits':typed.f32_hex(center),
          'count':read['count'],'witnessCells':read['cells'],'positionsBeforeBits':position_bits(before['positions']),
          'positionsAfterBits':position_bits(expected['positions']),'topology':read['topology'],
          'transformBefore':before['transform'],'transformAfterExpected':expected['transform'],
          'worldBits':position_bits(before['world']),'protectedDigest':read['protectedDigest'],
          'ownershipDigest':read['ownershipDigest']}
    need(set(plan)==PLAN_KEYS and mode==plan['centerMode'],'Origin to Geometry native plan schema mismatch')
    return plan,ob,read,expected


def preflight(context,data_api,name,data,version,env):
    global _pending
    invalidate()
    need(enabled(env),'Origin to Geometry draft disabled')
    plan,_ob,read,expected=build_plan(context,data_api,name,data,version)
    # Keep one bounded, private live-pointer capsule; never serialize RNA
    # identity or witness bytes to the client. Ordinary metadata/read can't
    # replace it; a subsequent preflight replaces and commit consumes it.
    _pending=(plan,read,expected)
    return plan


def context_meta(public):
    return {'block':None,**{k:public[k]for k in CONTEXT_KEYS}}


def mesh_meta(read,action):
    native=read['native']
    return {'block':None,'actionBlock':action,'mesh':read['mesh'],'count':read['count'],
            'witnessCells':read['cells'],'positionsBits':position_bits(native['positions']),
            'transform':native['transform'],'protectedDigest':read['protectedDigest'],
            'ownershipDigest':read['ownershipDigest'],'worldBits':position_bits(native['world'])}


def reason(e):
    return str(e).strip()[:4096] or 'Unsupported native Origin to Geometry scope'


def blocked_context(e):
    return {'block':reason(e),**dict.fromkeys(CONTEXT_KEYS)}


def blocked_mesh(e):
    return {'block':reason(e),**dict.fromkeys(('actionBlock','mesh','count','witnessCells','positionsBits','transform',
             'protectedDigest','ownershipDigest','worldBits'))}


def metadata(context,data_api,ob,version,preview=False):
    try:
        need(not preview and context.mode=='OBJECT' and leaf.cert.local_id(context.scene),
             'Read-only or unsupported native Origin to Geometry context')
        leaf.runtime(context,data_api,version)
        public={**typed.scene_public(context,version),'buildHash':public_build(version)}
        ctx=context_meta(public)
    except ERRORS as e:return blocked_context(e),blocked_mesh(e)
    try:
        need(ob is not None,'No active native mesh')
        actual,mode=leaf.strict_context(context,data_api,{'target':TARGET,'object':ob.name},version)
        need(actual==ob,'Active native mesh identity differs')
        captured=leaf.capture(context,data_api,ob,version)
        read=describe(context,data_api,ob,captured,version)
        try:
            local_plan(captured,mode,version)
            action=None
        except ERRORS as e:action=reason(e)
        return ctx,mesh_meta(read,action)
    except ERRORS as e:return ctx,blocked_mesh(e)


def verify_change(context,data_api,ob,plan,before,expected,version,native_center):
    actual=leaf.capture(context,data_api,ob,version)
    leaf.verify_after(expected,actual)
    read=describe(context,data_api,ob,actual,version)
    need(leaf.raw_equal(read['protected'],before['protected']) and leaf.raw_equal(read['ownership'],before['ownership'])
         and read['protectedDigest']==plan['protectedDigest'] and read['ownershipDigest']==plan['ownershipDigest']
         and leaf.raw_equal(read['public'],before['public']) and leaf.raw_equal(read['topology'],before['topology'])
         and read['mesh']==plan['mesh'] and read['cells']==plan['witnessCells'] and read['count']==plan['count'],
         'Actual Origin to Geometry protected native witness mismatch; rollback required')
    native={'target':TARGET,'object':ob.name,'centerMode':read['public']['centerMode'],'center':list(native_center),
            'originBeforeBits':before['native']['transform']['originBits'],'originAfterBits':actual['transform']['originBits'],
            'positionsBeforeBits':position_bits(before['native']['positions']),
            'positionsAfterBits':position_bits(actual['positions']),'worldBits':position_bits(actual['world'])}
    receipt={'native':native,'actualTransform':actual['transform'],'actualProtectedDigest':read['protectedDigest'],
             'actualOwnershipDigest':read['ownershipDigest'],'archivedSelectionBefore':before['public']['archivedSelection'],
             'archivedSelectionAfter':read['public']['archivedSelection']}
    return receipt,read


def verify_snapshot(result,plan,read):
    public=read['public'];native=read['native'];mesh=result.get('mesh')
    need(result.get('version')=='.'.join(map(str,public['nativeVersion'])) and result.get('buildHash')==public['buildHash']
         and result.get('scene')==public['scene'] and result.get('frame')==public['frame']
         and typed.same_wire(result.get('objectSelection'),public['archivedSelection'])
         and typed.same_wire(result.get('transformPivot'),{'mode':public['pivot'],'cursorWorld':public['cursor']['location']})
         and typed.same_wire(result.get('originToGeometryContext'),context_meta(public)),
         'Actual Origin to Geometry snapshot context mismatch')
    timeline=result.get('timeline')
    need(type(timeline)is dict and typed.same_wire(timeline.get('frame'),public['frame'])
         and typed.same_wire(timeline.get('subframe'),public['subframe']),
         'Actual Origin to Geometry snapshot frame mismatch')
    need(type(mesh)is dict and mesh.get('name')==plan['object'] and typed.same_wire(mesh.get('count'),read['count'])
         and typed.same_wire(mesh.get('matrix'),native['transform']['matrix'])
         and typed.same_wire(mesh.get('position'),native['transform']['origin'])
         and all(typed.same_wire(mesh.get(k),read['topology'][k])for k in ('edges','faces','hidden'))
         and typed.same_wire(mesh.get('vertices'),[[round(x,7)for x in p]for p in native['positions']]),
         'Actual Origin to Geometry snapshot pose/geometry mismatch')
    meta=mesh.get('originToGeometry')
    need(type(meta)is dict and (meta.get('actionBlock') is None or type(meta['actionBlock'])is str and 0<len(meta['actionBlock'])<=4096)
         and typed.same_wire(meta,mesh_meta(read,meta.get('actionBlock'))),
         'Actual Origin to Geometry snapshot raw metadata mismatch')


def commit(context,data_api,name,data,version,env,snapshot,save,output):
    pending=_pending
    invalidate()
    need(enabled(env),'Origin to Geometry draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict
         and type(output)is str and bool(output),'Origin to Geometry requires server-owned proof/unpublished archive')
    d=command(name,data['command'])
    plan,ob,before,expected=build_plan(context,data_api,name,d,version)
    need(typed.same_wire(plan,data['expected']),'Native Origin to Geometry plan expired; no write')
    need(pending is not None and leaf.raw_equal(pending,(plan,before,expected)),
         'Native Origin to Geometry private preflight identity expired; no write')
    native=leaf.apply(context,data_api,d,enabled=True)
    need(type(native)is dict and typed.same_wire(native.get('center'),plan['center']) and typed.f32_hex(native['center'])==plan['centerBits'],
         'Actual native Origin to Geometry center mismatch')
    result=snapshot(name)
    receipt,read=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,receipt['native']),'Actual Origin to Geometry native receipt mismatch')
    verify_snapshot(result,plan,read)
    save(output)
    result=snapshot(name)
    actual,after=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,actual['native']) and leaf.raw_equal(read,after) and leaf.raw_equal(receipt,actual),
         'Origin to Geometry save changed actual native witness; rollback required')
    verify_snapshot(result,plan,after)
    return {**result,'objectOriginToGeometry':actual}
