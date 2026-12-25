"""CORE25 identity-only native Volume adapter, default off.

Only the reviewed leaf calls Blender's origin operator. This adapter proves
the native plan, protects raw state before/after snapshot and unpublished save,
and returns actual independently captured receipt fields. The serial server
owns the checkpoint, rollback and authenticated one-shot proof.
"""
import origin_to_volume_native as leaf
import origin_to_volume as math_guard
import origin_to_geometry_worker_adapter as shared
identity=leaf.identity

base=leaf.base
typed=leaf.typed
need=leaf.need
TARGET=leaf.TARGET
KIND='ORIGIN_VOLUME_MOVE'
ERRORS=typed.ERRORS
PLAN_KEYS={'kind','target','object','mesh','nativeVersion','buildHash','pivot','flags','centerSource','center',
           'centerBits','count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','cursor',
           'scene','frame','subframe','archivedSelection','protectedDigest','transformBefore',
           'transformAfterExpected','worldBits','ownershipDigest','shellFamily','stockTopology'}
CONTEXT_KEYS=('nativeVersion','buildHash','pivot','flags','centerSource','cursor')
_pending=None

def invalidate():
    global _pending
    _pending=None


def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_ORIGIN_TO_VOLUME')=='1' and env.get('MODELER_DISABLE_ORIGIN_TO_VOLUME')!='1'


def command(name,data):
    need(leaf.request(data)==name,'Origin to Volume singleton object mismatch')
    return {'target':TARGET,'object':name}


def volume_public(public):
    # The leaf protects the original identity context/pivot; the public
    # Volume certificate has one independent fixed center source, not a
    # median/bounds center selector.
    p=dict(public)
    need(p.pop('centerMode',None) in ('MEDIAN','BOUNDS'),'Unsupported protected identity center context')
    return {**p,'centerSource':leaf.CENTER_SOURCE}


def runtime(context,data_api,version):
    identity.runtime(context,data_api,version)
    import bpy
    need((tuple(version)==(4,3,2) and bpy.app.build_hash==b'Unknown') or
         (tuple(version)==(5,3,1) and bpy.app.build_hash==b'6dba84d904e6'),
         'Unsupported certified Origin to Volume runtime build')


def capture(context,data_api,ob,version):
    runtime(context,data_api,version)
    return leaf.capture(context,data_api,ob,version)


def shell_from_capture(captured):
    p=captured['positions']
    raw=captured['full'][0]['meshes'][0]
    count=(len(p),len(raw[3]),len(raw[4]),3*len(raw[4]))
    positions,edges,faces=leaf.topology_from_capture(captured,count)
    return math_guard.prove_shell(positions,edges,faces)


def describe(context,data_api,ob,captured,version):
    read=shared.describe(context,data_api,ob,captured,version)
    # Independently classify actual raw shell, even if now centered/no-op.
    family=shell_from_capture(captured).family
    return {**read,'public':volume_public(read['public']),'shellFamily':family}


def local_plan(captured,version):
    shell=shell_from_capture(captured)
    prospective=math_guard.volume_plan(captured['positions'],shell.edges,shell.faces,
                                      identity.identity_transform(captured['transform']),version)
    need(prospective.certificate.shell.family==shell.family and
         identity.raw_equal(captured['world'],prospective.world_before_and_after),
         'Actual native Volume world/family preflight mismatch')
    return prospective.certificate.center,identity.expected_after(captured,prospective.positions_after,
           prospective.origin_after,prospective.world_before_and_after)


position_bits=shared.position_bits
public_build=shared.public_build


def stock_enabled(env):
    # Use the actual CORE21 gate and its exact existing serializer. Import
    # lazily after worker startup; the old module is not changed.
    if env.get('MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH')!='1':return False
    import auto_smooth_worker_adapter as stock
    return stock.enabled(env)


def stock_source(result,enabled):
    mesh=result.get('mesh') or {}
    if not enabled:
        need('objectAutoSmooth' not in mesh and 'objectAutoSmoothContext' not in result
             and 'objectAutoSmoothCapability' not in result,'Unexpected inactive native Auto Smooth publication')
        return None
    source=mesh.get('objectAutoSmooth')
    need(type(source)is dict,'Missing native Auto Smooth source publication')
    if source.get('block') is not None:
        need(set(source)=={'block','canAdd'} and type(source['block'])is str and bool(source['block'].strip())
             and len(source['block'])<=4096 and source['canAdd'] is False,'Malformed blocked native Auto Smooth source')
        return None
    need(set(source)=={'block','canAdd','mesh','count','loopCount','faceCount','smoothBefore','modifierStack',
         'sharpEdgesBefore','topologyDigest','sourceDigest','protectedDigest'} and source['canAdd'] is True
         and source['modifierStack']==[],'Unsupported healthy native Auto Smooth source')
    return source


def stock_capture(ob,result,source,version):
    import bpy
    import auto_smooth_worker_adapter as stock
    need(tuple(version)==(5,3,1) and bpy.app.build_hash==b'6dba84d904e6',
         'Unexpected healthy native Auto Smooth runtime')
    # Real CORE21 capability/context, not the presence of a public truthy
    # flag. Re-read the stock asset and exact captured context independently.
    need(typed.same_wire(result.get('objectAutoSmoothCapability'),stock.capability(bpy)) and
         typed.same_wire(result.get('objectAutoSmoothContext'),{'block':None,**stock.context_public(bpy)}),
         'Actual native Auto Smooth capability/context mismatch')
    c,_w=stock.leaf.helpers()
    captured=c.capture(ob)
    need(type(captured)is tuple and len(captured)==9 and typed.identity(captured[0])==typed.identity(ob.data),
         'Unexpected native Auto Smooth target capture identity')
    semantic=stock.invariant_source(captured)
    raw=typed.typed_bytes(semantic)
    count,loops,sharp,smooth,topology=stock.shape_source(ob,30000,captured)
    need(source['mesh']==ob.data.name_full and typed.same_wire(source['count'],count) and
         source['loopCount']==loops and source['faceCount']==count[2] and
         source['smoothBefore']==sum(smooth) and typed.same_wire(source['sharpEdgesBefore'],sharp) and
         source['topologyDigest']==topology==typed.digest(semantic),
         'Actual native Auto Smooth original topology digest mismatch')
    return stock,captured,raw,topology


def projected_stock_topology(stock,captured,before,expected):
    # Exact existing CORE21 invariant_source includes the target matrix,
    # every vertex coordinate and POINT position attr (despite its name).
    # Substitute precisely these native before/expected values only; all
    # other rows/attrs, signed-zero bits, ID identities and order stay intact.
    rawpos=tuple(row[0] for row in captured[4][0])
    matrix=tuple(tuple(row)for row in captured[1])
    need(identity.raw_equal(rawpos,before['positions']) and
         identity.raw_equal(tuple(x for row in matrix for x in row),tuple(before['transform']['matrix'])),
         'Actual native Auto Smooth source pose mismatch')
    attrs=dict(captured[-1]);position=attrs.get('position')
    need(type(position)is tuple and position[:2]==('POINT','FLOAT_VECTOR') and
         identity.raw_equal(position[2],before['positions']),
         'Actual typed Auto Smooth position attribute mismatch')
    newpos=expected['positions']
    need(len(newpos)==len(rawpos),'Native Auto Smooth expected position count mismatch')
    attrs['position']=(*position[:2],tuple(newpos))
    topology=(tuple((p,*r[1:])for p,r in zip(newpos,captured[4][0])),*captured[4][1:])
    flat=expected['transform']['matrix']
    next_matrix=tuple(tuple(flat[i:i+4])for i in range(0,16,4))
    projected=(captured[0],next_matrix,captured[2],captured[3],topology,*captured[5:-1],attrs)
    semantic=stock.invariant_source(projected)
    return typed.typed_bytes(semantic),typed.digest(semantic)


def stock_topology_plan(name,ob,before,expected,version,env,snapshot):
    if not stock_enabled(env):return None,None
    result=snapshot(name)
    source=stock_source(result,True)
    if source is None:return None,None
    stock,captured,raw,old_digest=stock_capture(ob,result,source,version)
    expected_raw,expected_digest=projected_stock_topology(stock,captured,before,expected)
    need(raw!=expected_raw and old_digest!=expected_digest,'Native Auto Smooth digest transition must reflect exact Volume movement')
    return {'before':old_digest,'afterExpected':expected_digest},(raw,expected_raw)


def verify_stock_topology(result,ob,plan,private,version,env):
    source=stock_source(result,stock_enabled(env));cert=plan['stockTopology']
    if cert is None:
        need(private is None and source is None,'Unissued healthy native Auto Smooth topology publication')
        return
    need(private is not None and source is not None,'Missing issued native Auto Smooth topology publication')
    _stock,_captured,raw,actual=stock_capture(ob,result,source,version)
    need(identity.raw_equal(raw,private[1]) and actual==cert['afterExpected'],
         'Actual native Auto Smooth topology differs from expected raw projection; rollback required')


def build_plan(context,data_api,name,data,version,env,snapshot):
    d=command(name,data)
    runtime(context,data_api,version)
    ob,before,expected,mode,center=leaf.plan(context,data_api,d,version)
    read=describe(context,data_api,ob,before,version)
    recaptured=capture(context,data_api,ob,version)
    need(identity.raw_equal(before,recaptured),'Native plan changed read-only witness')
    measured_plan=math_guard.volume_center(before['positions'],shell_from_capture(before).edges,shell_from_capture(before).faces,version)
    need(measured_plan.shell.family==read['shellFamily'] and identity.raw_equal(measured_plan.center,center),
         'Native Volume plan family/center mismatch')
    stock_cert,stock_private=stock_topology_plan(name,ob,before,expected,version,env,snapshot)
    if stock_enabled(env):
        need(identity.raw_equal(before,capture(context,data_api,ob,version)),
             'Native Auto Smooth plan changed read-only Volume witness')
    read['stockTopologyPrivate']=stock_private
    center=list(center)
    plan={'kind':KIND,**d,'mesh':read['mesh'],**read['public'],'center':center,'centerBits':typed.f32_hex(center),
          'count':read['count'],'witnessCells':read['cells'],'positionsBeforeBits':position_bits(before['positions']),
          'positionsAfterBits':position_bits(expected['positions']),'topology':read['topology'],
          'transformBefore':before['transform'],'transformAfterExpected':expected['transform'],
          'worldBits':position_bits(before['world']),'protectedDigest':read['protectedDigest'],
          'ownershipDigest':read['ownershipDigest'],'shellFamily':read['shellFamily'],'stockTopology':stock_cert}
    need(set(plan)==PLAN_KEYS and mode==plan['centerSource'],'Origin to Volume native plan schema mismatch')
    return plan,ob,read,expected


def preflight(context,data_api,name,data,version,env,snapshot):
    global _pending
    invalidate()
    need(enabled(env),'Origin to Volume draft disabled')
    plan,_ob,read,expected=build_plan(context,data_api,name,data,version,env,snapshot)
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
            'ownershipDigest':read['ownershipDigest'],'worldBits':position_bits(native['world']),'shellFamily':read['shellFamily']}


def reason(e):
    return str(e).strip()[:4096] or 'Unsupported native Origin to Volume scope'


def blocked_context(e):
    return {'block':reason(e),**dict.fromkeys(CONTEXT_KEYS)}


def blocked_mesh(e):
    return {'block':reason(e),**dict.fromkeys(('actionBlock','mesh','count','witnessCells','positionsBits','transform',
             'protectedDigest','ownershipDigest','worldBits','shellFamily'))}


def action_block(captured,version):
    try:
        local_plan(captured,version)
        return None
    except ERRORS as e:return reason(e)


def metadata(context,data_api,ob,version,preview=False):
    try:
        need(not preview and context.mode=='OBJECT' and identity.cert.local_id(context.scene),
             'Read-only or unsupported native Origin to Volume context')
        runtime(context,data_api,version)
        public=volume_public({**typed.scene_public(context,version),'buildHash':public_build(version)})
        ctx=context_meta(public)
    except ERRORS as e:return blocked_context(e),blocked_mesh(e)
    try:
        need(ob is not None,'No active native mesh')
        actual=leaf.strict_context(context,data_api,{'target':TARGET,'object':ob.name},version)
        need(actual==ob,'Active native mesh identity differs')
        captured=capture(context,data_api,ob,version)
        read=describe(context,data_api,ob,captured,version)
        return ctx,mesh_meta(read,action_block(captured,version))
    except ERRORS as e:return ctx,blocked_mesh(e)


def verify_change(context,data_api,ob,plan,before,expected,version,native_center):
    actual=capture(context,data_api,ob,version)
    leaf.verify_after(expected,actual)
    read=describe(context,data_api,ob,actual,version)
    need(identity.raw_equal(read['protected'],before['protected']) and identity.raw_equal(read['ownership'],before['ownership'])
         and read['protectedDigest']==plan['protectedDigest'] and read['ownershipDigest']==plan['ownershipDigest']
         and identity.raw_equal(read['public'],before['public']) and identity.raw_equal(read['topology'],before['topology'])
         and read['shellFamily']==before['shellFamily']==plan['shellFamily']
         and read['mesh']==plan['mesh'] and read['cells']==plan['witnessCells'] and read['count']==plan['count'],
         'Actual Origin to Volume protected native witness mismatch; rollback required')
    measured=leaf.actual_center(before['native'],actual,tuple(native_center))
    native={'target':TARGET,'object':ob.name,'centerSource':read['public']['centerSource'],'center':list(measured),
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
         and typed.same_wire(result.get('originToVolumeContext'),context_meta(public)),
         'Actual Origin to Volume snapshot context mismatch')
    timeline=result.get('timeline')
    need(type(timeline)is dict and typed.same_wire(timeline.get('frame'),public['frame'])
         and typed.same_wire(timeline.get('subframe'),public['subframe']),
         'Actual Origin to Volume snapshot frame mismatch')
    need(type(mesh)is dict and mesh.get('name')==plan['object'] and typed.same_wire(mesh.get('count'),read['count'])
         and typed.same_wire(mesh.get('matrix'),native['transform']['matrix'])
         and typed.same_wire(mesh.get('position'),native['transform']['origin'])
         and all(typed.same_wire(mesh.get(k),read['topology'][k])for k in ('edges','faces','hidden'))
         and typed.same_wire(mesh.get('vertices'),[[round(x,7)for x in p]for p in native['positions']]),
         'Actual Origin to Volume snapshot pose/geometry mismatch')
    meta=mesh.get('originToVolume')
    blocked=action_block(native,tuple(public['nativeVersion']))
    need(type(meta)is dict and type(blocked)is str and len(blocked)>0
         and typed.same_wire(meta,mesh_meta(read,blocked)),
         'Actual Origin to Volume snapshot raw metadata mismatch')


def commit(context,data_api,name,data,version,env,snapshot,save,output):
    pending=_pending
    invalidate()
    need(enabled(env),'Origin to Volume draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict
         and type(output)is str and bool(output),'Origin to Volume requires server-owned proof/unpublished archive')
    d=command(name,data['command'])
    plan,ob,before,expected=build_plan(context,data_api,name,d,version,env,snapshot)
    need(typed.same_wire(plan,data['expected']),'Native Origin to Volume plan expired; no write')
    need(pending is not None and identity.raw_equal(pending,(plan,before,expected)),
         'Native Origin to Volume private preflight identity expired; no write')
    native=leaf.apply(context,data_api,d,enabled=True)
    need(type(native)is dict and typed.same_wire(native.get('center'),plan['center']) and typed.f32_hex(native['center'])==plan['centerBits'],
         'Actual native Origin to Volume center mismatch')
    result=snapshot(name)
    receipt,read=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,receipt['native']),'Actual Origin to Volume native receipt mismatch')
    verify_snapshot(result,plan,read)
    verify_stock_topology(result,ob,plan,before['stockTopologyPrivate'],version,env)
    save(output)
    result=snapshot(name)
    actual,after=verify_change(context,data_api,ob,plan,before,expected,version,native['center'])
    need(typed.same_wire(native,actual['native']) and identity.raw_equal(read,after) and identity.raw_equal(receipt,actual),
         'Origin to Volume save changed actual native witness; rollback required')
    verify_snapshot(result,plan,after)
    verify_stock_topology(result,ob,plan,before['stockTopologyPrivate'],version,env)
    return {**result,'objectOriginToVolume':actual}
