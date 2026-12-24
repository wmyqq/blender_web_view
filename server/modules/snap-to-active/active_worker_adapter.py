"""CORE19 independent native-oracle worker adapter. No HTTP proof ownership here.

The owning server validates and consumes one exact archive-bound nonce before
calling commit; any exception after mutation must restoreWorker/discardOutput.
Private native pointers/witness never leave this module. The independent Selection to Active leaf
is unchanged, and no legacy snap operation is routed through this adapter.
"""
import math
import struct

import object_snap_to_active as leaf
# The leaf loads the immutable CORE17 certified helper by its own exact path.
witness=leaf._w

KIND='OBJECT_ACTIVE_SNAP'
SUPPORTED_VERSIONS=((4,3,2),(5,3,1))
FLAGS=leaf.FLAGS
PLAN_KEYS={'kind','target','objects','active','nativeOrder','changed','members','anchor','anchorBits',
           'cursor','cursorBits','pivot','flags','scene','frame','subframe','archivedSelection'}
METADATA_BUDGET=leaf.MAX_ELEMENTS

def need(ok,reason):
    if not ok:
        raise ValueError(reason)

def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP')=='1' and env.get('MODELER_DISABLE_OBJECT_ACTIVE_SNAP')!='1'

def valid_name(name):
    if type(name) is not str or not name:
        return False
    if any(ord(c)<32 or 127<=ord(c)<=159 or 0xd800<=ord(c)<=0xdfff for c in name):
        return False
    return len(name.encode('utf-16-le'))//2<=256

def command(object_name,data):
    names,active=leaf.request(data)
    need(object_name==active and valid_name(active) and all(valid_name(n) for n in names),
         'Invalid Active Snap active or object names')
    return {'target':leaf.TARGET,'objects':list(names),'active':active}

def f32_hex(values):
    return [struct.pack('<f',v).hex() for v in values]

def vector(values,size,bound):
    a=tuple(values)
    need(len(a)==size and all(type(v) in (float,int) and math.isfinite(v) and abs(v)<=bound for v in a),
         'Unsupported native public vector')
    need(all(struct.unpack('<f',struct.pack('<f',v))[0]==v for v in a),
         'Native public vector is not binary32')
    return list(a)

def native_vector(values):
    out=vector(values,3,witness.MAX_COORD)
    # Native coordinate exact f32, no nonzero subnormal inputs. Cursor is
    # separately witnessed even though the operation targets active origin.
    need(all(x==0. or abs(x)>=2.**-126 for x in out),
         'Subnormal native coordinate unsupported')
    return out

def matrix_values(ob):
    return vector(witness.matrix(ob),16,1000000.)

def same_wire(a,b):
    """Strict JSON data equality except numeric int/float representation and
    signed zero (raw bit strings in public plans independently bind the sign)."""
    if type(a) is dict:
        return type(b) is dict and set(a)==set(b) and all(same_wire(v,b[k]) for k,v in a.items())
    if type(a) is list:
        return type(b) is list and len(a)==len(b) and all(same_wire(x,y) for x,y in zip(a,b))
    if type(a) in (int,float) and type(b) in (int,float):
        return math.isfinite(a) and math.isfinite(b) and a==b
    return type(a) is type(b) and a==b

def scene_public(context):
    scene=context.scene
    layer=context.view_layer
    cursor=native_vector(scene.cursor.location)
    pivot,values=witness.scene_flags(scene)
    flags=dict(zip(FLAGS,values))
    leaf.require_supported_settings(pivot,values)
    active=layer.objects.active
    saved={'active':active.name if active else None,
           'selected':[o.name for o in layer.objects if o.select_get(view_layer=layer)]}
    need((saved['active'] is None or valid_name(saved['active'])) and
         len(saved['selected'])<=leaf.MAX_OBJECTS and len(set(saved['selected']))==len(saved['selected']) and
         all(valid_name(n) for n in saved['selected']) and valid_name(scene.name) and
         type(scene.frame_current) is int and abs(scene.frame_current)<=2147483647,
         'Unsupported native scene or archived selection identity')
    subframe=vector([scene.frame_subframe],1,1.)[0]
    need(subframe>=0.,'Unsupported native subframe')
    return {'cursor':cursor,'cursorBits':f32_hex(cursor),'pivot':pivot,'flags':flags,
            'scene':scene.name,'frame':scene.frame_current,'subframe':subframe,'archivedSelection':saved}

def member_counts(ob):
    counts=[len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons)]
    need(sum(counts)<=leaf.MAX_ELEMENTS,'Native member counts over budget')
    return counts

def witness_cells(ob):
    mesh=ob.data
    return max(sum(len(a.data) for a in mesh.attributes),
               sum(len(x) for x in (mesh.vertices,mesh.edges,mesh.polygons,mesh.loops)))

def same_native_witness(a,b):
    return a==b and tuple(witness.owner_transform_bits(row) for row in a['owners'])==tuple(
        witness.owner_transform_bits(row) for row in b['owners'])

def build_plan(context,data_api,object_name,data):
    d=command(object_name,data)
    # Independently take the original full witness before the read-only plan.
    # strict_context itself executes only read queries; no apply/save/selection.
    obs0=leaf.strict_context(context,data_api,d)
    need(sum(witness_cells(o) for o in obs0)<=leaf.MAX_ELEMENTS,
         "Aggregate mesh witness over budget")
    before=witness.context_witness(context,data_api,obs0)
    public=scene_public(context)
    obs,old,proposed,anchor,changed=leaf.plan(context,data_api,d)
    need([o.name for o in obs]==d['objects'] and same_native_witness(before,old) and
         same_native_witness(before,witness.context_witness(context,data_api,obs)) and
         same_wire(public,scene_public(context)),
         'Read-only Active Snap plan altered native context')
    owners={row[0]:row for row in old['owners']}
    targets={o.name:o for o in obs}
    native_order=[o.name for o in context.view_layer.objects if o.name in targets]
    need(set(proposed)==set(d['objects']) and len(proposed)==len(d['objects']) and
         list(proposed)==native_order,'Native original Base order or plan object set differs')
    members=[]
    for name,target in proposed.items():
        row=owners[name]
        p=native_vector(row[4])
        q=native_vector(target)
        mb=vector(row[3],16,1000000.)
        ma=list(mb)
        need(mb[12:]==[0.,0.,0.,1.] and f32_hex([mb[i] for i in (3,7,11)])==f32_hex(p),
             'Native member matrix/location does not match plan')
        for i,x in zip((3,7,11),q):ma[i]=x
        members.append({'object':name,'before':p,'after':q,'matrixBefore':mb,'matrixAfter':ma,
                        'beforeBits':f32_hex(p),'afterBits':f32_hex(q),
                        'matrixBeforeBits':f32_hex(mb),'matrixAfterBits':f32_hex(ma),
                        'count':member_counts(targets[name])})
    need(sum(sum(m['count']) for m in members)<=leaf.MAX_ELEMENTS,'Native plan aggregate count exceeds limit')
    native_anchor=native_vector(anchor)
    active=next(m for m in members if m['object']==d['active'])
    need(active['beforeBits']==f32_hex(native_anchor) and
         active['afterBits']==f32_hex(native_anchor) and
         active['matrixBeforeBits']==active['matrixAfterBits'],
         'Selected active anchor differs from captured raw plan')
    numeric_changed=[m['object'] for m in members if m['before']!=m['after']]
    need(numeric_changed and list(changed)==numeric_changed and d['active'] not in numeric_changed,
         'Native changed member subset differs from numeric movement')
    plan={'kind':KIND,**d,'nativeOrder':native_order,'changed':numeric_changed,
          'members':members,'anchor':native_anchor,'anchorBits':f32_hex(native_anchor),**public}
    need(set(plan)==PLAN_KEYS,'Native plan schema mismatch')
    return plan,obs,old

def preflight(context,data_api,object_name,data,version,env):
    need(enabled(env) and tuple(version) in SUPPORTED_VERSIONS,'Active Snap disabled or unsupported Blender runtime')
    plan,_,_=build_plan(context,data_api,object_name,data)
    return plan

def verify_after(context,data_api,plan,obs,initial):
    public=scene_public(context)
    need(all(same_wire(public[k],plan[k])for k in public),'Native context/archived selection changed')
    after=witness.context_witness(context,data_api,obs)
    need({k:v for k,v in after.items() if k!='owners'}==
         {k:v for k,v in initial.items() if k!='owners'},'Protected native witness changed; rollback required')
    by_name={m['object']:m for m in plan['members']}
    expected=[]
    for row in initial['owners']:
        m=by_name.get(row[0])
        if m is None:expected.append(row);continue
        expected.append((*row[:3],tuple(m['matrixAfter']),tuple(m['after']),*row[5:]))
    need(tuple(expected)==after['owners'] and tuple(witness.owner_transform_bits(row)for row in expected)==
         tuple(witness.owner_transform_bits(row)for row in after['owners']),
         'Native after-state differs from server-owned plan; rollback required')
    actual={o.name:o for o in obs}
    members=[]
    for m in plan['members']:
        o=actual[m['object']]
        p=native_vector(o.location);matrix=matrix_values(o)
        need(f32_hex(p)==m['afterBits'] and f32_hex(matrix)==m['matrixAfterBits'] and
             member_counts(o)==m['count'],'Actual native member bits/count differ; rollback required')
        members.append({**m,'after':p,'matrixAfter':matrix,'afterBits':f32_hex(p),'matrixAfterBits':f32_hex(matrix)})
    active=next(m for m in members if m['object']==plan['active'])
    need(active['afterBits']==plan['anchorBits'] and active['matrixAfterBits']==active['matrixBeforeBits'],
         'Actual selected active anchor changed; rollback required')
    result={**plan,'members':members,'archivedSelectionBefore':plan['archivedSelection'],
            'archivedSelectionAfter':public['archivedSelection']}
    return result

def verify_snapshot(result,plan,obs):
    need(type(result)is dict and result.get('scene')==plan['scene'] and result.get('frame')==plan['frame'] and
         same_wire(result.get('objectSelection'),plan['archivedSelection']) and
         same_wire(result.get('transformPivot'),{'mode':plan['pivot'],'cursorWorld':plan['cursor']}),
         'Snapshot native scene/selection/cursor mismatch; rollback required')
    timeline=result.get('timeline')
    need(type(timeline)is dict and same_wire(timeline.get('frame'),plan['frame']) and
         same_wire(timeline.get('subframe'),plan['subframe']),
         'Snapshot native frame/subframe mismatch; rollback required')
    expected_context={'block':None,'pivot':plan['pivot'],'flags':plan['flags'],
                      'cursor':plan['cursor'],'cursorBits':plan['cursorBits']}
    need(same_wire(result.get('objectActiveSnapContext'),expected_context),
         'Snapshot native Active Snap context mismatch; rollback required')
    by_name={m['object']:m for m in plan['members']}
    ob_by_name={o.name:o for o in obs}
    object_rows=result.get('objects')
    need(type(object_rows)is list and len(object_rows)<=leaf.MAX_OBJECTS,
         'Invalid native object metadata snapshot')
    found=set();names=set()
    for row in object_rows:
        need(type(row)is dict and valid_name(row.get('name')),'Invalid native object row')
        name=row['name']
        need(name not in names,'Duplicate native compact object row')
        names.add(name)
        if name not in by_name:continue
        m=by_name[name]
        expected_meta={'block':None,'origin':m['after'],'originBits':m['afterBits'],
                       'matrix':m['matrixAfter'],'matrixBits':m['matrixAfterBits'],
                       'witnessCells':witness_cells(ob_by_name[name])}
        need(name not in found and row.get('kind')=='MESH' and same_wire(row.get('count'),m['count']) and
             same_wire(row.get('activeSnap'),expected_meta),
             'Native compact member metadata differs from receipt; rollback required')
        found.add(name)
    need(found==set(by_name),'Native compact group metadata incomplete; rollback required')
    active=by_name[plan['active']];mesh=result.get('mesh')
    need(type(mesh)is dict and mesh.get('name')==plan['active'] and same_wire(mesh.get('matrix'),active['matrixAfter']) and
         same_wire(mesh.get('position'),active['after']) and same_wire(mesh.get('count'),active['count']),
         'Active native snapshot differs from actual member; rollback required')
    seen=set()
    rows=result.get('context')
    need(type(rows)is list and len(rows)<=leaf.MAX_OBJECTS,'Invalid native context snapshot')
    for row in rows:
        need(type(row)is dict and valid_name(row.get('name')),'Invalid native context row')
        name=row['name']
        if name not in by_name:continue
        need(name not in seen and name!=plan['active'] and row.get('kind')=='MESH' and
             same_wire(row.get('matrix'),by_name[name]['matrixAfter']),
             'Rendered member snapshot differs from native receipt; rollback required')
        seen.add(name)

def commit(context,data_api,object_name,data,version,env,snapshot):
    need(enabled(env) and tuple(version) in SUPPORTED_VERSIONS,'Active Snap disabled or unsupported Blender runtime')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict,
         'Active Snap requires server-owned plan wrapper')
    d=command(object_name,data['command'])
    plan,obs,initial=build_plan(context,data_api,object_name,d)
    need(same_wire(plan,data['expected']),'Active Snap server-owned plan expired, no native write')
    actual=leaf.apply(context,data_api,d,enabled=True)
    need(same_wire(actual,{'target':plan['target'],'objects':plan['objects'],'active':plan['active'],'changed':plan['changed'],'anchor':plan['anchor']}),
         'Native leaf receipt mismatch; rollback required')
    need(f32_hex(native_vector(actual['anchor']))==plan['anchorBits'],
         'Native leaf raw anchor receipt differs; rollback required')
    receipt=verify_after(context,data_api,plan,obs,initial)
    result=snapshot(object_name)
    verify_snapshot(result,plan,obs)
    # Snapshot itself must not mutate any protected native context.
    need(same_wire(receipt,verify_after(context,data_api,plan,obs,initial)),
         'Native post-snapshot witness changed; rollback required')
    result['objectActiveSnap']=receipt
    return result

def blocked(reason):
    return {'block':reason,'origin':None,'originBits':None,'matrix':None,'matrixBits':None,'witnessCells':None}

ERRORS=(ValueError,RuntimeError,TypeError,AttributeError,ReferenceError,IndexError,KeyError,OverflowError)

def metadata(context,data_api,version,preview=False):
    """Gated, bounded member hint, never group authority. One graph/user_map per
    snapshot; exact full plan rechecks all leaf predicates on explicit request."""
    scene,layer=context.scene,context.view_layer
    raw={'block':None,'pivot':None,'flags':None,'cursor':None,'cursorBits':None}
    result={}
    try:
        p,fs=witness.scene_flags(scene)
        raw['pivot']=p;raw['flags']=dict(zip(FLAGS,fs))
        raw['cursor']=native_vector(scene.cursor.location)
        raw['cursorBits']=f32_hex(raw['cursor'])
        need(not preview and tuple(version) in SUPPORTED_VERSIONS,'Read-only/unsupported native context')
        need(context.mode=='OBJECT' and witness.local_id(scene) and len(data_api.scenes)<=leaf.MAX_SCENES and
             len(data_api.objects)<=leaf.MAX_OBJECTS and len(layer.objects)<=leaf.MAX_OBJECTS,
             'Unwritable/over-budget native context')
        leaf.require_supported_settings(p,fs)
        root=witness.collection_tree(scene.collection)
        selectable=set(context.selectable_objects)
        candidates=[]
        # Collect structural members without copying geometry, once per snapshot.
        for o in layer.objects:
            try:
                need(valid_name(o.name) and o in selectable,'Object is not native selectable')
                witness.member_safe(o,layer)
                need(len(o.users_collection)==1 and o.users_collection[0] in root and witness.local_id(o.users_collection[0]),
                     'Only one local collection in current scene')
                need(not any(s!=scene and s.objects.get(o.name)==o for s in data_api.scenes),
                     'Object participates in another scene')
                candidates.append(o)
            except ERRORS:
                result[o.name]=blocked('Unsupported native Active Snap member')
        users=data_api.user_map(subset=set(candidates)) if candidates else {}
        instanced=set();refs=0;collections=set()
        for o in data_api.objects:
            coll=o.instance_collection
            if coll is None or coll in collections:continue
            collections.add(coll);refs+=len(coll.all_objects)
            need(refs<=METADATA_BUDGET,'Collection instance metadata exceeds budget')
            instanced.update(coll.all_objects)
        # Capture evaluated pointer -> origin once; per-member mismatch
        # blocks that member, not a guessed original matrix fallback.
        evaluated={}
        if candidates:
            dg=context.evaluated_depsgraph_get()
            need(dg.view_layer==layer and dg.scene==scene,'Evaluated graph context mismatch')
            mapping={o.evaluated_get(dg).as_pointer():o for o in candidates}
            need(len(mapping)==len(candidates),'Nonunique evaluated member identity')
            for e in dg.view_layer_eval.objects:
                original=mapping.get(e.as_pointer())
                if original is None:continue
                need(original not in evaluated,'Duplicate evaluated member identity')
                evaluated[original]=e
        remaining=METADATA_BUDGET
        for o in candidates:
            try:
                need(o in users and set(users[o])<=(set(o.users_collection)|{scene}) and o not in instanced,
                     'Incoming object dependency or collection instance')
                cells=witness_cells(o)
                need(cells<=remaining,'Active Snap metadata budget exhausted')
                remaining-=cells
                witness.mesh_witness(o.data)
                need(o in evaluated,'No evaluated member identity')
                origin=native_vector(evaluated[o].matrix_world.translation)
                matrix=matrix_values(o)
                need(f32_hex(origin)==f32_hex(native_vector(o.location)) and
                     f32_hex(origin)==f32_hex([matrix[i] for i in (3,7,11)]),
                     'Evaluated origin differs from ordinary root location')
                result[o.name]={'block':None,'origin':origin,'originBits':f32_hex(origin),
                                'matrix':matrix,'matrixBits':f32_hex(matrix),'witnessCells':cells}
            except ERRORS:
                result[o.name]=blocked('Unsupported or over-budget native Active Snap member')
        return raw,result
    except ERRORS:
        raw['block']='Native Active Snap context unsupported or over budget'
        return raw,{}
