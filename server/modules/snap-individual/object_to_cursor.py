"""CORE18 gated, unwired object-only Selection to Cursor (no Keep Offset).

Guarded native RNA candidate, pending genuine native operator/reopen oracle.
The only shared imports are already certified CORE17 structural, precision and
protected-witness helpers, never its request, strict_context, plan or apply.
The owning checkpoint transaction must roll back ANY exception after mutation.
"""
import math
import object_keep_offset as certified

TARGET='OBJECT_SELECTION_TO_CURSOR'
OP='objects_to_cursor_individual'
PIVOTS=frozenset(('MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'))
MAX_COORD=certified.MAX_COORD
MAX_OBJECTS=certified.MAX_OBJECTS
MAX_SCENES=certified.MAX_SCENES
MAX_ELEMENTS=certified.MAX_ELEMENTS
FLAGS=certified.FLAGS
require=certified.require


def valid_name(s):
    return type(s) is str and bool(s) and not any(
        ord(c)<32 or 127<=ord(c)<=159 or 0xd800<=ord(c)<=0xdfff for c in s
    ) and len(s.encode('utf-16-le'))//2<=256


def request(data):
    require(type(data) is dict and set(data)=={'target','objects','active'}
            and data['target']==TARGET,'Invalid Individual Snap request')
    names=data['objects']
    require(type(names) is list and 1<=len(names)<=64
            and all(valid_name(n) for n in names) and len(set(names))==len(names)
            and valid_name(data['active']) and data['active'] in names,
            'Individual Snap needs 1–64 distinct names and active selected mesh')
    return tuple(names),data['active']


def native_coordinate(value):
    require(type(value) in (float,int) and math.isfinite(value) and abs(value)<=MAX_COORD,
            'Individual Snap coordinate out of bounds')
    q=certified.rounded(value)
    require(q==value,'Native coordinate not exact binary32')
    return q


def native_vector(v):
    require(len(v)==3,'Invalid native coordinate arity')
    return tuple(native_coordinate(x) for x in v)


def per_object_targets(origins,cursor):
    """No centroid or shared offset. Exact native binary32 sub then add."""
    require(1<=len(origins)<=64,'Invalid native origin count')
    c=native_vector(cursor)
    src=[native_vector(p) for p in origins]
    targets=[]
    changed=[]
    for i,p in enumerate(src):
        # Both native versions copy cursor, subtract world origin, then add
        # the rounded local delta to original location. Do NOT simplify to c.
        q=tuple(native_coordinate(certified.rounded(x+certified.rounded(y-x))) for x,y in zip(p,c))
        targets.append(q)
        if p!=q:
            changed.append(i)
    require(changed,'All selected objects already numerically unchanged')
    return targets,changed


def require_supported_settings(pivot,flags):
    require(type(pivot) is str and pivot in PIVOTS and type(flags) is tuple and
            len(flags)==len(FLAGS) and all(x is False for x in flags),
            'Known raw native pivot and disabled origin/child/auto-key flags required')


def strict_context(context,data_api,data):
    names,_active=request(data)
    s,layer=context.scene,context.view_layer
    require(context.mode=='OBJECT' and certified.local_id(s) and len(data_api.scenes)<=MAX_SCENES
            and len(data_api.objects)<=MAX_OBJECTS and len(layer.objects)<=MAX_OBJECTS,
            'Unwritable/over-budget object context')
    pivot,flags=certified.scene_flags(s)
    require_supported_settings(pivot,flags)
    # Deliberately not CORE17.strict_context: it requires >=2 and MEDIAN.
    obs=[layer.objects.get(n) for n in names]
    require(all(o is not None and o.name==n and s.objects.get(n)==o for n,o in zip(names,obs)),
            'Selected mesh unavailable in current view layer')
    require(all(o in context.selectable_objects for o in obs),'Selected object not native selectable')
    for o in obs:
        certified.member_safe(o,layer)
    root=certified.collection_tree(s.collection)
    for o in obs:
        require(len(o.users_collection)==1 and o.users_collection[0] in root
                and certified.local_id(o.users_collection[0]),
                'Only one local collection in current scene')
        require(not any(sc!=s and sc.objects.get(o.name)==o for sc in data_api.scenes),
                'Object participates in another scene')
    by_id=data_api.user_map(subset=set(obs))
    for o in obs:
        allowed=set(o.users_collection)|{s}
        require(o in by_id and set(by_id[o])<=allowed,'Incoming object ID reference')
    for other in data_api.objects:
        coll=other.instance_collection
        require(coll is None or not any(coll.all_objects.get(o.name)==o for o in obs),
                'Object is visible through a collection instance')
    return obs


def ordered_origins(context,obs):
    # Native no-offset edit iterates ORIGINAL view-layer selected-editable
    # Base order. Required root independence makes result order-invariant,
    # but source receipt must bind actual original identities/order.
    observed,positions=certified.evaluated_origins(context,obs)
    coordinates={o.as_pointer():p for o,p in zip(observed,positions)}
    selected={o.as_pointer() for o in obs}
    ordered=[o for o in context.view_layer.objects if o.as_pointer() in selected]
    require(len(ordered)==len(obs) and set(coordinates)==selected and
            {o.as_pointer() for o in ordered}==selected,'Native original Base order unavailable')
    return ordered,[coordinates[o.as_pointer()] for o in ordered]


def plan(context,data_api,data):
    obs=strict_context(context,data_api,data)
    total=sum(max(sum(len(a.data) for a in o.data.attributes),
                  sum(len(x) for x in (o.data.vertices,o.data.edges,o.data.polygons,o.data.loops))) for o in obs)
    require(total<=MAX_ELEMENTS,'Aggregate mesh witness over budget')
    ordered,origins=ordered_origins(context,obs)
    targets,changed=per_object_targets(origins,certified.finite(context.scene.cursor.location))
    proposed={o.name_full:q for o,q in zip(ordered,targets)}
    changed_names=tuple(ordered[i].name_full for i in changed)
    before=certified.context_witness(context,data_api,obs)
    return obs,before,proposed,changed_names


def apply(context,data_api,data,*,enabled=False):
    require(enabled is True,'Individual Snap draft disabled pending native proof')
    obs,before,proposed,changed=plan(context,data_api,data)
    # All selected members (including numerical no-ops) are represented in
    # exact expected after-state; write native q only, no object merge/weld.
    by_name={o.name_full:o for o in obs}
    for name,q in proposed.items():
        by_name[name].location=q
    context.view_layer.update()
    after=certified.context_witness(context,data_api,obs)
    require({k:v for k,v in before.items() if k!='owners'}==
            {k:v for k,v in after.items() if k!='owners'},'Protected native context changed; rollback required')
    expected=[]
    for row in before['owners']:
        if row[0] not in proposed:
            expected.append(row)
            continue
        name,ptr,data_id,m,loc,*remaining=row
        q=proposed[name]
        m=list(m)
        for i in range(3):
            m[4*i+3]=q[i]
        expected.append((name,ptr,data_id,tuple(m),q,*remaining))
    require(tuple(expected)==after['owners'],'Unexpected native world basis/translation/dependency change; rollback required')
    require(tuple(certified.owner_transform_bits(row) for row in expected)==
            tuple(certified.owner_transform_bits(row) for row in after['owners']),
            'Protected native transform bits differ; rollback required')
    for row in after['owners']:
        if row[0] in proposed:
            q=proposed[row[0]]
            require(certified.bits(row[4])==certified.bits(q) and
                    certified.bits(tuple(row[3][i*4+3] for i in range(3)))==certified.bits(q),
                    'Native float32 location/translation bits differ; rollback required')
    return {'target':TARGET,'objects':list(data['objects']),'active':data['active'],
            'changed':list(changed)}
