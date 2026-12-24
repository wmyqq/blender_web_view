"""CORE21 default-off, exact stock Shade Auto Smooth worker adapter.

Only v3 native leaf mutates the mesh/stock IDs. A dedicated verified stock
evaluation is exposed, never a generic NODES evaluation.
"""
import math
import struct
import hashlib
import object_auto_smooth as leaf
from geometry_origin_worker_adapter import typed_bytes,digest,vector,same_wire,f32_hex

need=leaf.need
VERSION=leaf.VERSION
MAX_IDS=4096
MAX_MATERIALS=64
PIVOTS=frozenset(('MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'))
FLAGS=('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
POSES=frozenset(('XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE'))
PLAN_KEYS={'kind','object','mesh','mode','selected','angleDegrees','angleRadians','angleBits','nativeVersion','buildHash',
 'stockExpected','count','loopCount','faceCount','smoothBefore','smoothAfter','sharpEdgesBefore','topologyDigest','sourceDigest',
 'sourceDigestAfterExpected','protectedDigest','modifierStackBefore','scene','frame','subframe','pivot','flags','archivedSelection','transform','cursor'}
ERRORS=(ValueError,RuntimeError,TypeError,AttributeError,ReferenceError,IndexError,KeyError,OverflowError,UnicodeError)


def enabled(env):
    return env.get('MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH')=='1' and env.get('MODELER_DISABLE_OBJECT_AUTO_SMOOTH')!='1'


def command(name,data):
    deg,angle=leaf.request(name,data)
    return {'mode':'OBJECT','selected':[name],'angleDegrees':deg},angle


def stock_expected():
    return {'assetSha256':leaf.ASSET_SHA,'assetSize':leaf.ASSET_SIZE,'structureSha256':leaf.STOCK_STRUCTURE_SHA,
            'graphSha256':leaf.STOCK_GRAPH_SHA,'encoding':'NATIVE_ARCHIVE_LINKED_ID'}


def capability(bpy):
    # leaf rejects other versions/builds BEFORE resolving or hashing assets.
    path=leaf.stock_asset(bpy)
    s=stock_expected()
    return {'block':None,'nativeVersion':list(bpy.app.version),'buildHash':bpy.app.build_hash.decode(),
            'assetSha256':leaf.sha(path.read_bytes()),'assetSize':path.stat().st_size,
            'structureSha256':s['structureSha256'],'graphSha256':s['graphSha256']}


def blocked(reason):
    return {'block':str(reason).strip()[:4096] or 'Unsupported native stock Auto Smooth','canAdd':False}


def transform_public(ob):
    m=vector((v for row in ob.matrix_world for v in row),16,1e6);p=vector(ob.location,3,1e6)
    e=vector(ob.rotation_euler,3,1e6);q=vector(ob.rotation_quaternion,4,1e6)
    a=vector(ob.rotation_axis_angle,4,1e6);s=vector(ob.scale,3,1e6)
    need(ob.rotation_mode in POSES and all(x!=0 for x in s) and m[12:]==[0.,0.,0.,1.]
         and f32_hex([m[i]for i in (3,7,11)])==f32_hex(p)
         and abs(ob.matrix_world.determinant())>1e-12
         and tuple(ob.delta_location)==(0.,0.,0.) and tuple(ob.delta_rotation_euler)==(0.,0.,0.)
         and tuple(ob.delta_rotation_quaternion)==(1.,0.,0.,0.) and tuple(ob.delta_scale)==(1.,1.,1.),
         'Unsupported stock Auto Smooth ordinary root transform')
    return {'matrix':m,'matrixBits':f32_hex(m),'origin':p,'originBits':f32_hex(p),'rotationMode':ob.rotation_mode,
            'eulerBits':f32_hex(e),'quaternionBits':f32_hex(q),'axisAngleBits':f32_hex(a),'scaleBits':f32_hex(s)}


def context_public(bpy):
    context=bpy.context;scene=context.scene;layer=context.view_layer
    pivot=scene.tool_settings.transform_pivot_point
    values={k:getattr(scene.tool_settings,k)for k in FLAGS}
    need(pivot in PIVOTS and all(type(v)is bool for v in values.values())and leaf.valid_name(scene.name)
         and type(scene.frame_current)is int and abs(scene.frame_current)<=2147483647,'Unsupported native shading context')
    subframe=vector([scene.frame_subframe],1,1.)[0];need(subframe>=0.,'Unsupported native shading subframe')
    active=layer.objects.active
    saved={'active':active.name if active else None,'selected':[o.name for o in layer.objects if o.select_get(view_layer=layer)]}
    need((saved['active'] is None or leaf.valid_name(saved['active'])) and len(saved['selected'])<=MAX_IDS
         and len(set(saved['selected']))==len(saved['selected']) and all(leaf.valid_name(x)for x in saved['selected']),
         'Unsupported native archived selection')
    c=scene.cursor;l=vector(c.location,3,1e6);m=vector((x for row in c.matrix for x in row),16,1e6)
    need(c.rotation_mode in POSES and m[12:]==[0.,0.,0.,1.] and [m[i]for i in (3,7,11)]==l,
         'Unsupported native cursor pose')
    cur={'mode':c.rotation_mode,'location':l,'locationBits':f32_hex(l),'matrixBits':f32_hex(m),
         'eulerBits':f32_hex(vector(c.rotation_euler,3,1e6)), 'quaternionBits':f32_hex(vector(c.rotation_quaternion,4,1e6)),
         'axisAngleBits':f32_hex(vector(c.rotation_axis_angle,4,1e6))}
    return {'scene':scene.name,'frame':scene.frame_current,'subframe':subframe,'pivot':pivot,'flags':values,
            'cursor':cur,'archivedSelection':saved}


def ident(v):
    if v is None:return None
    need(leaf.valid_name(v.name_full) and type(v.bl_rna.identifier)is str and v.library is None,
         'Uncertain stock original native semantic identity')
    return (v.bl_rna.identifier,v.name_full)


def semantic(value):
    # Stable typed names instead of native pointers, signed zero preserved by
    # typed_bytes. Native leaf exact_typed remains separate live identity proof.
    if value is None or type(value)in (bool,int,float,str,bytes):return value
    if type(value)is tuple:return tuple(semantic(x)for x in value)
    if type(value)is list:return [semantic(x)for x in value]
    if type(value)is dict:
        need(all(type(k)is str for k in value),'Unknown native semantic map')
        return {k:semantic(v)for k,v in value.items()}
    if hasattr(value,'bl_rna') and hasattr(value,'as_pointer'):return ('rna-id',ident(value))
    raise ValueError('Unknown native semantic witness type')


def source_projection(capture,smooth_rows):
    # CORE16.capture excludes face smooth from topology (typed sharp_face
    # carries it). Keep actual per-face smooth explicitly in this certificate.
    need(type(capture)is tuple and len(capture)==9 and type(capture[-1])is dict,'Unexpected native source witness schema')
    return (semantic(capture),tuple(smooth_rows))


def expected_source(capture,count):
    return source_projection((*capture[:-1],{k:v for k,v in capture[-1].items()if k!='sharp_face'}),(True,)*count)


def invariant_source(capture):
    # Only the native permitted sharp_face change and corresponding explicit
    # smooth booleans are omitted. Every other property/role preserved.
    return semantic((*capture[:-1],{k:v for k,v in capture[-1].items()if k!='sharp_face'}))


def plain(v,c):
    return (c.local_id(v) and not v.use_fake_user and not getattr(v,'use_extra_user',False)
            and not getattr(v,'asset_data',None)and not getattr(v,'animation_data',None)and not v.keys())


def ownership(bpy,c,new_ids):
    """Conservative original Mesh/Material DATA ownership/persistence witness.

    Only the actual already-verified stock group/library identities may be
    excluded. No fake-user changes, no orphan cleanup, no generic node groups.
    Existing CORE20 proof guard is deliberately not modified.
    """
    from material_preserve import material_stamp,outgoing_guard
    data=bpy.data;meshes=list(data.meshes);mats=list(data.materials);obs=list(data.objects)
    need(len(meshes)<=MAX_IDS and len(mats)<=MAX_MATERIALS and len(obs)<=MAX_IDS,'Stock native ID budget exceeded')
    stock_ids=set(data.node_groups)|set(data.libraries)
    need(stock_ids==set(new_ids),'Unknown node group/library ownership in stock scope')
    by_mesh={m:[] for m in meshes};by_mat={m:{} for m in mats}
    for o in obs:
        if o.type!='MESH':continue
        m=o.data
        need(m in by_mesh and c.local_id(o)and not o.keys(),'Uncertain native mesh owner')
        by_mesh[m].append(o)
        slots=list(o.material_slots)
        need(len(slots)==len(m.materials)and all(s.link=='DATA'and s.material==v for s,v in zip(slots,m.materials)),
             'Uncertain native Object material override/latent pointer')
    for m in meshes:
        need(plain(m,c)and m.shape_keys is None and not m.has_custom_normals and by_mesh[m],
             'Uncertain orphan or unsupported native mesh ownership')
        need(len(m.materials)<=256,'Native slots over budget')
        for mat in m.materials:
            if mat is None:continue
            need(mat in by_mat,'Unknown native material owner')
            by_mat[mat][m]=by_mat[mat].get(m,0)+1
    users=data.user_map()
    need(len(users)<=MAX_IDS and sum(len(x)for x in users.values())<=16384,'Native ID relationship budget exceeded')
    rows=[];trees={}
    for m in meshes:
        expected=set(by_mesh[m])
        need(set(users.get(m,()))==expected and m.users==len(expected)and all(o.user_of_id(m)==1 for o in expected),
             'Uncertain native orphan/external mesh owner')
        rows.append((ident(m),m.users,tuple(sorted(ident(o)for o in expected))))
    mat_rows=[]
    for m in mats:
        expected=by_mat[m]
        need(plain(m,c)and expected and set(users.get(m,()))==set(expected)and m.users==sum(expected.values())
             and all(o.user_of_id(m)==n for o,n in expected.items()),'Uncertain native orphan/external material owner')
        tree=m.node_tree
        if tree is not None:
            need(tree not in trees and tree.is_embedded_data and tree.library is None and tree.override_library is None,
                 'Unknown native embedded material tree owner')
            trees[tree]=('EmbeddedMaterialTree',ident(m),ident(tree))
        stamp=material_stamp(m);outgoing_guard(m,users)
        mat_rows.append((ident(m),m.users,tuple(sorted((ident(o),n)for o,n in expected.items())),
                         trees.get(tree),stamp))
    # Actual original ID relationship inventory excluding only new verified
    # stock IDs. No additional reference from stock nodes into old ID data.
    def stable(v):return trees.get(v)or ident(v)
    graph=[]
    for value,owners in users.items():
        if value in new_ids:continue
        need(not any(o in new_ids for o in owners),'New stock unexpectedly references original native data')
        rel=tuple(sorted((stable(o),o.user_of_id(value))for o in owners))
        graph.append((stable(value),value.users,value.use_fake_user,rel))
    need(len({x[0]for x in graph})==len(graph),'Ambiguous original native ID semantic identity')
    # Full material stamp is stable read-only; no pointer in digest.
    return (tuple(sorted(rows)),tuple(sorted(mat_rows)),tuple(sorted(graph)))


def old_semantic(bpy,ob,protected,new_ids):
    """Map v3 actual protected pointers to stable names; exact_typed live
    comparison is still mandatory separately for authoritative commit."""
    inventory,context,meshes,peers=protected
    addresses={}
    known_trees={m.node_tree.as_pointer():('EmbeddedMaterialTree',ident(m),ident(m.node_tree))for m in bpy.data.materials if m.node_tree is not None}
    def add(v,key=None):
        if v is None:return
        p=v.as_pointer();k=key if key is not None else known_trees.get(p)or ident(v)
        need(p not in addresses or addresses[p]==k,'Ambiguous original semantic identity')
        addresses[p]=k
    for v in bpy.data.user_map():
        if v not in new_ids:
            add(v)
    for o in bpy.data.objects:add(o);add(o.data)
    for m in bpy.data.meshes:add(m)
    for m in bpy.data.materials:
        add(m)
        if m.node_tree is not None:add(m.node_tree,('EmbeddedMaterialTree',ident(m),ident(m.node_tree)))
    def lookup(p):
        if p is None:return None
        need(p in addresses,'Unknown native protected identity')
        return addresses[p]
    owners=tuple((r[0],lookup(r[1]),lookup(r[2]),*r[3:10],
                  tuple((link,lookup(mat))for link,mat in r[10]),r[11])for r in context['owners'])
    need(context['scene']==bpy.context.scene.as_pointer()and context['layer']==bpy.context.view_layer.as_pointer(),
         'Original scene/layer identity drift')
    # Each mesh private pointer and original material reference becomes only
    # stable proven semantic name; all raw data payload remains unchanged.
    other_mesh=tuple(sorted((r[0],lookup(r[1]),*r[2:8],tuple(lookup(mat)for mat in r[8]))for r in meshes))
    catalog=tuple(sorted((r[0],lookup(r[2]),r[3])for r in inventory))
    need(len({r[1] for r in catalog})==len(catalog),'Ambiguous original stable native ID catalog')
    return {'catalog':catalog,'owners':owners,'scene':ident(bpy.context.scene),'layer':bpy.context.view_layer.name,
            'frame':context['frame'],'mode':context['mode'],'flags':context['flags'],'cursors':context['cursors'],
            'selected':context['selected'],'active':lookup(context['active']),'meshes':other_mesh,'peers':peers}


def shape_source(ob,limit,capture):
    m=ob.data
    count=[len(m.vertices),len(m.edges),len(m.polygons)];loops=len(m.loops)
    need(count[0]>=3 and count[1]>=3 and count[2]>0 and max(count)<=min(limit,30000)
         and 3*count[2]<=loops<=120000,'Stock Auto Smooth public mesh bounds unsupported')
    need(leaf.valid_name(m.name_full),'Invalid native source mesh name')
    sharp=[e.index for e in m.edges if e.use_edge_sharp]
    smooth=tuple(bool(p.use_smooth)for p in m.polygons)
    # topology includes vertex flags/weights, ordered endpoints/winding/loops,
    # material indices/slots, protected UV roles and all non-sharp_face attrs.
    topology=digest(invariant_source(capture))
    return count,loops,sharp,smooth,topology


def capture_state(bpy,ob,c,w,limit,new_ids=()):
    own=ownership(bpy,c,new_ids)
    capture=c.capture(ob);other=leaf.protected(bpy,ob,w)
    public=context_public(bpy);t=transform_public(ob)
    cnt,loops,sharp,smooth,topology=shape_source(ob,limit,capture)
    protected=({'source':invariant_source(capture),'other':old_semantic(bpy,ob,other,new_ids),
                'ownership':own,'context':public,'transform':t,'mesh':ident(ob.data)})
    return {'capture':capture,'other':other,'ownership':own,'context':public,'transform':t,'count':cnt,'loops':loops,'sharp':sharp,
            'smooth':smooth,'topology':topology,'protected':protected,'protectedDigest':digest(protected),
            'sourceDigest':digest(source_projection(capture,smooth)),'mesh':ob.data.name_full}


def same_capture(a,b):
    return (leaf.exact_typed(a['capture'],b['capture'])and leaf.exact_typed(a['other'],b['other'])
            and typed_bytes({k:v for k,v in a.items()if k not in ('capture','other')})==
                typed_bytes({k:v for k,v in b.items()if k not in ('capture','other')}))


def build_plan(bpy,ob,name,data,*,editable,selectable,limit,preview=False):
    d,angle=command(name,data)
    need(ob.name==name,'Native Auto Smooth singleton identity differs')
    deg,raw,path,before,other,c,w=leaf.preflight(bpy,ob,d,editable=editable,selectable=selectable,limit=limit,preview=preview)
    captured=capture_state(bpy,ob,c,w,limit)
    need(leaf.exact_typed(before,captured['capture'])and leaf.exact_typed(other,captured['other'])
         and same_capture(captured,capture_state(bpy,ob,c,w,limit))and leaf.angle_bits(raw)==leaf.angle_bits(angle)
         and leaf.stock_asset(bpy)==path,'Read-only Auto Smooth source/stock witness changed')
    n=captured['count'][2]
    plan={'kind':'OBJECT_AUTO_SMOOTH','object':name,'mesh':captured['mesh'],**d,'angleRadians':raw,'angleBits':leaf.angle_bits(raw),
          'nativeVersion':list(bpy.app.version),'buildHash':bpy.app.build_hash.decode(),'stockExpected':stock_expected(),
          'count':captured['count'],'loopCount':captured['loops'],'faceCount':n,'smoothBefore':sum(captured['smooth']),'smoothAfter':n,
          'sharpEdgesBefore':captured['sharp'],'topologyDigest':captured['topology'],'sourceDigest':captured['sourceDigest'],
          'sourceDigestAfterExpected':digest(expected_source(captured['capture'],n)),'protectedDigest':captured['protectedDigest'],
          'modifierStackBefore':[],**captured['context'],'transform':captured['transform']}
    need(set(plan)==PLAN_KEYS,'Native Auto Smooth plan schema mismatch')
    return plan,captured,c,w,path


def preflight(bpy,ob,name,data,env,*,editable,selectable,limit,preview=False):
    need(enabled(env),'Stock Auto Smooth draft disabled')
    return build_plan(bpy,ob,name,data,editable=editable,selectable=selectable,limit=limit,preview=preview)[0]


def actual_stock(bpy,ob,path,expected_angle=None):
    """Verify relation/graph before any new depsgraph evaluation or warning read."""
    need(len(ob.modifiers)==1 and ob.modifiers[0].type=='NODES','Not exact first-add stock modifier')
    mod=ob.modifiers[0];g=mod.node_group
    need(g is not None and mod.name==leaf.GROUP and g.name==leaf.GROUP and
         tuple(bpy.data.node_groups)==(g,), 'Not exact one native stock group/modifier')
    # Native relationship and graph independent pinned signature first.
    link=leaf.stock_library(bpy,g,path);graph=leaf.graph_witness(g)
    child=g.library;parent=child.archive_parent_library
    ap=mod.properties.inputs.Input_1;ip=mod.properties.inputs.Socket_1
    angle=ap.value
    need(type(angle)is float and math.isfinite(angle)and 0<=angle<=struct.unpack('<f',struct.pack('<f',math.pi))[0]
         and (angle!=0. or math.copysign(1.,angle)==1.) and type(ip.value)is bool and ip.value is False
         and not hasattr(ap,'use_attribute')and not hasattr(ip,'use_attribute')
         and (expected_angle is None or leaf.angle_bits(angle)==leaf.angle_bits(expected_angle)),'Wrong native stock typed input')
    # modifier_witness checks warning/property/actual owner now that stock
    # identity is actually proved, not on arbitrary node graphs.
    meta=leaf.modifier_witness(bpy,ob,path,angle)
    relation={'libraryCount':len(bpy.data.libraries),'nodeGroupCount':len(bpy.data.node_groups),'groupUsers':g.users,
              'parentUsers':parent.users,'childUsers':child.users,'groupLinkedPacked':g.is_linked_packed,
              'groupMissing':g.is_missing,'groupEditable':g.is_editable,'groupOverride':g.override_library is not None,
              'groupRuntime':g.is_runtime_data,'groupEvaluated':g.is_evaluated,'groupEmbedded':g.is_embedded_data,
              'groupWeakReference':g.library_weak_reference is not None,'childArchive':child.is_archive,'parentArchive':parent.is_archive,
              'childArchiveParentIsParent':child.archive_parent_library==parent,'parentHasArchiveParent':parent.archive_parent_library is not None,
              'parentChildCount':len(parent.archive_libraries),'childChildren':len(child.archive_libraries),
              'parentHasParent':parent.parent is not None,'childHasParent':child.parent is not None,
              'parentPackedFile':parent.packed_file is not None,'childPackedFile':child.packed_file is not None,
              'parentMissing':parent.is_missing,'childMissing':child.is_missing,'parentOverride':parent.override_library is not None,
              'childOverride':child.override_library is not None,
              'verifiedStockSource':leaf.stock_asset(bpy)==path}
    stock={**link,**graph,'assetSize':path.stat().st_size,'relation':relation}
    typed={'angleInputType':type(ap.value).__name__,'ignoreInputType':type(ip.value).__name__,
           'angleHasUseAttribute':hasattr(ap,'use_attribute'),'ignoreHasUseAttribute':hasattr(ip,'use_attribute'),
           'angleAttributeDriven':bool(getattr(ap,'use_attribute',False)),'ignoreAttributeDriven':bool(getattr(ip,'use_attribute',False))}
    return {'modifier':meta['modifier'],'angleRadians':meta['angleRadians'],'angleBits':meta['angleBits'],'ignoreSharpness':meta['ignoreSharpness'],
            **typed,'stock':stock},(g,parent,child)


def actual_evaluated(bpy,ob):
    expected=leaf.evaluated_witness(bpy,ob)
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.data
    need(ev.is_evaluated is True and leaf.exact_id(ev.original,ob),'Native stock evaluated object identity mismatch')
    leaf.exact_evaluated_geometry(ob.data,m)
    need(all(p.use_smooth for p in m.polygons),'Native stock evaluated smooth flags differ')
    sharp=[x.index for x in m.edges if x.use_edge_sharp]
    need(all(not a.use_edge_sharp or b.use_edge_sharp for a,b in zip(ob.data.edges,m.edges)),
         'Native stock authored sharp edge lost')
    normals=[tuple(x.vector)for x in m.corner_normals]
    need(len(normals)==len(m.loops) and all(all(math.isfinite(x)for x in n)and abs(sum(x*x for x in n)-1.)<=2e-5 for n in normals),
         'Invalid native stock evaluated raw corner normals')
    raw=hashlib.sha256(b''.join(struct.pack('<3f',*n)for n in normals)).hexdigest()
    need(expected['cornerNormalsSha256']==raw and expected['sharpEdgeCount']==len(sharp) and
         len(ob.modifiers)==1 and not ob.modifiers[0].node_warnings,'Native stock raw evaluation changed or warnings found')
    return {'count':expected['count'],'loopCount':len(m.loops),'sharpEdgeCount':len(sharp),'sharpEdges':sharp,'cornerNormalsSha256':raw},ev


def require_stock_read_scope(bpy,ob,c,*,editable,selectable,limit,preview):
    # Read-only actual source check without removing the certified modifier.
    # Reproduce strictly bounded original CORE16 prerequisites (no arbitrary
    # NODES or new mode); c.preflight itself refuses *all* stacks.
    layer=bpy.context.view_layer;scene=bpy.context.scene;m=ob.data
    need(not preview and tuple(bpy.app.version)==VERSION and bpy.context.mode=='OBJECT' and ob.type=='MESH'
         and ob.mode=='OBJECT' and editable(ob)and c.local_id(ob)and c.local_id(m)and m.users==1
         and m.shape_keys is None and selectable and ob.visible_get()and not ob.hide_select
         and layer.objects.get(ob.name)==ob and not m.has_custom_normals and m.attributes.get('custom_normal')is None
         and not ob.parent and not ob.children and not ob.constraints and not ob.animation_data and not getattr(m,'animation_data',None)
         and not ob.rigid_body and not ob.particle_systems and len(ob.users_collection)==1 and all(c.local_id(i)for i in ob.users_collection)
         and tuple(ob.users_scene)==(scene,)and not(bpy.data.user_map(subset={ob}).get(ob,set())-{scene,*ob.users_collection})
         and not any(x.hide for seq in(m.vertices,m.edges,m.polygons)for x in seq)and all(p.use_smooth for p in m.polygons)
         and m.attributes.get('sharp_face')is None and 0<len(m.polygons) and max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,
         'Unsupported original stock Auto Smooth read-only mesh')
    c.planar_geometry(m)


def read_stock(bpy,ob,path,*,editable,selectable,limit,preview=False):
    # Validate exact stock graph/relation before evaluating anything new.
    c,w=leaf.helpers()
    require_stock_read_scope(bpy,ob,c,editable=editable,selectable=selectable,limit=limit,preview=preview)
    raw,new_ids=actual_stock(bpy,ob,path)
    captured=capture_state(bpy,ob,c,w,limit,new_ids)
    ev,ev_obj=actual_evaluated(bpy,ob)
    need(same_capture(captured,capture_state(bpy,ob,c,w,limit,new_ids)),'Native stock readback altered source witness')
    return stock_meta(captured,raw,ev),ev_obj,captured


def source_meta(plan):
    return {'block':None,'canAdd':True,'mesh':plan['mesh'],'count':plan['count'],'loopCount':plan['loopCount'],
            'faceCount':plan['faceCount'],'smoothBefore':plan['smoothBefore'],'modifierStack':[],
            'sharpEdgesBefore':plan['sharpEdgesBefore'],'topologyDigest':plan['topologyDigest'],'sourceDigest':plan['sourceDigest'],
            'protectedDigest':plan['protectedDigest']}


def stock_meta(captured,raw,ev):
    return {'block':None,'mesh':captured['mesh'],'count':captured['count'],'loopCount':captured['loops'],
            'faceCount':captured['count'][2],'smoothAfter':sum(captured['smooth']),'sharpEdges':captured['sharp'],
            'topologyDigest':captured['topology'],'sourceDigest':captured['sourceDigest'],'protectedDigest':captured['protectedDigest'],
            'transform':captured['transform'],'modifierStack':[raw['modifier']],**raw,'evaluated':ev}


def metadata(bpy,ob,*,editable,selectable,limit,preview=False):
    try:cap=capability(bpy)
    except ERRORS as e:return {'block':str(e)[:4096]}, {'block':'Unsupported native stock context'},blocked(e),None,None
    try:
        need(not preview and bpy.context.mode=='OBJECT','Read-only stock Auto Smooth preview frame')
        ctx={'block':None,**context_public(bpy)}
    except ERRORS as e:return cap,{'block':str(e)[:4096]},blocked(e),None,None
    try:
        need(ob is not None,'No active native mesh')
        if len(ob.modifiers):
            # Nothing generic: verify exact stock linked archive identity and
            # semantic signature before actual evaluated normals.
            sm,ev,_=read_stock(bpy,ob,leaf.stock_asset(bpy),editable=editable,selectable=selectable,limit=limit,preview=preview)
            return cap,ctx,blocked('Stock modifier already exists; first-add only'),sm,ev
        plan,*_=build_plan(bpy,ob,ob.name,{'mode':'OBJECT','selected':[ob.name],'angleDegrees':30.},
                           editable=editable,selectable=selectable,limit=limit,preview=preview)
        return cap,ctx,source_meta(plan),None,None
    except ERRORS as e:return cap,ctx,blocked(e),None,None


def verify_after(bpy,ob,plan,initial,c,w,path,limit):
    raw,new_ids=actual_stock(bpy,ob,path,plan['angleRadians'])
    leaf.exact_source_after(c,ob,initial['capture'])
    after=capture_state(bpy,ob,c,w,limit,new_ids)
    need(leaf.exact_typed(initial['other'],after['other'])and typed_bytes(initial['ownership'])==typed_bytes(after['ownership'])
         and typed_bytes(initial['protected'])==typed_bytes(after['protected'])and after['protectedDigest']==plan['protectedDigest']
         and after['sourceDigest']==plan['sourceDigestAfterExpected']and after['topology']==plan['topologyDigest']
         and after['sharp']==plan['sharpEdgesBefore']and all(after['smooth'])and after['mesh']==plan['mesh'],
         'Native stock protected source/ownership witness changed; rollback required')
    ev,ev_obj=actual_evaluated(bpy,ob)
    need(same_capture(after,capture_state(bpy,ob,c,w,limit,new_ids)),'Native evaluated stock changed protected source')
    receipt={**plan,'archivedSelectionBefore':initial['context']['archivedSelection'],'archivedSelectionAfter':after['context']['archivedSelection'],
             'actualSourceDigestAfter':after['sourceDigest'],'actualProtectedDigest':after['protectedDigest'],
             'modifierStackAfter':[raw['modifier']],**raw,'evaluated':ev}
    return receipt,after,stock_meta(after,raw,ev),ev_obj


def wire_display(v):
    # Existing display_bits corner normals use tuples internally; JSON wire
    # arrays are canonical lists. No raw witness arithmetic changes.
    return [wire_display(x)for x in v]if type(v)in (list,tuple)else v


def verify_snapshot(result,plan,after,stock,ev):
    m=result.get('mesh');d=m.get('evaluated')if type(m)is dict else None;timeline=result.get('timeline')
    need(result.get('version')=='5.3.1' and result.get('buildHash')==plan['buildHash'] and
         result.get('scene')==plan['scene']and result.get('frame')==plan['frame'] and
         type(timeline)is dict and timeline.get('frame')==plan['frame']and timeline.get('subframe')==plan['subframe']and
         same_wire(result.get('objectSelection'),plan['archivedSelection'])and
         same_wire(result.get('transformPivot'),{'mode':plan['pivot'],'cursorWorld':plan['cursor']['location']})and
         same_wire(result.get('objectAutoSmoothContext'),{'block':None,**after['context']}),'Actual native stock snapshot context mismatch')
    cap=result.get('objectAutoSmoothCapability')
    expected_cap={'block':None,'nativeVersion':plan['nativeVersion'],'buildHash':plan['buildHash'],
                  **{k:plan['stockExpected'][k]for k in ('assetSha256','assetSize','structureSha256','graphSha256')}}
    need(same_wire(cap,expected_cap),'Actual native stock capability drift')
    need(type(m)is dict and m.get('name')==plan['object']and same_wire(m.get('count'),plan['count'])and
         same_wire(m.get('matrix'),plan['transform']['matrix'])and same_wire(m.get('position'),plan['transform']['origin'])and
         same_wire(m.get('sharpEdges'),plan['sharpEdgesBefore'])and m.get('modifiers')==['NODES'] and
         type(m.get('modifierInfo'))is list and len(m['modifierInfo'])==1 and m['modifierInfo'][0].get('name')==leaf.GROUP and m['modifierInfo'][0].get('kind')=='NODES'and
         same_wire(m.get('objectAutoSmoothStock'),stock),'Actual native stock snapshot source/metadata mismatch')
    ready=m.get('objectAutoSmooth')
    need(type(ready)is dict and set(ready)=={'block','canAdd'}and ready['canAdd']is False and type(ready['block'])is str and bool(ready['block']),
         'Stock post-add snapshot falsely actionable')
    em=ev.data
    expected_vertices=[[round(x,7)for x in v.co]for v in em.vertices]
    em.calc_loop_triangles()
    expected_edges=[list(e.vertices)for e in em.edges];expected_faces=[list(p.vertices)for p in em.polygons]
    hidden={k:[x.index for x in seq if x.hide]for k,seq in [('v',em.vertices),('e',em.edges),('f',em.polygons)]}
    expected_tri=[[*list(t.vertices),t.polygon_index]for t in em.loop_triangles]
    normals=[tuple(n.vector)for n in em.corner_normals]
    expected_normals=[[[round(x,7)for x in normals[i]]for i in t.loops]for t in em.loop_triangles]
    need(type(d)is dict and d.get('surfaceSource')=='EVALUATED' and
         d.get('nativeNormalDigest')==stock['evaluated']['cornerNormalsSha256'] and
         same_wire(d.get('sharpEdges'),stock['evaluated']['sharpEdges']) and
         same_wire(d.get('vertices'),expected_vertices)and same_wire(d.get('edges'),expected_edges)and same_wire(d.get('faces'),expected_faces)and
         same_wire(d.get('hidden'),hidden)and same_wire(d.get('tri'),expected_tri)and same_wire(wire_display(d.get('triNormals')),expected_normals)and
         all(same_wire(m.get(k),d.get(k))for k in ('vertices','edges','faces','hidden')),
         'Actual stock evaluated raw/round7 display witness mismatch')
    rows=result.get('objects')
    need(type(rows)is list and len(rows)<=MAX_IDS and all(type(x)is dict and leaf.valid_name(x.get('name'))for x in rows)
         and len({x['name']for x in rows})==len(rows),'Invalid native compact object rows')
    target=[x for x in rows if x['name']==plan['object']]
    need(len(target)==1 and target[0].get('kind')=='MESH'and same_wire(target[0].get('count'),plan['count']),
         'Native compact stock target mismatch')


def commit(bpy,ob,name,data,env,snapshot,*,editable,selectable,limit):
    need(enabled(env),'Stock Auto Smooth draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'}and type(data['expected'])is dict,'Native stock action requires server-owned plan')
    d,_=command(name,data['command'])
    plan,initial,c,w,path=build_plan(bpy,ob,name,d,editable=editable,selectable=selectable,limit=limit)
    need(same_wire(plan,data['expected']),'Stock Auto Smooth native plan expired; no write')
    actual=leaf.apply(bpy,ob,d,editable=editable,selectable=selectable,limit=limit,enabled=True)
    receipt,after,stock,ev=verify_after(bpy,ob,plan,initial,c,w,path,limit)
    for k in ('kind','object','angleDegrees','angleRadians','angleBits','smoothBefore','smoothAfter','faceCount','modifier','ignoreSharpness'):
        need(same_wire(actual[k],receipt[k]),'Native leaf stock action receipt mismatch')
    need(all(same_wire(actual['stock'][k],receipt['stock'][k])for k in actual['stock'])and
         all(same_wire(actual['evaluated'][k],receipt['evaluated'][k])for k in actual['evaluated']),'Native leaf stock/evaluation digest mismatch')
    result=snapshot(name)
    final,final_state,final_stock,final_ev=verify_after(bpy,ob,plan,initial,c,w,path,limit)
    need(same_wire(final,receipt)and same_wire(final_stock,stock)and same_capture(final_state,after),'Native snapshot changed certified stock witness')
    verify_snapshot(result,plan,final_state,final_stock,final_ev)
    result['objectAutoSmooth']=receipt
    return result
