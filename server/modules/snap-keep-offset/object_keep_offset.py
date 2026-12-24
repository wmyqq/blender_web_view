"""Unwired, default-off draft: ordinary root meshes, native MEDIAN_POINT only.

NO production claim until independent actual VIEW_3D native operator oracle passes.
This leaf applies guarded RNA location changes, not a native operator invocation.
Call only within an owning checkpoint/rollback transaction.
"""
import math
import struct

MAX_OBJECTS = 4096
MAX_SCENES = 32
MAX_ELEMENTS = 120000
MAX_COORD = 1000.
TARGET = 'OBJECT_SELECTION_KEEP_OFFSET'
ATTR_FIELDS = {'FLOAT':'value', 'INT':'value', 'INT8':'value', 'BOOLEAN':'value',
               'FLOAT_VECTOR':'vector', 'FLOAT2':'vector',
               'FLOAT_COLOR':'color', 'BYTE_COLOR':'color_srgb'}
FLAGS = ('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
ROT_FIELDS = ('rotation_euler','rotation_quaternion','rotation_axis_angle')


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def request(data):
    require(type(data) is dict and set(data)=={'target','objects','active'}
            and data['target']==TARGET, 'Invalid Keep Offset request')
    names=data['objects']
    require(type(names) is list and 2<=len(names)<=64
            and all(type(n) is str and 0<len(n)<=256 for n in names)
            and len(set(names))==len(names)
            and type(data['active']) is str and data['active'] in names,
            'Keep Offset needs 2–64 distinct names and an active selected mesh')
    return tuple(names), data['active']


def finite(values, limit=MAX_COORD):
    v=tuple(float(x) for x in values)
    require(all(math.isfinite(x) and abs(x)<=limit for x in v),'Nonfinite/over-budget transform')
    return v


def rounded(x):
    # Native arithmetic uses binary32 at EACH operation; do not collapse
    # (loc+offset)-loc or use Python-double mean/division in its place.
    # Reject subnormal intermediates: no assumptions about runtime FTZ mode.
    require(math.isfinite(x) and abs(x)<=MAX_COORD*128., 'Intermediate out of bounds')
    require(x==0. or abs(x)>=2.**-126, 'Subnormal transform arithmetic unsupported')
    return struct.unpack('=f',struct.pack('=f',x))[0]


def f32(x):
    require(math.isfinite(x) and abs(x)<=MAX_COORD,'Keep Offset coordinate out of bounds')
    return rounded(x)


def bits(values):
    return tuple(struct.pack('=f',x) for x in values)


def native_targets(ordered_origins, cursor):
    """Ordered native binary32 rounding model, independently checked against oracle.
    Input rows are in evaluated ViewLayer Base order, not browser request order.
    """
    require(2<=len(ordered_origins)<=64,'Invalid native origin count')
    sums=[0.,0.,0.]
    for origin in ordered_origins:
        for i,x in enumerate(origin):
            sums[i]=rounded(sums[i]+f32(x))
    factor=rounded(1./len(ordered_origins))
    center=tuple(rounded(x*factor) for x in sums)
    delta=tuple(rounded(f32(x)-y) for x,y in zip(cursor,center))
    require(sum(x*x for x in delta)>1e-12,'Already at cursor')
    targets=[]
    for origin in ordered_origins:
        # Native snap.cc computes destination, subtracts original world
        # location, and adds that rounded parent-relative delta to ob.loc.
        target=tuple(f32(x+rounded(rounded(x+y)-x)) for x,y in zip(origin,delta))
        require(any(a!=b for a,b in zip(origin,target)),
                'Float32 rounding makes one selected object immovable')
        targets.append(target)
    return targets,delta


def evaluated_origins(context, obs):
    # RNA ViewLayer.objects iterates the original object_bases list. The
    # native centroid iterates the EVALUATED view layer through that same list.
    # Match each original to the exact evaluated identity; no guessed order.
    dg=context.evaluated_depsgraph_get()
    require(dg.view_layer==context.view_layer and dg.scene==context.scene,
            'Evaluated graph context mismatch')
    mapping={o.evaluated_get(dg).as_pointer():o for o in obs}
    require(len(mapping)==len(obs),'Nonunique evaluated object identity')
    matched=[(o,mapping[o.as_pointer()]) for o in dg.view_layer_eval.objects if o.as_pointer() in mapping]
    require(len(matched)==len(obs) and len({e.as_pointer() for e,_ in matched})==len(obs),
            'Native evaluated Base order unavailable')
    origins=[]
    for e,o in matched:
        origin=finite(e.matrix_world.translation)
        require(bits(origin)==bits(finite(o.location)) and bits(origin)==bits(finite(o.matrix_world.translation)),
                'Evaluated origin differs from ordinary root location')
        origins.append(origin)
    return [o for _,o in matched],origins


def matrix(o):
    return finite((x for row in o.matrix_world for x in row), 1000000.)


def pose(cursor):
    loc=finite(cursor.location)
    raw=tuple(finite(getattr(cursor,k),1000000.) for k in ROT_FIELDS)
    mat=finite((x for row in cursor.matrix for x in row),1000000.)
    return (cursor.rotation_mode,loc,raw,mat,(bits(loc),tuple(bits(r) for r in raw),bits(mat)))


def local_id(id_):
    return id_.library is None and id_.override_library is None and id_.is_editable is True


def scene_flags(s):
    ts=s.tool_settings
    return (ts.transform_pivot_point, tuple(getattr(ts,k) for k in FLAGS))


def collection_tree(collection):
    seen=set()
    pending=[collection]
    while pending:
        c=pending.pop()
        if c in seen:
            continue
        seen.add(c)
        require(len(seen)<=256,'Collection graph over budget')
        pending.extend(c.children)
    return seen


def member_safe(o, layer):
    require(o.type=='MESH' and o.mode=='OBJECT' and local_id(o) and local_id(o.data)
            and o.data.users==1 and o.data.shape_keys is None and not o.data.has_custom_normals
            and o.visible_get(view_layer=layer) and not o.hide_get(view_layer=layer)
            and not o.hide_select and not o.hide_viewport,
            'Only visible selectable independent local ordinary meshes')
    require(o.parent is None and not o.children and not o.constraints
            and o.animation_data is None and o.data.animation_data is None
            and o.rigid_body is None and o.rigid_body_constraint is None
            and not any(o.lock_location) and not o.modifiers and not o.particle_systems
            and o.instance_type=='NONE' and not o.keys() and not o.data.keys(),
            'Unsupported dependency, custom property or locked transform')
    require(tuple(o.delta_location)==(0.,0.,0.) and tuple(o.delta_rotation_euler)==(0.,0.,0.)
            and tuple(o.delta_rotation_quaternion)==(1.,0.,0.,0.)
            and tuple(o.delta_scale)==(1.,1.,1.) and all(x>0 for x in finite(o.scale)),
            'Only ordinary positive-scale root transforms')
    m=matrix(o)
    require(m[12:]==(0.,0.,0.,1.) and tuple(m[4*i+3] for i in range(3))==finite(o.location)
            and abs(o.matrix_world.to_3x3().determinant())>1e-8,
            'Root world matrix/location mismatch or singular transform')


def strict_context(context, data_api, data):
    names,active=request(data)
    s,layer=context.scene,context.view_layer
    require(context.mode=='OBJECT' and local_id(s) and len(data_api.scenes)<=MAX_SCENES
            and len(data_api.objects)<=MAX_OBJECTS and len(layer.objects)<=MAX_OBJECTS,
            'Unwritable/over-budget object context')
    require(scene_flags(s)==('MEDIAN_POINT',(False,False,False)),
            'Raw native MEDIAN_POINT and disabled origin/child/auto-key flags required')
    obs=[layer.objects.get(n) for n in names]
    require(all(o is not None and o.name==n and s.objects.get(n)==o for n,o in zip(names,obs)),
            'Selected mesh unavailable in current view layer')
    # The browser's explicit active+selection are authoritative for the command,
    # not the persisted Blender selection. All saved native selection stays unchanged.
    require(all(o in context.selectable_objects for o in obs),
            'Selected object not native selectable')
    for o in obs:
        member_safe(o,layer)
    root=collection_tree(s.collection)
    for o in obs:
        require(len(o.users_collection)==1 and o.users_collection[0] in root
                and local_id(o.users_collection[0]),
                'Only one local collection in current scene')
        require(not any(sc!=s and sc.objects.get(o.name)==o for sc in data_api.scenes),
                'Object participates in another scene')
    # Reject unknown incoming ID dependencies, including external constraints,
    # drivers, parenting, collection instances and other scene connections.
    by_id=data_api.user_map(subset=set(obs))
    for o in obs:
        allowed=set(o.users_collection)|{s}
        require(o in by_id and set(by_id[o])<=allowed,'Incoming object ID reference')
    for other in data_api.objects:
        coll=other.instance_collection
        require(coll is None or not any(coll.all_objects.get(o.name)==o for o in obs),
                'Object is visible through a collection instance')
    return obs


def value(item, field):
    raw=getattr(item,field)
    return raw if isinstance(raw,(bool,int,float)) else tuple(raw)


def attribute_witness(attr, edges, vertex_count):
    schema=(attr.name,attr.domain,attr.data_type)
    if attr.name=='.edge_verts' or attr.data_type=='INT32_2D':
        # Required built-in native edge endpoint storage, not generic INT32_2D
        # admission. Compare exact ordered native pair and vertex index range.
        require(schema==('.edge_verts','EDGE','INT32_2D'),
                'Unsupported generic mesh attribute type')
        pairs=tuple(tuple(x.value) for x in attr.data)
        require(len(pairs)==len(edges) and
                all(len(pair)==2 and all(type(v) is int and 0<=v<vertex_count for v in pair)
                    for pair in pairs) and pairs==edges,
                'Native edge endpoint attribute mismatch')
        return (*schema,pairs)
    require(attr.data_type in ATTR_FIELDS,'Unsupported generic mesh attribute type')
    return (*schema,tuple(value(x,ATTR_FIELDS[attr.data_type]) for x in attr.data))


def mesh_witness(mesh):
    attrs=tuple(mesh.attributes)
    require(len(attrs)<=64 and sum(len(a.data) for a in attrs)<=MAX_ELEMENTS
            and sum(len(x) for x in (mesh.vertices,mesh.edges,mesh.polygons,mesh.loops))<=MAX_ELEMENTS and len(mesh.materials)<=256,
            'Over-budget mesh witness')
    edges=tuple(tuple(e.vertices) for e in mesh.edges)
    # In a nonempty edge domain this built-in layer must exist exactly once.
    # No synthesized endpoint array or skipping unsupported attribute data.
    count=sum(a.name=='.edge_verts' for a in attrs)
    require(count==1 or (not edges and count==0),'Required native edge endpoint layer absent or duplicate')
    witness=tuple(attribute_witness(a,edges,len(mesh.vertices)) for a in attrs)
    return (mesh.name_full,mesh.as_pointer(),
            tuple((tuple(v.co),v.select,v.hide) for v in mesh.vertices),
            tuple((tuple(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges),
            tuple((tuple(p.vertices),p.select,p.hide,p.use_smooth,p.material_index) for p in mesh.polygons),
            witness,
            (mesh.uv_layers.active_index,mesh.attributes.active_index,
             mesh.color_attributes.active_color_index,mesh.color_attributes.render_color_index,
             mesh.has_custom_normals),
            tuple((u.name,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv)) for u in mesh.uv_layers),
            tuple(m.as_pointer() if m else None for m in mesh.materials))


def context_witness(context, data_api, obs):
    s,layer=context.scene,context.view_layer
    # Native saved selection, cursor pose and all unselected transforms are protected.
    # Check all data objects because dependencies can extend beyond this view layer.
    owner=tuple(sorted((o.name_full,o.as_pointer(),o.data.as_pointer() if o.data else None,
                       matrix(o),tuple(o.location),tuple(o.rotation_euler),tuple(o.rotation_quaternion),
                       tuple(o.rotation_axis_angle),o.rotation_mode,tuple(o.scale),
                       tuple((sl.link,sl.material.as_pointer() if sl.material else None) for sl in o.material_slots),
                       o.active_material_index) for o in data_api.objects))
    return {'owners':owner,'scene':s.as_pointer(),'layer':layer.as_pointer(),
            'frame':(s.frame_current,s.frame_subframe),'mode':context.mode,
            'flags':scene_flags(s),'cursors':tuple(sorted((x.name_full,pose(x.cursor)) for x in data_api.scenes)),
            'selected':tuple(sorted((o.name_full,o.select_get(view_layer=layer),o.hide_get(view_layer=layer)) for o in layer.objects)),
            'active':layer.objects.active.as_pointer() if layer.objects.active else None,
            'meshes':tuple(mesh_witness(o.data) for o in obs)}


def plan(context,data_api,data):
    obs=strict_context(context,data_api,data)
    total=sum(max(sum(len(a.data) for a in o.data.attributes),
                  sum(len(x) for x in (o.data.vertices,o.data.edges,o.data.polygons,o.data.loops))) for o in obs)
    require(total<=MAX_ELEMENTS,'Aggregate mesh witness over budget')
    ordered,origins=evaluated_origins(context,obs)
    targets,delta=native_targets(origins,finite(context.scene.cursor.location))
    proposed={o.name_full:target for o,target in zip(ordered,targets)}
    old=context_witness(context,data_api,obs)
    return obs,old,proposed,delta


def owner_transform_bits(row):
    # Numeric tuple equality is necessary for identity/string properties but
    # does not distinguish +0.0 from -0.0. Independently witness the entire
    # native float32 transform channels and world matrix of every object.
    return tuple(bits(row[i]) for i in (3,4,5,6,7,9))


def apply(context,data_api,data,*,enabled=False):
    require(enabled is True,'Keep Offset draft disabled pending native proof')
    obs,before,proposed,delta=plan(context,data_api,data)
    for o in obs:
        o.location=proposed[o.name_full]
    context.view_layer.update()
    after=context_witness(context,data_api,obs)
    require({k:v for k,v in before.items() if k!='owners'}==
            {k:v for k,v in after.items() if k!='owners'},'Protected native context changed; rollback required')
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
    require(tuple(expected)==after['owners'],'Unexpected world basis/translation/dependency change; rollback required')
    require(tuple(owner_transform_bits(row) for row in expected)==
            tuple(owner_transform_bits(row) for row in after['owners']),
            'Protected native transform bits differ; rollback required')
    for row in after['owners']:
        if row[0] in proposed:
            target=proposed[row[0]]
            require(bits(row[4])==bits(target) and bits(tuple(row[3][i*4+3] for i in range(3)))==bits(target),
                    'Native float32 location/translation bits differ; rollback required')
    return {'target':TARGET,'objects':list(data['objects']),'active':data['active'],'offset':list(delta)}
