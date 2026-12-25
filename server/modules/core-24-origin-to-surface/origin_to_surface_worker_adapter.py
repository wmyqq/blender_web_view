"""CORE24 identity-only native Surface adapter, default off.

Only the reviewed leaf calls Blender's origin operator. This adapter proves
the native plan, protects raw state before/after snapshot and unpublished save,
and returns actual independently captured receipt fields. The serial server
owns the checkpoint, rollback and authenticated one-shot proof.
"""
import origin_to_surface as leaf
import origin_to_geometry_worker_adapter as shared
identity=leaf.identity

base=leaf.base
typed=leaf.typed
need=leaf.need
TARGET=leaf.TARGET
KIND='ORIGIN_SURFACE_MOVE'
ERRORS=typed.ERRORS
PLAN_KEYS={'kind','target','object','mesh','nativeVersion','buildHash','pivot','flags','centerSource','center',
           'centerBits','count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','cursor',
           'scene','frame','subframe','archivedSelection','protectedDigest','transformBefore',
           'transformAfterExpected','worldBits','ownershipDigest'}
CONTEXT_KEYS=('nativeVersion','buildHash','pivot','flags','centerSource','cursor')
_pending=None

def invalidate():
    global _pending
    _pending=None


def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE')=='1' and env.get('MODELER_DISABLE_ORIGIN_TO_SURFACE')!='1'


def command(name,data):
    need(leaf.request(data)==name,'Origin to Surface singleton object mismatch')
    return {'target':TARGET,'object':name}


def surface_public(public):
    # The leaf protects the original identity context/pivot; the public
    # Surface certificate has one independent fixed center source, not a
    # median/bounds center selector.
    p=dict(public)
    need(p.pop('centerMode',None) in ('MEDIAN','BOUNDS'),'Unsupported protected identity center context')
    return {**p,'centerSource':leaf.CENTER_SOURCE}


def capture(context,data_api,ob,version):
    count=leaf.bounded_faces(ob)
    captured=identity.capture(context,data_api,ob,version)
    leaf.faces_from_capture(captured,count)
    return captured


def describe(context,data_api,ob,captured,version):
    read=shared.describe(context,data_api,ob,captured,version)
    return {**read,'public':surface_public(read['public'])}


def local_plan(captured,version):
    p=captured['positions']
    raw=captured['full'][0]['meshes'][0]
    faces=leaf.faces_from_capture(captured,len(raw[4]))
    center=leaf.surface_center(p,faces,version)
    q=base.targets_of(p,center)
    loc,world=identity.exact_world_plan(p,identity.identity_transform(captured['transform']),center,q)
    need(identity.raw_equal(captured['world'],world),'Actual native world preflight mismatch')
    return center,identity.expected_after(captured,q,loc,world)


position_bits=shared.position_bits
public_build=shared.public_build


def build_plan(context,data_api,name,data,version):
    d=command(name,data)
    ob,before,expected,mode,center=leaf.plan(context,data_api,d,version)
    read=describe(context,data_api,ob,before,version)
    recaptured=capture(context,data_api,ob,version)
    need(identity.raw_equal(before,recaptured),'Native plan changed read-only witness')
    center=list(center)
    plan={'kind':KIND,**d,'mesh':read['mesh'],**read['public'],'center':center,'centerBits':typed.f32_hex(center),
          'count':read['count'],'witnessCells':read['cells'],'positionsBeforeBits':position_bits(before['positions']),
          'positionsAfterBits':position_bits(expected['positions']),'topology':read['topology'],
          'transformBefore':before['transform'],'transformAfterExpected':expected['transform'],
          'worldBits':position_bits(before['world']),'protectedDigest':read['protectedDigest'],
          'ownershipDigest':read['ownershipDigest']}
    need(set(plan)==PLAN_KEYS and mode==plan['centerSource'],'Origin to Surface native plan schema mismatch')
    return plan,ob,read,expected


def preflight(context,data_api,name,data,version,env):
    global _pending
    invalidate()
    need(enabled(env),'Origin to Surface draft disabled')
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
    return str(e).strip()[:4096] or 'Unsupported native Origin to Surface scope'


def blocked_context(e):
    return {'block':reason(e),**dict.fromkeys(CONTEXT_KEYS)}


def blocked_mesh(e):
    return {'block':reason(e),**dict.fromkeys(('actionBlock','mesh','count','witnessCells','positionsBits','transform',
             'protectedDigest','ownershipDigest','worldBits'))}


def metadata(context,data_api,ob,version,preview=False):
    try:
        need(not preview and context.mode=='OBJECT' and identity.cert.local_id(context.scene),
             'Read-only or unsupported native Origin to Surface context')
        identity.runtime(context,data_api,version)
        public=surface_public({**typed.scene_public(context,version),'buildHash':public_build(version)})
        ctx=context_meta(public)
    except ERRORS as e:return blocked_context(e),blocked_mesh(e)
    try:
        need(ob is not None,'No active native mesh')
        actual=leaf.strict_context(context,data_api,{'target':TARGET,'object':ob.name},version)
        need(actual==ob,'Active native mesh identity differs')
        captured=capture(context,data_api,ob,version)
        read=describe(context,data_api,ob,captured,version)
        try:
            local_plan(captured,version)
            action=None
        except ERRORS as e:action=reason(e)
        return ctx,mesh_meta(read,action)
    except ERRORS as e:return ctx,blocked_mesh(e)


def verify_change(context,data_api,ob,plan,before,expected,version,native_center):
    actual=capture(context,data_api,ob,version)
    leaf.verify_after(expected,actual)
    read=describe(context,data_api,ob,actual,version)
    need(identity.raw_equal(read['protected'],before['protected']) and identity.raw_equal(read['ownership'],before['ownership'])
         and read['protectedDigest']==plan['protectedDigest'] and read['ownershipDigest']==plan['ownershipDigest']
         and identity.raw_equal(read['public'],before['public']) and identity.raw_equal(read['topology'],before['topology'])
         and read['mesh']==plan['mesh'] and read['cells']==plan['witnessCells'] and read['count']==plan['count'],
         'Actual Origin to Surface protected native witness mismatch; rollback required')
    native={'target':TARGET,'object':ob.name,'centerSource':read['public']['centerSource'],'center':list(native_center),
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
         and typed.same_wire(result.get('originToSurfaceContext'),context_meta(public)),
         'Actual Origin to Surface snapshot context mismatch')
    timeline=result.get('timeline')
    need(type(timeline)is dict and typed.same_wire(timeline.get('frame'),public['frame'])
         and typed.same_wire(timeline.get('subframe'),public['subframe']),
         'Actual Origin to Surface snapshot frame mismatch')
    need(type(mesh)is dict and mesh.get('name')==plan['object'] and typed.same_wire(mesh.get('count'),read['count'])
         and typed.same_wire(mesh.get('matrix'),native['transform']['matrix'])
         and typed.same_wire(mesh.get('position'),native['transform']['origin'])
         and all(typed.same_wire(mesh.get(k),read['topology'][k])for k in ('edges','faces','hidden'))
         and typed.same_wire(mesh.get('vertices'),[[round(x,7)for x in p]for p in native['positions']]),
         'Actual Origin to Surface snapshot pose/geometry mismatch')
    meta=mesh.get('originToSurface')
    need(type(meta)is dict and (meta.get('actionBlock') is None or type(meta['actionBlock'])is str and 0<len(meta['actionBlock'])<=4096)
         and typed.same_wire(meta,mesh_meta(read,meta.get('actionBlock'))),
         'Actual Origin to Surface snapshot raw metadata mismatch')


def commit(context,data_api,name,data,version,env,snapshot,save,output):
    pending=_pending
    invalidate()
    need(enabled(env),'Origin to Surface draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict
         and type(output)is str and bool(output),'Origin to Surface requires server-owned proof/unpublished archive')
    d=command(name,data['command'])
    plan,ob,before,expected=build_plan(context,data_api,name,d,version)
    need(typed.same_wire(plan,data['expected']),'Native Origin to Surface plan expired; no write')
    need(pending is not None and identity.raw_equal(pending,(plan,before,expected)),
         'Native Origin to Surface private preflight identity expired; no write')
    native=leaf.apply(context,data_api,d,enabled=True)
    need(type(native)is dict and typed.same_wire(native.get('center'),plan['center']) and typed.f32_hex(native['center'])==plan['centerBits'],
         'Actual native Origin to Surface center mismatch')
    result=snapshot(name)
    receipt,read=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,receipt['native']),'Actual Origin to Surface native receipt mismatch')
    verify_snapshot(result,plan,read)
    save(output)
    result=snapshot(name)
    actual,after=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,actual['native']) and identity.raw_equal(read,after) and identity.raw_equal(receipt,actual),
         'Origin to Surface save changed actual native witness; rollback required')
    verify_snapshot(result,plan,after)
    return {**result,'objectOriginToSurface':actual}
