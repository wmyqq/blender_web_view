"""CORE19 source-only, default-off, bounded ordinary-root Selection to Active.

RNA location translation derived from official native VIEW_3D source, NOT an
invocation of that GUI operator. Independent native archive oracle is required
on each supported runtime before integration. Call only inside checkpoint/
rollback ownership. CORE17 witnesses are reused exactly; its pivot restriction,
centroid, common offset and all-member-move semantics are deliberately not.
"""
import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    'core19_core17_witness', Path(__file__).resolve().parents[1] /
    'snap-keep-offset' / 'object_keep_offset.py')
_w = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_w)

TARGET = 'OBJECT_SELECTION_TO_ACTIVE'
PIVOTS = frozenset(('MEDIAN_POINT', 'BOUNDING_BOX_CENTER', 'INDIVIDUAL_ORIGINS',
                    'ACTIVE_ELEMENT', 'CURSOR'))
MAX_OBJECTS = _w.MAX_OBJECTS
MAX_SCENES = _w.MAX_SCENES
MAX_ELEMENTS = _w.MAX_ELEMENTS
FLAGS = _w.FLAGS
require = _w.require
bits = _w.bits


def valid_name(s):
    # Exact shared public contract: Unicode scalar text and <=256 UTF-16
    # code units, not Python character count. Refuse C0/C1 + surrogates.
    return type(s) is str and bool(s) and not any(
        ord(c)<32 or 127<=ord(c)<=159 or 0xd800<=ord(c)<=0xdfff for c in s
    ) and len(s.encode('utf-16-le'))//2<=256


def request(data):
    require(type(data) is dict and set(data) == {'target','objects','active'}
            and data['target'] == TARGET, 'Invalid Selection to Active request')
    names = data['objects']
    require(type(names) is list and 2 <= len(names) <= 64
            and all(valid_name(n) for n in names)
            and len(set(names)) == len(names)
            and valid_name(data['active']) and data['active'] in names,
            'Selection to Active needs 2–64 distinct names and active selected anchor')
    return tuple(names), data['active']


def native_targets(ordered_origins, anchor_index):
    """Single captured active origin, independent binary32 add-sub per member.

    Official4.3 view3d_snap.cc:525–555,647–674; 5.3:595–624,776–803.
    For strict independent roots q=f32(p+f32(t-p)), not q=t. No pivot,
    cursor, common offset, averaging or selection-order dependent sum.
    """
    require(2 <= len(ordered_origins) <= 64
            and type(anchor_index) is int and 0 <= anchor_index < len(ordered_origins),
            'Invalid native anchor/order')
    origins = [tuple(_w.f32(x) for x in origin) for origin in ordered_origins]
    require(all(len(o)==3 for o in origins), 'Invalid native origin')
    anchor = origins[anchor_index]
    targets = [tuple(_w.f32(p + _w.rounded(t-p)) for p,t in zip(o,anchor))
               for o in origins]
    require(bits(targets[anchor_index]) == bits(anchor),
            'Active anchor signed-zero normalization unsupported')
    changed = tuple(i for i,(p,q) in enumerate(zip(origins,targets))
                    if any(x!=y for x,y in zip(p,q)))
    require(changed, 'All selected members already at active origin or numerically immovable')
    # Sign-only nonanchor movements in a mixed batch are kept exact if allowed
    # by source-model bits; the actual archive oracle must confirm.
    return targets, anchor, changed


def require_supported_settings(pivot,flags):
    require(type(pivot) is str and pivot in PIVOTS and type(flags) is tuple
            and len(flags)==len(FLAGS) and all(x is False for x in flags),
            'Known native pivot and disabled origin/child/auto-key flags required')


def strict_context(context, data_api, data):
    names,active = request(data)
    s,layer=context.scene,context.view_layer
    require(context.mode=='OBJECT' and _w.local_id(s) and len(data_api.scenes)<=MAX_SCENES
            and len(data_api.objects)<=MAX_OBJECTS and len(layer.objects)<=MAX_OBJECTS,
            'Unwritable/over-budget object context')
    pivot,flags=_w.scene_flags(s)
    require_supported_settings(pivot,flags)
    obs=[layer.objects.get(n) for n in names]
    require(all(o is not None and o.name==n and s.objects.get(n)==o for n,o in zip(names,obs)),
            'Selected mesh unavailable in current view layer')
    # Explicit browser active and selection are authoritative for this command,
    # not archived selection. This first scope excludes native unselected anchor.
    require(all(o in context.selectable_objects for o in obs),
            'Selected object not native selectable')
    for o in obs:
        _w.member_safe(o,layer)
    root=_w.collection_tree(s.collection)
    for o in obs:
        require(len(o.users_collection)==1 and o.users_collection[0] in root
                and _w.local_id(o.users_collection[0]),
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
    # Both official native movement loops iterate ORIGINAL view-layer selected
    # editable Base order. CORE17 evaluated traversal is used only to establish
    # exact evaluated/local/world coordinate identity. Independent roots make
    # q order invariant, but receipts preserve the actual original order.
    observed,positions=_w.evaluated_origins(context,obs)
    coordinates={o.as_pointer():p for o,p in zip(observed,positions)}
    selected={o.as_pointer() for o in obs}
    ordered=[o for o in context.view_layer.objects if o.as_pointer() in selected]
    require(len(ordered)==len(obs) and len(coordinates)==len(obs)
            and set(coordinates)==selected
            and {o.as_pointer() for o in ordered}==selected,
            'Native original Base order unavailable')
    return ordered,[coordinates[o.as_pointer()] for o in ordered]


def plan(context,data_api,data):
    obs=strict_context(context,data_api,data)
    total=sum(max(sum(len(a.data) for a in o.data.attributes),
                  sum(len(x) for x in (o.data.vertices,o.data.edges,o.data.polygons,o.data.loops))) for o in obs)
    require(total<=MAX_ELEMENTS,'Aggregate mesh witness over budget')
    ordered,origins=ordered_origins(context,obs)
    anchor_index=next(i for i,o in enumerate(ordered) if o.name==data['active'])
    targets,anchor,changed=native_targets(origins,anchor_index)
    proposed={o.name_full:target for o,target in zip(ordered,targets)}
    old=_w.context_witness(context,data_api,obs)
    return obs,old,proposed,anchor,tuple(ordered[i].name_full for i in changed)


def apply(context,data_api,data,*,enabled=False):
    require(enabled is True,'Selection to Active draft disabled pending native proof')
    obs,before,proposed,anchor,changed=plan(context,data_api,data)
    # Do not assign an exactly unchanged anchor/member, including raw bit
    # equality. This leaves non-target channels and selection alone.
    by_name={o.name_full:o for o in obs}
    for name,target in proposed.items():
        o=by_name[name]
        if bits(o.location)!=bits(target):
            o.location=target
    context.view_layer.update()
    after=_w.context_witness(context,data_api,obs)
    require({k:v for k,v in before.items() if k!='owners'}==
            {k:v for k,v in after.items() if k!='owners'},
            'Protected native context changed; rollback required')
    expected=[]
    for row in before['owners']:
        if row[0] not in proposed:
            expected.append(row)
            continue
        name,ptr,data_id,m,loc,*remaining=row
        target=proposed[name]
        m=list(m)
        for i in range(3):
            m[4*i+3]=target[i]
        expected.append((name,ptr,data_id,tuple(m),target,*remaining))
    require(tuple(expected)==after['owners'],
            'Unexpected world basis/translation/dependency change; rollback required')
    require(tuple(_w.owner_transform_bits(row) for row in expected)==
            tuple(_w.owner_transform_bits(row) for row in after['owners']),
            'Protected native transform bits differ; rollback required')
    for row in after['owners']:
        if row[0] in proposed:
            target=proposed[row[0]]
            require(bits(row[4])==bits(target)
                    and bits(tuple(row[3][i*4+3] for i in range(3)))==bits(target),
                    'Native float32 location/translation bits differ; rollback required')
        if row[0]==data['active']:
            require(bits(row[4])==bits(anchor),'Selected active anchor altered; rollback required')
    return {'target':TARGET,'objects':list(data['objects']),'active':data['active'],
            'anchor':list(anchor),'changed':list(changed)}
