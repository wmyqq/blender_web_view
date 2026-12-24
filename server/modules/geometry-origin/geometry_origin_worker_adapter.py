"""CORE20 default-off native geometry-to-origin worker adapter.

The leaf is the sole geometry mutation. Native full pointer witness and typed
stable semantic witness are separate. Server owns one-use proof/rollback.
Actual dual runtime, fresh archive, and ownership evidence pending.
"""
import hashlib
import math
import struct
import geometry_origin as leaf

KIND='GEOMETRY_ORIGIN_MOVE'
FLAGS=leaf.FLAGS
VERSIONS=leaf.VERSIONS
PLAN_KEYS={'kind','target','object','mesh','nativeVersion','pivot','flags','centerMode','center','centerBits',
           'count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','transform','cursor',
           'scene','frame','subframe','archivedSelection','protectedDigest'}
need=leaf.require
cert=leaf.cert
MAX_IDS=4096
MAX_MATERIALS=64  # Existing independently guarded simple-material witness budget.


def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN')=='1' and env.get('MODELER_DISABLE_GEOMETRY_ORIGIN')!='1'


def command(object_name,data):
    name=leaf.request(data)
    need(object_name==name,'Geometry to Origin singleton name mismatch')
    return {'target':leaf.TARGET,'object':name}


def f32_hex(values):
    return [struct.pack('<f',v).hex() for v in values]


def vector(values,size,bound,normal=False):
    values=list(values)
    need(len(values)==size and all(type(v) in (int,float) and math.isfinite(v) and abs(v)<=bound
         and struct.unpack('<f',struct.pack('<f',v))[0]==v and
         (not normal or v==0 or abs(v)>=2.**-126) for v in values),'Unsupported native public vector')
    return values


def same_wire(a,b):
    if type(a) is dict:
        return type(b) is dict and set(a)==set(b) and all(same_wire(v,b[k]) for k,v in a.items())
    if type(a) is list:
        return type(b) is list and len(a)==len(b) and all(same_wire(x,y) for x,y in zip(a,b))
    if type(a) in (int,float) and type(b) in (int,float):
        return math.isfinite(a) and math.isfinite(b) and a==b
    return type(a) is type(b) and a==b


def typed_bytes(value):
    """Stable, type-tagged and length-prefixed semantic encoding.

    Native exact binary32 values keep their four raw bytes, including signed
    zero. Any wider certified RNA scalar is encoded losslessly as binary64.
    No repr/pickle, ambiguous string/int/float or raw pointers in public digest.
    """
    out=bytearray()
    def put(tag,payload):
        out.extend(tag);out.extend(struct.pack('<Q',len(payload)));out.extend(payload)
    def visit(v):
        if v is None:put(b'N',b'')
        elif type(v) is bool:put(b'B',b'1' if v else b'0')
        elif type(v) is int:put(b'I',str(v).encode('ascii'))
        elif type(v) is float:
            need(math.isfinite(v),'Nonfinite protected native witness')
            try:
                a=struct.pack('<f',v)
                if struct.unpack('<f',a)[0]==v:
                    put(b'F',a);return
            except OverflowError:pass
            put(b'D',struct.pack('<d',v))
        elif type(v) is str:put(b'S',v.encode('utf-8'))
        elif type(v) is bytes:put(b'Y',v)
        elif type(v) in (tuple,list):
            put(b'T' if type(v) is tuple else b'L',struct.pack('<Q',len(v)))
            for x in v:visit(x)
        elif type(v) is dict:
            need(all(type(k) is str for k in v),'Unsupported protected native map key')
            put(b'M',struct.pack('<Q',len(v)))
            for k in sorted(v):visit(k);visit(v[k])
        else:raise ValueError('Unsupported protected native witness value type')
    visit(value)
    return bytes(out)


def digest(value):
    return hashlib.sha256(typed_bytes(value)).hexdigest()


def exact_native(before,after):
    """Strong typed equality retains private live pointer identity."""
    return typed_bytes(before)==typed_bytes(after)


def identity(id_):
    if id_ is None:return None
    rna=id_.bl_rna.identifier
    name=id_.name_full
    need(type(rna) is str and leaf.valid_name(name) and getattr(id_,'library',None) is None,
         'Uncertain private native semantic ID identity')
    return (rna,name)


def plain_owner(id_):
    return (cert.local_id(id_) and not id_.use_fake_user and not getattr(id_,'use_extra_user',False)
            and not getattr(id_,'asset_data',None) and not getattr(id_,'animation_data',None) and not id_.keys())


def ownership_witness(data_api):
    """Conservative first archive-persistence scope.

    All existing Mesh and Material IDs require known non-orphan DATA-slot/
    Object owner relationships, no unexplained latent references or standalone
    node groups. Reuse prior read-only simple material certificate only,
    no fake-user alteration or cleanup. Fresh independent archive oracle
    remains mandatory; unsupported ownership is refused, not guessed.
    """
    from material_preserve import material_stamp,outgoing_guard
    meshes=list(data_api.meshes);mats=list(data_api.materials)
    need(len(meshes)<=MAX_IDS and len(mats)<=MAX_MATERIALS and len(data_api.node_groups)==0,
         'Uncertain archive material/node group ownership or budget')
    owners=list(data_api.objects)
    need(len(owners)<=MAX_IDS,'Archive owner inventory over budget')
    by_mesh={m:[] for m in meshes};by_mat={m:{} for m in mats}
    for ob in owners:
        if ob.type!='MESH':continue
        m=ob.data
        need(m in by_mesh and cert.local_id(ob) and not ob.keys(),
             'Uncertain archive mesh object owner')
        by_mesh[m].append(ob)
        slots=list(ob.material_slots)
        need(len(slots)==len(m.materials) and all(sl.link=='DATA' and sl.material==mat for sl,mat in zip(slots,m.materials)),
             'Uncertain archive Object material override or latent slot')
    for mesh in meshes:
        need(plain_owner(mesh) and mesh.shape_keys is None and not mesh.has_custom_normals and by_mesh[mesh],
             'Uncertain orphan or unsupported archive mesh ownership')
        need(len(mesh.materials)<=256,'Archive material slots over budget')
        for mat in mesh.materials:
            if mat is None:continue
            need(mat in by_mat,'Uncertain archive material identity')
            by_mat[mat][mesh]=by_mat[mat].get(mesh,0)+1
    # Native complete ID map with bounded known inventory. Compare counts and
    # exact occurrences, not just sets; latent Object overrides fail closed.
    users=data_api.user_map()
    need(len(users)<=MAX_IDS and sum(len(x) for x in users.values())<=16384,
         'Archive native ID ownership map over budget')
    mesh_rows=[];material_rows=[];trees=set()
    for mesh in meshes:
        expected=set(by_mesh[mesh])
        need(set(users.get(mesh,()))==expected and mesh.users==len(expected)
             and all(ob.user_of_id(mesh)==1 for ob in expected),
             'Uncertain orphan or external archive mesh ownership')
        mesh_rows.append((identity(mesh),mesh.users,tuple(sorted(identity(ob) for ob in expected))))
    for mat in mats:
        expected=by_mat[mat]
        need(plain_owner(mat) and expected and set(users.get(mat,()))==set(expected)
             and mat.users==sum(expected.values()) and all(ob.user_of_id(mat)==n for ob,n in expected.items()),
             'Uncertain orphan or external archive material ownership')
        tree=mat.node_tree
        if tree is not None:
            need(tree not in trees and tree.is_embedded_data and tree.library is None and tree.override_library is None,
                 'Uncertain archive material node-tree owner')
            trees.add(tree)
        # Exact established read-only native simple material/tree witness;
        # unknown RNA, external node IDs and complex graphs refuse.
        stamp=material_stamp(mat)
        outgoing_guard(mat,users)
        material_rows.append((identity(mat),mat.users,tuple(sorted((identity(m),n) for m,n in expected.items())),
                              identity(tree),stamp))
    return (tuple(sorted(mesh_rows)),tuple(sorted(material_rows)))


def target_transform(ob):
    m=vector(cert.matrix(ob),16,1000000.)
    p=vector(ob.location,3,1000.)
    e=vector(ob.rotation_euler,3,1000000.);q=vector(ob.rotation_quaternion,4,1000000.)
    a=vector(ob.rotation_axis_angle,4,1000000.);s=vector(ob.scale,3,1000.)
    need(ob.rotation_mode in ('XYZ','XZY','YXZ','YZX','ZXY','ZYX') and all(x>0 for x in s)
         and m[12:]==[0.,0.,0.,1.] and f32_hex([m[i] for i in (3,7,11)])==f32_hex(p),
         'Unsupported native target transform witness')
    return {'matrix':m,'matrixBits':f32_hex(m),'origin':p,'originBits':f32_hex(p),'rotationMode':ob.rotation_mode,
            'eulerBits':f32_hex(e),'quaternionBits':f32_hex(q),'axisAngleBits':f32_hex(a),'scaleBits':f32_hex(s)}


def cursor_public(c):
    p=vector(c.location,3,1000.)
    m=vector((x for row in c.matrix for x in row),16,1000000.)
    e=vector(c.rotation_euler,3,1000000.);q=vector(c.rotation_quaternion,4,1000000.);a=vector(c.rotation_axis_angle,4,1000000.)
    need(c.rotation_mode in ('XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE')
         and m[12:]==[0.,0.,0.,1.] and [m[i] for i in (3,7,11)]==p,'Unsupported native cursor pose witness')
    return {'mode':c.rotation_mode,'location':p,'locationBits':f32_hex(p),'matrixBits':f32_hex(m),
            'eulerBits':f32_hex(e),'quaternionBits':f32_hex(q),'axisAngleBits':f32_hex(a)}


def scene_public(context,version):
    need(tuple(version) in VERSIONS,'Unsupported native Blender runtime')
    scene=context.scene;layer=context.view_layer
    pivot,values=cert.scene_flags(scene);mode=leaf.native_center_mode(pivot)
    need(len(values)==len(FLAGS) and all(x is False for x in values),'Unsupported native origin/child/auto-key flags')
    active=layer.objects.active
    saved={'active':active.name if active else None,'selected':[o.name for o in layer.objects if o.select_get(view_layer=layer)]}
    need(leaf.valid_name(scene.name) and (saved['active'] is None or leaf.valid_name(saved['active']))
         and len(saved['selected'])<=MAX_IDS and len(set(saved['selected']))==len(saved['selected'])
         and all(leaf.valid_name(n) for n in saved['selected'])
         and type(scene.frame_current) is int and abs(scene.frame_current)<=2147483647,
         'Unsupported native scene or saved selection identity')
    subframe=vector([scene.frame_subframe],1,1.)[0]
    need(subframe>=0.,'Unsupported native subframe')
    return {'nativeVersion':list(version),'pivot':pivot,'flags':dict(zip(FLAGS,values)),'centerMode':mode,
            'cursor':cursor_public(scene.cursor),'scene':scene.name,'frame':scene.frame_current,'subframe':subframe,'archivedSelection':saved}


def topology_public(row,cells):
    v,e,p=row[2:5];count=[len(v),len(e),len(p)]
    need(1<=count[0]<=1024 and count[1]<=30000 and count[2]<=30000,
         'Geometry to Origin public mesh counts unsupported')
    edges=[list(x[0]) for x in e];faces=[list(x[0]) for x in p]
    valid=lambda i:type(i)is int and 0<=i<count[0]
    need(all(len(x)==2 and x[0]!=x[1] and all(valid(i) for i in x) for x in edges)
         and all(3<=len(x)<=count[0] and len(set(x))==len(x) and all(valid(i) for i in x) for x in faces)
         and sum(count)+sum(map(len,faces))<=cells<=120000,'Geometry to Origin public topology/witness unsupported')
    hidden={'v':[i for i,x in enumerate(v) if x[2]],'e':[i for i,x in enumerate(e) if x[2]],'f':[i for i,x in enumerate(p) if x[2]]}
    return count,{'edges':edges,'faces':faces,'hidden':hidden}


def project_mesh(row,target,lookup):
    """Strip only coordinates of exact target position rows, retain all other data."""
    semantic=lookup(row[1])
    verts=row[2];attrs=row[5]
    if target:
        leaf.position_schema(row)  # exact original position attribute, never guessed.
        verts=tuple((('TARGET_POSITION',3),v[1],v[2]) for v in verts)
        attrs=tuple((*a[:3],('TARGET_POSITION_ARRAY',len(a[3]),3)) if a[0]=='position' else a for a in attrs)
    return (row[0],semantic,verts,row[3],row[4],attrs,*row[6:8],tuple(lookup(x) for x in row[8]))


def protected_projection(context,data_api,ob,full,ownership,public,transform):
    raw,rest,mats=full
    by_ptr={}
    def add(value):
        if value is None:return
        p=value.as_pointer();k=identity(value)
        need(p not in by_ptr or by_ptr[p]==k,'Ambiguous native pointer witness identity')
        by_ptr[p]=k
    for o in data_api.objects:add(o);add(o.data)
    for m in data_api.meshes:add(m)
    for m in data_api.materials:add(m);add(m.node_tree)
    vals=set(identity(o) for o in data_api.objects)
    need(len(vals)==len(data_api.objects),'Ambiguous native object semantic name')
    # Embedded trees can share generic name; actual owning material name
    # disambiguates each certified single-owner tree.
    for m in data_api.materials:
        if m.node_tree is not None:by_ptr[m.node_tree.as_pointer()]=('EmbeddedMaterialTree',identity(m),identity(m.node_tree))
    def lookup(p):
        if p is None:return None
        need(p in by_ptr,'Unresolved native protected pointer identity')
        return by_ptr[p]
    owners=[]
    for row in raw['owners']:
        owners.append((row[0],lookup(row[1]),lookup(row[2]),*row[3:10],
                       tuple((link,lookup(mat)) for link,mat in row[10]),row[11]))
    need(raw['scene']==context.scene.as_pointer() and raw['layer']==context.view_layer.as_pointer(),
         'Native scene/layer identity changed')
    semantic={'owners':tuple(owners),'scene':identity(context.scene),'layer':context.view_layer.name,
              'frame':raw['frame'],'mode':raw['mode'],'flags':raw['flags'],'cursors':raw['cursors'],
              'selected':raw['selected'],'active':lookup(raw['active']),
              'mesh':project_mesh(raw['meshes'][0],True,lookup),
              'rest':tuple(project_mesh(x,False,lookup) for x in rest),
              'materials':tuple((r[0],lookup(r[1]),r[2],r[3],r[4],lookup(r[5])) for r in mats),
              'ownership':ownership,'public':public,'targetTransform':transform,'targetIdentity':identity(ob)}
    return semantic


def capture(context,data_api,ob,version):
    own=ownership_witness(data_api)
    full=leaf.all_witness(context,data_api,ob)
    public=scene_public(context,version);t=target_transform(ob)
    row=full[0]['meshes'][0]
    cells=leaf.witness_cells(ob.data)
    count,topology=topology_public(row,cells)
    positions=tuple(tuple(vector(p,3,1000.,normal=True)) for p in leaf.position_schema(row))
    protected=protected_projection(context,data_api,ob,full,own,public,t)
    return {'full':full,'ownership':own,'public':public,'transform':t,'count':count,'topology':topology,
            'cells':cells,'positions':positions,'protected':protected,'digest':digest(protected),'mesh':ob.data.name_full}


def capture_equal(a,b):
    return exact_native(a,b)


def build_plan(context,data_api,object_name,data,version):
    d=command(object_name,data)
    ob,mode=leaf.strict_context(context,data_api,d)
    before=capture(context,data_api,ob,version)
    actual,old,chosen,center,targets=leaf.plan(context,data_api,d,version)
    need(actual==ob and mode==chosen and exact_native(old,before['full']) and capture_equal(before,capture(context,data_api,ob,version)),
         'Read-only Geometry to Origin plan altered native witness')
    center=vector(center,3,1000.,normal=True)
    target_bits=[f32_hex(vector(p,3,1000.,normal=True)) for p in targets]
    need(len(target_bits)==before['count'][0] and leaf.valid_name(before['mesh']),'Invalid native raw position plan')
    plan={'kind':KIND,**d,'mesh':before['mesh'],**before['public'],'center':center,'centerBits':f32_hex(center),
          'count':before['count'],'witnessCells':before['cells'],'positionsBeforeBits':[f32_hex(p) for p in before['positions']],
          'positionsAfterBits':target_bits,'topology':before['topology'],'transform':before['transform'],'protectedDigest':before['digest']}
    need(set(plan)==PLAN_KEYS,'Geometry to Origin plan schema mismatch')
    return plan,ob,before,targets


def preflight(context,data_api,object_name,data,version,env):
    need(enabled(env) and tuple(version) in VERSIONS,'Geometry to Origin disabled or unsupported Blender')
    return build_plan(context,data_api,object_name,data,version)[0]


def verify_after(context,data_api,ob,plan,before,targets,version):
    after=capture(context,data_api,ob,version)
    leaf.verify_after(before['full'],after['full'],targets)
    need(exact_native(before['protected'],after['protected']) and before['digest']==after['digest']
         and exact_native(before['ownership'],after['ownership'])
         and before['mesh']==after['mesh'] and before['cells']==after['cells'] and before['count']==after['count']
         and exact_native(before['topology'],after['topology'])
         and [f32_hex(p) for p in after['positions']]==plan['positionsAfterBits'],
         'Actual Geometry to Origin protected native/ownership witness mismatch; rollback required')
    result={**plan,'positionsAfterBits':[f32_hex(p) for p in after['positions']],
            'protectedDigest':after['digest'],'transform':after['transform'],**after['public'],
            'archivedSelectionBefore':before['public']['archivedSelection'],'archivedSelectionAfter':after['public']['archivedSelection']}
    return result,after


def context_from_public(public):
    return {'block':None,**{k:public[k] for k in ('nativeVersion','pivot','flags','centerMode','cursor')}}


def mesh_from_capture(captured,action_block):
    return {'block':None,'actionBlock':action_block,'mesh':captured['mesh'],'count':captured['count'],
            'witnessCells':captured['cells'],'positionsBits':[f32_hex(p) for p in captured['positions']],
            'transform':captured['transform'],'protectedDigest':captured['digest']}


def blocked_context(reason):
    return {'block':str(reason).strip()[:4096] or 'Unsupported Geometry to Origin context','nativeVersion':None,'pivot':None,'flags':None,'centerMode':None,'cursor':None}


def blocked_mesh(reason):
    return {'block':str(reason).strip()[:4096] or 'Unsupported Geometry to Origin mesh','actionBlock':None,'mesh':None,'count':None,
            'witnessCells':None,'positionsBits':None,'transform':None,'protectedDigest':None}


ERRORS=(ValueError,RuntimeError,TypeError,AttributeError,ReferenceError,IndexError,KeyError,OverflowError,UnicodeError)


def metadata(context,data_api,ob,version,preview=False):
    try:
        need(not preview and context.mode=='OBJECT' and cert.local_id(context.scene),'Read-only or unsupported native origin context')
        public=scene_public(context,version)
        ctx=context_from_public(public)
    except ERRORS as e:return blocked_context(e),blocked_mesh(e)
    try:
        need(ob is not None,'No active native mesh')
        actual,mode=leaf.strict_context(context,data_api,{'target':leaf.TARGET,'object':ob.name})
        need(actual==ob,'Active native mesh identity differs')
        captured=capture(context,data_api,ob,version)
        try:
            center=leaf.center_of(captured['positions'],mode,version)
            targets=leaf.targets_of(captured['positions'],center)
            leaf.expected_mesh(captured['full'][0]['meshes'][0],targets)
            action=None
        except ERRORS as e:action=str(e).strip()[:4096] or 'Unsupported native geometry source'
        return ctx,mesh_from_capture(captured,action)
    except ERRORS as e:return ctx,blocked_mesh(e)


def verify_snapshot(result,plan,after):
    expected_context=context_from_public(after['public'])
    mesh=result.get('mesh')
    need(result.get('version')=='.'.join(map(str,plan['nativeVersion'])) and
         result.get('scene')==plan['scene'] and result.get('frame')==plan['frame'] and
         same_wire(result.get('objectSelection'),plan['archivedSelection']) and
         same_wire(result.get('transformPivot'),{'mode':plan['pivot'],'cursorWorld':plan['cursor']['location']}) and
         same_wire(result.get('geometryOriginContext'),expected_context),
         'Actual snapshot native context mismatch; rollback required')
    timeline=result.get('timeline')
    need(type(timeline)is dict and same_wire(timeline.get('frame'),plan['frame']) and same_wire(timeline.get('subframe'),plan['subframe']),
         'Actual snapshot native frame mismatch')
    need(type(mesh)is dict and mesh.get('name')==plan['object'] and same_wire(mesh.get('count'),plan['count']) and
         same_wire(mesh.get('matrix'),plan['transform']['matrix']) and same_wire(mesh.get('position'),plan['transform']['origin']) and
         all(same_wire(mesh.get(k),plan['topology'][k]) for k in ('edges','faces','hidden')) and
         same_wire(mesh.get('vertices'),[[round(x,7) for x in p] for p in after['positions']]),
         'Actual snapshot native raw topology/rounded display mismatch; rollback required')
    meta=mesh.get('geometryOrigin')
    need(type(meta)is dict and same_wire(meta,mesh_from_capture(after,meta.get('actionBlock'))) and
         (meta.get('actionBlock') is None or type(meta['actionBlock'])is str and 0<len(meta['actionBlock'])<=4096),
         'Actual native raw mesh metadata mismatch; rollback required')
    rows=result.get('objects')
    need(type(rows)is list and len(rows)<=MAX_IDS and all(type(r)is dict and leaf.valid_name(r.get('name')) for r in rows)
         and len({r['name'] for r in rows})==len(rows),'Actual native compact object inventory mismatch')
    target=[r for r in rows if r['name']==plan['object']]
    need(len(target)==1 and target[0].get('kind')=='MESH' and same_wire(target[0].get('count'),plan['count']),
         'Actual native compact target mismatch')


def commit(context,data_api,object_name,data,version,env,snapshot):
    need(enabled(env) and tuple(version) in VERSIONS,'Geometry to Origin disabled or unsupported Blender')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict,
         'Geometry to Origin requires server-owned proof wrapper')
    d=command(object_name,data['command'])
    plan,ob,before,targets=build_plan(context,data_api,object_name,d,version)
    need(same_wire(plan,data['expected']),'Geometry to Origin server-owned plan expired; no write')
    actual=leaf.apply(context,data_api,d,enabled=True)
    need(same_wire(actual,{'target':leaf.TARGET,'object':object_name,'centerMode':plan['centerMode'],'center':plan['center']})
         and f32_hex(actual['center'])==plan['centerBits'],'Native Geometry to Origin leaf receipt mismatch')
    receipt,after=verify_after(context,data_api,ob,plan,before,targets,version)
    result=snapshot(object_name)
    verify_snapshot(result,plan,after)
    final,final_state=verify_after(context,data_api,ob,plan,before,targets,version)
    need(same_wire(receipt,final) and capture_equal(after,final_state),'Snapshot altered native Geometry to Origin witness')
    result['objectGeometryOrigin']=receipt
    return result
