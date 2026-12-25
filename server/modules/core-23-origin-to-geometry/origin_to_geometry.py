"""CORE23 independent, unwired native Origin to Geometry guard.

Deliberately limited to the witnessed identity-basis ordinary root family.
No world tolerance or arbitrary transformed basis is authorized. The sole
mutation is Blender's real ORIGIN_GEOMETRY operator. Caller must own rollback
of the entire unsaved native transaction after any exception, including
postflight failure. No server/transport/default-on capability in this leaf.
"""
import math
from fractions import Fraction
import geometry_origin as base
import geometry_origin_worker_adapter as typed

OP='origin_to_geometry'
TARGET='ORIGIN_GEOMETRY'
VERSIONS=base.VERSIONS
need=base.require
cert=base.cert
IDENTITY_BASIS=(1.,0.,0.,0.,1.,0.,0.,0.,1.,0.,0.,0.,1.)
BASIS_INDICES=(0,1,2,4,5,6,8,9,10,12,13,14,15)
TRANSLATION_INDICES=(3,7,11)
MAX_GROUPS=64
MAX_MEMBERSHIPS=120000
MAX_OWNER_VERTEX_ROWS=base.MAX_ELEMENTS


def request(data):
    need(type(data)is dict and set(data)=={'target','object'} and data['target']==TARGET
         and base.valid_name(data['object']),'Invalid Origin to Geometry singleton request')
    return data['object']


def raw_equal(a,b):
    return typed.exact_native(a,b)


def coordinates(p):
    need(len(p)==3,'Unsupported native coordinate width')
    return tuple(base.coordinate(x)for x in p)


def identity_transform(t):
    # Both numeric RNA values and their actual raw bit encodings are protected.
    need(t['rotationMode']=='XYZ' and t['eulerBits']==typed.f32_hex((0.,0.,0.))
         and t['scaleBits']==typed.f32_hex((1.,1.,1.)),
         'Only witnessed zero XYZ rotation and unit scale')
    matrix=tuple(t['matrix']);loc=coordinates(t['origin'])
    need(len(matrix)==16 and t['matrixBits']==typed.f32_hex(matrix)
         and t['originBits']==typed.f32_hex(loc)
         and typed.f32_hex(tuple(matrix[i]for i in BASIS_INDICES))==typed.f32_hex(IDENTITY_BASIS)
         and typed.f32_hex(tuple(matrix[i]for i in TRANSLATION_INDICES))==typed.f32_hex(loc),
         'Only exact ordinary identity world basis and matching root location')
    return loc


def runtime(context,data_api,version):
    import bpy
    need(context.scene==bpy.context.scene and context.view_layer==bpy.context.view_layer
         and data_api==bpy.data,'Native operator context mismatch')
    need(tuple(version) in VERSIONS and tuple(version)==tuple(bpy.app.version),
         'Unsupported Blender runtime')
    need(tuple(version)!=(5,3,1) or bpy.app.build_hash==b'6dba84d904e6',
         'Unsupported official Blender 5.3.1 build')


def strict_context(context,data_api,data,version):
    name=request(data)
    runtime(context,data_api,version)
    ob,mode=base.strict_context(context,data_api,{'target':base.TARGET,'object':name})
    # CORE20 read-only context guard already refuses modifiers, shared target,
    # shape keys, parents/children/animation/constraints/locks and external users.
    need(not ob.lock_rotation_w and not ob.use_fake_user and not ob.asset_data
         and not ob.is_evaluated and not ob.is_runtime_data and not ob.is_missing
         and not ob.data.is_evaluated and not ob.data.is_runtime_data and not ob.data.is_missing,
         'Unsupported target native ID or transform lock')
    need(not data_api.libraries,'External library dependencies unsupported')
    expected=(('delta_location',(0.,0.,0.)),('delta_rotation_euler',(0.,0.,0.)),
              ('delta_rotation_quaternion',(1.,0.,0.,0.)),('delta_scale',(1.,1.,1.)))
    need(all(typed.f32_hex(getattr(ob,k))==typed.f32_hex(v)for k,v in expected),
         'Nonidentity or signed-zero delta transform unsupported')
    identity_transform(typed.target_transform(ob))
    return ob,mode


def exact_world_plan(positions,location,center,targets):
    """Identity basis only: exact rational real-world compensation and same
    binary32 world coordinate. No epsilon, matrix inverse, FMA assumption or
    blanket floating tolerance. If either native rounding changes real world
    shape/location, this first card refuses it before mutation.
    """
    loc=coordinates(location);c=coordinates(center)
    next_loc=coordinates(tuple(base.round32(x+y)for x,y in zip(loc,c)))
    need(not raw_equal(loc,next_loc),'Native origin numerically unchanged; no write')
    need(all(Fraction(x)+Fraction(y)==Fraction(z)for x,y,z in zip(loc,c,next_loc)),
         'Native origin compensation is not exactly representable')
    need(len(positions)==len(targets) and 1<=len(positions)<=base.MAX_VERTICES,'Invalid target vertex cardinality')
    old_world=[];new_world=[];seen={}
    for p,q in zip(positions,targets):
        p=coordinates(p);q=coordinates(q)
        need(all(Fraction(x)-Fraction(y)==Fraction(z)for x,y,z in zip(p,c,q)),
             'Native local compensation is not exactly representable')
        need(q not in seen or seen[q]==p,'Native precision collapses distinct source vertices')
        seen[q]=p
        w=[];nw=[]
        for a,b,x,y in zip(p,q,loc,next_loc):
            need(Fraction(a)+Fraction(x)==Fraction(b)+Fraction(y),
                 'Real world compensation is not exact in this identity-only draft')
            # World witness separate from local coordinate bounds. Their sums
            # remain within 2*MAX_COORD. Native vector conversion is verified.
            w.append(base.round32(a+x));nw.append(base.round32(b+y))
        old_world.append(tuple(w));new_world.append(tuple(nw))
    need(raw_equal(tuple(old_world),tuple(new_world)),
         'Native world binary32 positions would change')
    return next_loc,tuple(old_world)


def catalog(data_api):
    users=data_api.user_map()
    need(len(users)<=typed.MAX_IDS and sum(len(v)for v in users.values())<=16384,
         'Native ID relationship witness exceeds bounds')
    embedded={m.node_tree:('EmbeddedMaterialTree',typed.identity(m),typed.identity(m.node_tree))
              for m in data_api.materials if m.node_tree is not None}
    def ident(v):
        return (embedded.get(v)or typed.identity(v),v.as_pointer())
    rows=[]
    for v,owners in users.items():
        rows.append((ident(v),v.users,v.use_fake_user,
                     tuple(sorted((ident(o),o.user_of_id(v))for o in owners))))
    need(len({r[0][0]for r in rows})==len(rows),'Ambiguous native ID catalog')
    # Preserve actual live ID pointers and exact reference multiplicity.
    return tuple(sorted(rows))


def mesh_extra(m,validate_attributes,roles):
    # Existing CORE16 typed schema checks the actual attribute names/domain
    # sizes/types, UV roles, and raw authored sharp/seam values; CORE20's raw
    # witness below separately preserves every value incl signed zero.
    validate_attributes(m)
    triangles=tuple((tuple(p.vertices),p.loop_start,p.loop_total)for p in m.polygons)
    loops=tuple((l.vertex_index,l.edge_index)for l in m.loops)
    starts=[];offset=0
    for _,start,n in triangles:
        starts.append(start==offset);offset+=n
    need(all(starts) and all(len(p)==n and 3<=n and s>=0 and s+n<=len(loops)
             and tuple(v for v,_ in loops[s:s+n])==p for p,s,n in triangles)
         and sum(n for _,_,n in triangles)==len(loops)
         and all(0<=v<len(m.vertices) and 0<=e<len(m.edges) for v,e in loops),
         'Invalid native ordered loop topology')
    # The full original mesh witness already includes source co/flags/attrs,
    # smoothing, seam, UV payloads and slots. Add the unrepresented raw fields.
    return (m.name_full,m.as_pointer(),triangles,loops,roles(m),
            tuple(bool(p.use_smooth)for p in m.polygons))


def bounded_owner_objects(data_api):
    """Cap owner-specific vertex rows before traversing any vertex/group data.

    Unique mesh-cell budget is not sufficient: one shared mesh can have many
    Object owners, each requiring its own ordered vertex-weight rows, even
    with zero actual memberships. Count every owner, not unique Mesh IDs.
    """
    need(len(data_api.objects)<=base.MAX_OBJECTS,'Native object owner count exceeds bounds')
    objects=tuple(data_api.objects)
    remaining=MAX_OWNER_VERTEX_ROWS
    for o in objects:
        if o.type=='MESH':
            n=len(o.data.vertices)
            need(n<=remaining,'Aggregate mesh-owner vertex rows exceed bounds')
            remaining-=n
    return objects


def owner_weights(vertices,groups,remaining):
    """Materialize only budgeted membership cells; holes/empty rows still
    occupy the separately reserved owner vertex rows."""
    weights=[]
    for v in vertices:
        n=len(v.groups)
        need(n<=remaining,'Aggregate weight witness exceeds bounds')
        need(n<=len(groups),'Invalid native vertex group membership')
        remaining-=n
        row=tuple((g.group,g.weight)for g in v.groups)
        need(len(row)==n and len(set(i for i,_ in row))==n and
             all(type(i)is int and 0<=i<len(groups)and type(w)is float and
                 math.isfinite(w)and 0.<=w<=1. for i,w in row),
             'Invalid native vertex group membership')
        weights.append(row)
    return tuple(weights),remaining


def object_extra(o,remaining):
    groups=()
    weights=()
    if o.type=='MESH':
        need(len(o.vertex_groups)<=MAX_GROUPS,'Unsupported native vertex group inventory')
        groups=tuple((g.index,g.name,g.lock_weight)for g in o.vertex_groups)
        need(len(groups)<=MAX_GROUPS and all(g[0]==i and base.valid_name(g[1])
             for i,g in enumerate(groups))and len({g[1]for g in groups})==len(groups),
             'Unsupported native vertex group inventory')
        weights,remaining=owner_weights(o.data.vertices,groups,remaining)
    # Unsupported sibling stacks/dependencies fail closed, not merely compare
    # modifier names or partial parameter summaries.
    need(not o.modifiers and not o.constraints and not o.animation_data
         and not o.particle_systems and o.rigid_body is None and o.rigid_body_constraint is None
         and o.parent is None and not o.children and o.instance_type=='NONE'
         and not o.keys()and cert.local_id(o),
         'Unsupported peer object dependency or custom ID')
    need(not o.is_evaluated and not o.is_runtime_data and not o.is_missing,
         'Unsupported non-original peer object ID')
    return (o.name_full,o.as_pointer(),o.type,o.mode,
            tuple(tuple(r)for r in o.matrix_parent_inverse),
            tuple((c.name_full,c.as_pointer())for c in o.users_collection),
            tuple(o.delta_location),tuple(o.delta_rotation_euler),tuple(o.delta_rotation_quaternion),
            tuple(o.delta_scale),tuple(o.lock_location),tuple(o.lock_rotation),tuple(o.lock_scale),
            o.lock_rotation_w,o.lock_rotations_4d,o.hide_select,o.hide_viewport,o.hide_render,
            o.vertex_groups.active_index if o.type=='MESH' else None,groups,weights),remaining


def capture(context,data_api,ob,version):
    """Actual readback; no planning values injected into this witness."""
    objects=bounded_owner_objects(data_api)
    from object_shading import capture_attributes,roles
    ownership=typed.ownership_witness(data_api)
    full=base.all_witness(context,data_api,ob)
    transform=typed.target_transform(ob)
    identity_transform(transform)
    poses=[];remaining=MAX_MEMBERSHIPS
    for o in objects:
        row,remaining=object_extra(o,remaining)
        poses.append(row)
    poses=tuple(sorted(poses))
    extras=tuple(sorted(mesh_extra(m,capture_attributes,roles)for m in data_api.meshes))
    positions=base.position_schema(full[0]['meshes'][0])
    # Restrict nondegenerate triangular faces only: no tessellation complexity
    # or implied behavior for n-gons. Loose edges/points remain eligible.
    for face in ob.data.polygons:
        need(len(face.vertices)==3,'First Origin to Geometry draft supports triangle faces only')
        a,b,c=(tuple(Fraction(x)for x in positions[i])for i in face.vertices)
        u=tuple(y-x for x,y in zip(a,b));v=tuple(y-x for x,y in zip(a,c))
        need(any(u[i]*v[j]-u[j]*v[i] for i,j in ((0,1),(1,2),(2,0))),
             'Degenerate native triangle unsupported')
    world=tuple(tuple(ob.matrix_world@v.co)for v in ob.data.vertices)
    need(len(world)==len(positions)and all(len(p)==3 and all(type(x)is float and
         math.isfinite(x) and abs(x)<=2*base.MAX_COORD for x in p)for p in world),
         'Invalid actual native world vertex witness')
    observed={'full':full,'ownership':ownership,'catalog':catalog(data_api),
              'objectsExtra':poses,'meshesExtra':extras,'public':typed.scene_public(context,version),
              'transform':transform,'positions':positions,'world':world}
    # Force complete typed finite serialization immediately, including peers.
    typed.typed_bytes(observed)
    return observed


def expected_after(before,targets,next_loc,world):
    raw,rest,mats=before['full']
    m=raw['meshes'][0]
    expected_mesh=base.expected_mesh(m,targets)
    old=before['transform'];old_loc=identity_transform(old)
    expected_matrix=list(old['matrix'])
    for i,x in zip(TRANSLATION_INDICES,next_loc):expected_matrix[i]=x
    new_t={**old,'matrix':expected_matrix,'matrixBits':typed.f32_hex(expected_matrix),
           'origin':list(next_loc),'originBits':typed.f32_hex(next_loc)}
    owners=[];matched=0
    for row in raw['owners']:
        # Identify **actual target Mesh pointer** (sole verified owner) and
        # require original owner pose consistency, not a client-supplied name.
        if row[2]!=m[1]:
            owners.append(row);continue
        matched+=1
        need(raw_equal(tuple(row[3]),tuple(old['matrix'])) and raw_equal(tuple(row[4]),old_loc),
             'Target native owner matrix/location witness mismatch')
        owners.append((*row[:3],tuple(expected_matrix),next_loc,*row[5:]))
    need(matched==1,'Expected exactly one actual target mesh owner')
    return {**before,'full':({**raw,'owners':tuple(owners),'meshes':(expected_mesh,)},rest,mats),
            'transform':new_t,'positions':targets,'world':world}


def plan(context,data_api,data,version):
    ob,mode=strict_context(context,data_api,data,version)
    before=capture(context,data_api,ob,version)
    p=before['positions'];centre=base.center_of(p,mode,version)
    targets=base.targets_of(p,centre)
    loc,world=exact_world_plan(p,identity_transform(before['transform']),centre,targets)
    need(raw_equal(before['world'],world),'Actual native preflight world bits differ from exact identity prediction')
    expected=expected_after(before,targets,loc,world)
    need(raw_equal(before,capture(context,data_api,ob,version)),
         'Read-only Origin to Geometry preflight changed native witness')
    return ob,before,expected,mode,centre


def verify_after(expected,actual):
    need(raw_equal(expected,actual),
         'Native Origin to Geometry compensation or protected raw witness mismatch; rollback required')


def apply(context,data_api,data,*,enabled=False):
    need(enabled is True,'Origin to Geometry draft disabled')
    import bpy
    runtime(context,data_api,bpy.app.version)
    ob,before,expected,mode,centre=plan(context,data_api,data,bpy.app.version)
    layer=context.view_layer
    saved=tuple((o,o.select_get(view_layer=layer))for o in layer.objects)
    active=layer.objects.active
    try:
        for o,was in saved:
            if was!=(o==ob):o.select_set(o==ob,view_layer=layer)
        layer.objects.active=ob
        need(tuple(bpy.context.selected_editable_objects)==(ob,) and layer.objects.active==ob,
             'Native editable singleton staging failed')
        op=bpy.ops.object.origin_set
        need(op.poll(),'Native Origin to Geometry poll failed')
        # Sole mutation: actual native C operator; no Python transform fallback.
        need(op(type='ORIGIN_GEOMETRY',center=mode)=={'FINISHED'},
             'Native Origin to Geometry failed')
    finally:
        for o,was in saved:
            if o.select_get(view_layer=layer)!=was:o.select_set(was,view_layer=layer)
        layer.objects.active=active
        layer.update()
    actual=capture(context,data_api,ob,bpy.app.version)
    verify_after(expected,actual)
    return {'target':TARGET,'object':ob.name,'centerMode':mode,'center':list(centre),
            'originBeforeBits':before['transform']['originBits'],'originAfterBits':actual['transform']['originBits'],
            'positionsBeforeBits':[typed.f32_hex(p)for p in before['positions']],
            'positionsAfterBits':[typed.f32_hex(p)for p in actual['positions']],
            'worldBits':[typed.f32_hex(p)for p in actual['world']]}
