"""CORE20 gated, unwired Geometry to Origin: actual native origin_set only.

Native candidate source; no production claim before independent genuine native
operator default/explicit/reopened archive oracle on supported exact runtimes.
Call only within checkpoint-owning worker transaction; any exception rolls back.
"""
import math
import struct
import object_keep_offset as cert

OP='geometry_to_origin'
TARGET='GEOMETRY_ORIGIN'
PIVOTS=frozenset(('MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'))
VERSIONS=((4,3,2),(5,3,1))
MAX_VERTICES=1024
MAX_COORD=cert.MAX_COORD
MAX_ELEMENTS=cert.MAX_ELEMENTS
MAX_OBJECTS=cert.MAX_OBJECTS
MAX_SCENES=cert.MAX_SCENES
FLAGS=cert.FLAGS
require=cert.require


def valid_name(s):
    return type(s) is str and bool(s) and not any(
        ord(c)<32 or 127<=ord(c)<=159 or 0xd800<=ord(c)<=0xdfff for c in s
    ) and len(s.encode('utf-16-le'))//2<=256


def request(data):
    require(type(data) is dict and set(data)=={'target','object'} and data['target']==TARGET
            and valid_name(data['object']),'Invalid Geometry to Origin singleton request')
    return data['object']


def native_center_mode(pivot):
    require(type(pivot) is str and pivot in PIVOTS,'Unknown raw native pivot')
    return 'BOUNDS' if pivot=='BOUNDING_BOX_CENTER' else 'MEDIAN'


def round32(x):
    # Local full 1024*coordinate sum budget; don't broaden shared CORE17.
    require(math.isfinite(x) and abs(x)<=MAX_COORD*MAX_VERTICES,'Center arithmetic out of bounds')
    require(x==0. or abs(x)>=2.**-126,'Subnormal center arithmetic unsupported')
    return struct.unpack('=f',struct.pack('=f',x))[0]


def coordinate(x):
    require(type(x) in (float,int) and math.isfinite(x) and abs(x)<=MAX_COORD,
            'Native mesh coordinate out of bounds')
    q=round32(x)
    require(q==x,'Native mesh coordinate not exact binary32')
    # Deliberately narrow raw signed-zero input until native independent proof.
    require(struct.pack('=f',q)!=struct.pack('=f',-0.0),
            'Negative-zero raw mesh coordinate unsupported')
    return q


def center_of(positions,mode,version):
    require(tuple(version) in VERSIONS,'Unsupported Blender runtime')
    require(mode in ('MEDIAN','BOUNDS') and 1<=len(positions)<=MAX_VERTICES,
            'Geometry to Origin requires 1–1024 original vertices and known center')
    require(all(len(p)==3 for p in positions),'Invalid mesh coordinate arity')
    rows=[tuple(coordinate(x) for x in p) for p in positions]
    if mode=='BOUNDS':
        return tuple(round32(round32(min(p[i] for p in rows)+max(p[i] for p in rows))*.5)
                     for i in range(3))
    sums=[0.,0.,0.]
    for p in rows:
        for i,x in enumerate(p):
            sums[i]=round32(sums[i]+x)
    # 4.3 sequential vertex array accumulation. 5.3 deterministic chunk(1024)
    # reduction; scope permits only one chunk, then final +0 native reduction.
    if tuple(version)==(5,3,1):
        sums=[round32(0.+x) for x in sums]
    factor=round32(1./len(rows))
    return tuple(round32(x*factor) for x in sums)


def targets_of(positions,center):
    require(len(center)==3 and any(x!=0. for x in center),'Geometry already centered; no change')
    targets=[]
    for p in positions:
        # Native mesh_translate uses uniform additive native float32 negated
        # center; never replace this computation with a world transformation.
        q=tuple(round32(x+(-c)) for x,c in zip(p,center))
        require(all(math.isfinite(x) and abs(x)<=MAX_COORD for x in q),'Centered position out of bounds')
        targets.append(q)
    require(any(tuple(p)!=q for p,q in zip(positions,targets)),
            'Geometry numerically unchanged; no write')
    return tuple(targets)


def strict_context(context,data_api,data):
    name=request(data)
    s,layer=context.scene,context.view_layer
    require(context.mode=='OBJECT' and cert.local_id(s) and len(data_api.scenes)<=MAX_SCENES
            and len(data_api.objects)<=MAX_OBJECTS and len(layer.objects)<=MAX_OBJECTS,
            'Unwritable/over-budget object context')
    pivot,flags=cert.scene_flags(s)
    mode=native_center_mode(pivot)
    # Strict subset only; no mutation of native settings.
    require(type(flags) is tuple and len(flags)==len(FLAGS) and all(x is False for x in flags),
            'Native origin/child/auto-key flags unsupported')
    o=layer.objects.get(name)
    require(o is not None and o.name==name and s.objects.get(name)==o,
            'Selected mesh unavailable in current view layer')
    require(o in context.selectable_objects,'Selected object not native selectable')
    cert.member_safe(o,layer)
    require(o.rotation_mode in ('XYZ','XZY','YXZ','YZX','ZXY','ZYX')
            and not any(o.lock_rotation) and not any(o.lock_scale),
            'Only ordinary unlocked Euler transform')
    require(1<=len(o.data.vertices)<=MAX_VERTICES,'Geometry to Origin requires 1–1024 original vertices')
    root=cert.collection_tree(s.collection)
    require(len(o.users_collection)==1 and o.users_collection[0] in root
            and cert.local_id(o.users_collection[0]),'Only one local collection in current scene')
    require(not any(sc!=s and sc.objects.get(o.name)==o for sc in data_api.scenes),
            'Object participates in another scene')
    by_id=data_api.user_map(subset={o})
    require(o in by_id and set(by_id[o])<=set(o.users_collection)|{s},'Incoming object ID reference')
    for other in data_api.objects:
        coll=other.instance_collection
        require(coll is None or coll.all_objects.get(o.name)!=o,
                'Object is visible through a collection instance')
    ordered,_=cert.evaluated_origins(context,[o])
    require(ordered==[o],'Native evaluated singleton unavailable')
    return o,mode


def witness_cells(mesh):
    return max(sum(len(a.data) for a in mesh.attributes),
               sum(len(x) for x in (mesh.vertices,mesh.edges,mesh.polygons,mesh.loops)))


def all_witness(context,data_api,o):
    # Bounded global raw mesh witness protects unselected data too; unknown
    # schema/cap refuses instead of silently omitting unrelated geometry.
    meshes=list(data_api.meshes)
    require(len(meshes)<=MAX_OBJECTS and sum(witness_cells(m) for m in meshes)<=MAX_ELEMENTS,
            'Aggregate mesh witness over budget')
    require(len(data_api.materials)<=4096,'Material witness over budget')
    raw=cert.context_witness(context,data_api,[o])
    rest=tuple(sorted((cert.mesh_witness(m) for m in meshes if m!=o.data),key=lambda x:x[0]))
    mats=tuple(sorted((m.name_full,m.as_pointer(),m.users,m.use_fake_user,tuple(m.diffuse_color),
                       m.node_tree.as_pointer() if m.node_tree else None) for m in data_api.materials))
    raw_float_stamp(raw['meshes']);raw_float_stamp(rest);raw_float_stamp(mats)
    return raw,rest,mats


def position_schema(mesh_row):
    attrs=[a for a in mesh_row[5] if a[0]=='position']
    require(len(attrs)==1 and attrs[0][:3]==('position','POINT','FLOAT_VECTOR'),
            'Native position attribute schema mismatch')
    positions=tuple(v[0] for v in mesh_row[2])
    require(len(positions)==len(attrs[0][3]) and
            all(cert.bits(a)==cert.bits(b) for a,b in zip(positions,attrs[0][3])),
            'Native Mesh.vertex and position attribute bits differ')
    return positions


def expected_mesh(mesh_row,targets):
    old_positions=position_schema(mesh_row)
    require(len(old_positions)==len(targets),'Native vertex positions count mismatch')
    # MeshEdge endpoint arrays already independently checked by certified witness.
    for e in mesh_row[3]:
        a,b=e[0]
        require(0<=a<len(targets) and 0<=b<len(targets),'Invalid edge endpoint')
        require(old_positions[a]==old_positions[b] or targets[a]!=targets[b],
                'Native precision would collapse a nonzero edge')
    verts=tuple((q,v[1],v[2]) for q,v in zip(targets,mesh_row[2]))
    attrs=tuple((*a[:3],targets) if a[0]=='position' else a for a in mesh_row[5])
    return (*mesh_row[:2],verts,mesh_row[3],mesh_row[4],attrs,*mesh_row[6:])


def plan(context,data_api,data,version):
    o,mode=strict_context(context,data_api,data)
    before=all_witness(context,data_api,o)
    positions=position_schema(before[0]['meshes'][0])
    center=center_of(positions,mode,version)
    targets=targets_of(positions,center)
    expected_mesh(before[0]['meshes'][0],targets)
    return o,before,mode,center,targets


def raw_float_stamp(v):
    # Preserve raw f32 signed-zero payloads in mesh/UV/material witnesses.
    if type(v) is float:
        require(math.isfinite(v),'Nonfinite native witness data')
        return ('f32',struct.pack('=f',v))
    if type(v) is tuple:
        return tuple(raw_float_stamp(x) for x in v)
    return v


def verify_after(before,after,targets):
    raw,rest,mats=before
    ar,arest,amats=after
    expected=expected_mesh(raw['meshes'][0],targets)
    require({k:v for k,v in raw.items() if k!='meshes'}==
            {k:v for k,v in ar.items() if k!='meshes'},'Protected native context changed; rollback required')
    require(tuple(cert.owner_transform_bits(r) for r in raw['owners'])==
            tuple(cert.owner_transform_bits(r) for r in ar['owners']),
            'Native object transform bits changed; rollback required')
    require(raw_float_stamp(ar['meshes'])==raw_float_stamp((expected,)) and
            raw_float_stamp(rest)==raw_float_stamp(arest) and raw_float_stamp(mats)==raw_float_stamp(amats),
            'Native mesh/material witness mismatch; rollback required')
    actual=position_schema(ar['meshes'][0])
    require(len(actual)==len(targets) and all(cert.bits(a)==cert.bits(b) for a,b in zip(actual,targets)),
            'Native centered vertex bits differ; rollback required')


def apply(context,data_api,data,*,enabled=False):
    require(enabled is True,'Geometry to Origin draft disabled pending native proof')
    import bpy
    require(context.scene==bpy.context.scene and context.view_layer==bpy.context.view_layer
            and data_api==bpy.data,'Native operator context mismatch')
    o,before,mode,center,targets=plan(context,data_api,data,bpy.app.version)
    layer=context.view_layer
    saved=tuple((other,other.select_get(view_layer=layer)) for other in layer.objects)
    active=layer.objects.active
    try:
        for other,selected in saved:
            if selected:other.select_set(False,view_layer=layer)
        o.select_set(True,view_layer=layer)
        layer.objects.active=o
        require(tuple(bpy.context.selected_editable_objects)==(o,) and bpy.context.view_layer.objects.active==o,
                'Native editable singleton staging failed')
        require(bpy.ops.object.origin_set.poll(),'Native Geometry to Origin poll failed')
        # Real native command, no Python coordinate reconstruction.
        require(bpy.ops.object.origin_set(type='GEOMETRY_ORIGIN',center=mode)=={'FINISHED'},
                'Native Geometry to Origin failed')
    finally:
        for other,state in saved:
            if other.select_get(view_layer=layer)!=state:
                other.select_set(state,view_layer=layer)
        layer.objects.active=active
        layer.update()
    after=all_witness(context,data_api,o)
    verify_after(before,after,targets)
    return {'target':TARGET,'object':o.name,'centerMode':mode,'center':list(center)}
