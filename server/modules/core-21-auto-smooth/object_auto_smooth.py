"""CORE21 gated, unwired stock-only 5.3 Shade Auto Smooth add.

Actual native operator, no recreated node graph, arbitrary asset, JS smoothing
or generic Nodes support. Native leaf and packed portability oracle pending.
Caller owns rollback for ANY exception after mutation. No production route.
"""
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import struct

VERSION=(5,3,1)
BUILD_HASH=b'6dba84d904e6'
ASSET_REL=Path('assets/nodes/geometry_nodes_essentials.blend')
ASSET_SHA='4271f315f5703d26ab412888a4212303ce3fb667b87c48538c1c0960e391611c'
ASSET_SIZE=705336
GROUP='Smooth by Angle'
STOCK_STRUCTURE_SHA='3bf6edb6a9b3acddac9f5c1e8fb97bfcf1c7624bc0ab336c069a862ad3284497'
STOCK_GRAPH_SHA='2fccdeb8e6103213253638e334250a5887274c808f47d4f89ff934954e911916'
MAX_PACK=16*1024*1024
MAX_OTHER_CELLS=120000
MAX_IDS=4096
NODE_TYPES=frozenset(('NodeGroupInput','NodeGroupOutput','NodeFrame','NodeReroute',
                     'GeometryNodeSetShadeSmooth','GeometryNodeInputMeshEdgeAngle',
                     'GeometryNodeInputEdgeSmooth','GeometryNodeInputShadeSmooth',
                     'FunctionNodeCompare','FunctionNodeBooleanMath'))


def need(ok,reason):
    if not ok:raise ValueError(reason)


def valid_name(n):
    return type(n)is str and bool(n) and not any(
        ord(x)<32 or 127<=ord(x)<=159 or 0xd800<=ord(x)<=0xdfff for x in n
    ) and len(n.encode('utf-16-le'))//2<=256


def request(name,data):
    need(valid_name(name) and type(data)is dict and set(data)=={'mode','selected','angleDegrees'}
         and data['mode']=='OBJECT' and type(data['selected'])is list
         and data['selected']==[name],
         'Auto Smooth add needs explicit single selected active OBJECT mesh')
    deg=data['angleDegrees']
    need(type(deg)in (float,int) and 0<=deg<=180 and math.isfinite(deg),
         'Auto Smooth Angle must be finite 0–180 degrees')
    # Reject negative zero wire ambiguity; 0 native float is +0.
    need(deg!=0 or math.copysign(1.,deg)==1.,'Auto Smooth negative-zero Angle unsupported')
    angle=struct.unpack('<f',struct.pack('<f',math.radians(deg)))[0]
    return deg,angle


def angle_bits(angle):
    return struct.pack('<f',angle).hex()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stock_asset(bpy):
    need(tuple(bpy.app.version)==VERSION and bpy.app.build_hash==BUILD_HASH,
         'Stock Auto Smooth requires exact official Blender 5.3.1; 4.3 unsupported')
    # Bind to installed runtime sibling, not arbitrary caller, preferences or
    # path-suffix lookalike. Native system datafiles lookup must agree.
    expected=(Path(bpy.app.binary_path).resolve().parent/'5.3'/'datafiles'/ASSET_REL).resolve()
    actual_root=bpy.utils.system_resource('DATAFILES')
    need(type(actual_root)is str and bool(actual_root)
         and (Path(actual_root)/ASSET_REL).resolve()==expected,
         'Stock Essentials system datafiles path mismatch')
    need(expected.is_file() and expected.stat().st_size==ASSET_SIZE
         and sha(expected.read_bytes())==ASSET_SHA,'Exact stock Essentials asset missing or hash mismatch')
    return expected


def load_helper(name,path):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).resolve().parents[1]/path)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m


def helpers():
    return (load_helper('core21_core16_shading','core-16/object_shading.py'),
            load_helper('core21_core17_witness','snap-keep-offset/object_keep_offset.py'))


def packed_witness(lib):
    p=lib.packed_file
    need(p is not None and type(p.size)is int and 0<p.size<=MAX_PACK,
         'Stock library is not bounded self-contained packed data')
    data=p.data
    need(type(data)is bytes and len(data)==p.size,'Native packed library bytes unavailable')
    return {'size':len(data),'sha256':sha(data)}


def stock_library(bpy,group,path):
    # Actual 5.3.1 archive-linked-ID encoding: linked group itself belongs
    # to an archive child; parent/child PackedFile are both absent because
    # writefile.cc:1479–1497 writes the real packed ID, not a placeholder.
    # Never accept a regular linked group, local weakref, unknown archive
    # structure, or arbitrary PackedFile merely because bytes exist.
    need(group.library is not None and group.library_weak_reference is None
         and group.is_linked_packed is True and group.is_missing is False
         and group.override_library is None and group.is_editable is False
         and group.is_runtime_data is False and group.is_evaluated is False
         and group.is_embedded_data is False and group.users==1,
         'Expected exact native archive-linked packed stock group identity')
    child=group.library
    need(child.is_archive is True,'Stock node group is not linked to native archive child')
    parent=child.archive_parent_library
    need(parent is not None and parent!=child and parent.is_archive is False
         and parent.archive_parent_library is None
         and parent.parent is None and child.parent is None
         and parent.is_missing is False and child.is_missing is False
         and parent.override_library is None and child.override_library is None
         and parent.users==1 and child.users==1,
         'Unsupported native stock archive parent identity')
    need(tuple(parent.archive_libraries)==(child,) and not tuple(child.archive_libraries)
         and len(bpy.data.libraries)==2 and set(bpy.data.libraries)=={parent,child},
         'Native stock archive parent-child bijection or extra libraries mismatch')
    # Both native library IDs are exact stock source path aliases; their
    # process-local pointers and generated archive namespace names are not
    # cross-process identity. Real group flag+archive relation is mandatory.
    need(Path(bpy.path.abspath(parent.filepath)).resolve()==path
         and Path(bpy.path.abspath(child.filepath)).resolve()==path,
         'Stock library source paths are not exact verified Essentials asset')
    need(parent.packed_file is None and child.packed_file is None,
         'Unexpected PackedFile encoding for certified native archive-linked ID')
    return {'assetSha256':ASSET_SHA,'kind':'NATIVE_ARCHIVE_LINKED_ID','linkedPacked':True}


def raw_value(v):
    if v is None or type(v)in (bool,int,str):return v
    if type(v)is float:
        need(math.isfinite(v),'Nonfinite stock socket value')
        return v
    # Geometry sockets have no value. Any pointer/resource/nested tree fails.
    need(type(v).__name__ in ('Vector','Color','Euler','Quaternion','bpy_prop_array'),
         'Unknown stock socket value or resource dependency')
    vals=tuple(v)
    need(len(vals)<=16 and all(type(x)in (float,int,bool) and math.isfinite(x)for x in vals),
         'Invalid stock socket vector')
    return list(vals)


def graph_structure(group):
    # Independently observed genuine native stock asset graph from the
    # isolated portable oracle, exact order and identities (14 nodes/13
    # links/4 typed sockets). No arbitrary GN admitted by class allowlist.
    payload={'name':group.name,'type':group.bl_idname,
             'sockets':[[x.in_out,x.identifier,x.socket_type,x.name]
                        for x in group.interface.items_tree if x.item_type=='SOCKET'],
             'nodes':[[n.name,n.bl_idname]for n in group.nodes],
             'links':[[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]
                      for l in group.links]}
    digest=sha(json.dumps(payload,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode())
    need(digest==STOCK_STRUCTURE_SHA,'Stock graph structural identity differs from observed native asset')
    return digest


def graph_witness(group):
    need(group.name==GROUP and group.bl_idname=='GeometryNodeTree'
         and not group.is_missing and group.animation_data is None,
         'Wrong stock native group identity')
    structure_sha=graph_structure(group)
    items=tuple(group.interface.items_tree)
    sockets=[x for x in items if x.item_type=='SOCKET']
    expected=[('INPUT','Input_0','NodeSocketGeometry'),
              ('INPUT','Input_1','NodeSocketFloat'),
              ('INPUT','Socket_1','NodeSocketBool'),
              ('OUTPUT','Output_2','NodeSocketGeometry')]
    actual=[(x.in_out,x.identifier,x.socket_type)for x in sockets]
    # RNA interface may report subtype-specific float socket. Both are exact
    # known native declarations, further type/value checks below.
    canonical=[(d,i,'NodeSocketFloat' if i=='Input_1' and t=='NodeSocketFloatAngle' else t)for d,i,t in actual]
    # Native interface global ordering can output first; preserve actual order
    # in graph digest, require exact input and output ordering independently.
    need(len(sockets)==4 and not any(x.item_type!='SOCKET' for x in items)
         and [x for x in canonical if x[0]=='INPUT']==expected[:3]
         and [x for x in canonical if x[0]=='OUTPUT']==expected[3:],
         'Native stock socket schema/order mismatch')
    nodes=tuple(group.nodes)
    need(1<=len(nodes)<=32 and len(group.links)<=96
         and all(n.bl_idname in NODE_TYPES for n in nodes),'Unsupported stock graph nodes')
    need(sum(n.bl_idname=='GeometryNodeSetShadeSmooth' for n in nodes)==2
         and sum(n.bl_idname=='GeometryNodeInputMeshEdgeAngle' for n in nodes)==1,
         'Stock smooth-by-angle native graph shape mismatch')
    def sock(s):
        return [s.identifier,s.bl_idname,raw_value(getattr(s,'default_value',None))]
    rows=[]
    for n in nodes:
        need(getattr(n,'node_tree',None)is None,'Nested stock graph dependency unsupported')
        fields={k:raw_value(getattr(n,k)) for k in ('domain','operation','data_type','mode','input_type') if hasattr(n,k)}
        rows.append([n.name,n.bl_idname,fields,[sock(s) for s in n.inputs],[sock(s) for s in n.outputs]])
    links=[[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in group.links]
    payload={'interface':actual,'nodes':rows,'links':links}
    graph_sha=sha(json.dumps(payload,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode())
    # Actual direct native archive and independent fixture agreed on this
    # canonical socket default / node operation / domain / typed interface and
    # link payload. No generated library name/path/pointer in digest.
    need(graph_sha==STOCK_GRAPH_SHA,'Stock native graph property/default identity differs from official observed asset')
    return {'structureSha256':structure_sha,'graphSha256':graph_sha}


def modifier_witness(bpy,ob,path,angle):
    need(len(ob.modifiers)==1,'Auto Smooth did not create exactly one modifier')
    mod=ob.modifiers[0];group=mod.node_group if mod.type=='NODES' else None
    need(group is not None and len(bpy.data.node_groups)==1 and bpy.data.node_groups[0]==group
         and mod.use_pin_to_last is True and mod.show_viewport is True and mod.show_render is True,
         'Native stock modifier identity, pin, visibility or new node group mismatch')
    need(not mod.node_warnings,'Stock modifier evaluation reported native warnings')
    need(set(bpy.data.user_map(subset={group}).get(group,set()))=={ob},
         'Stock node group has unexpected native ID users')
    inputs=mod.properties.inputs
    ap=getattr(inputs,'Input_1');ip=getattr(inputs,'Socket_1')
    a=ap.value;i=ip.value
    need(type(a)is float and angle_bits(a)==angle_bits(angle)
         and type(i)is bool and i is False,
         'Native stock Angle or default Ignore Sharpness mismatch')
    need(not hasattr(ap,'use_attribute') and not hasattr(ip,'use_attribute'),
         'Unexpected stock modifier attribute input schema')
    return {'modifier':{'name':mod.name,'kind':mod.type,'nodeGroup':group.name,
                        'pinLast':mod.use_pin_to_last,'showViewport':mod.show_viewport,'showRender':mod.show_render},
            'angleRadians':a,'angleBits':angle_bits(a),'ignoreSharpness':i,
            'stock':{**stock_library(bpy,group,path),**graph_witness(group)}}


def typed_value(value):
    # Native RNA scalar floats become exact Python values; compare all covered
    # scalar bit patterns in IEEE binary64 (therefore preserving signed zero
    # for the represented native float32/64 values) rather than numeric ==.
    # Existing pointer witnesses remain strictly in-process native identity.
    t=type(value)
    if t is float:
        need(math.isfinite(value),'Unsupported nonfinite native witness float')
        return ('float-bits',struct.pack('<d',value))
    if value is None:return ('none',)
    if t in (bool,int,str,bytes):return (t.__name__,value)
    if t in (tuple,list):
        return (t.__name__,tuple(typed_value(x)for x in value))
    if t is dict:
        need(all(type(k)is str for k in value),'Unsupported typed witness key')
        return ('dict',{k:typed_value(v)for k,v in value.items()})
    # CORE16 capture includes exact native mesh/material/collection objects.
    # No equality by display name or generic user-defined repr.
    if hasattr(value,'as_pointer') and hasattr(value,'bl_rna'):
        ptr=value.as_pointer()
        need(type(ptr)is int and ptr>0,'Invalid native witness identity')
        return ('rna-id',value.bl_rna.identifier,ptr)
    raise ValueError('Unsupported native typed witness value: '+t.__name__)


def exact_typed(a,b):
    return typed_value(a)==typed_value(b)


def exact_source_after(c,ob,before):
    expected=(*before[:-1],{k:v for k,v in before[-1].items()if k!='sharp_face'})
    need(exact_typed(c.capture(ob),expected),'Protected original mesh scalar bits/identity differ; rollback required')


def exact_id(a,b):
    return (a is not None and b is not None and
            type(a.as_pointer())is int and a.as_pointer()>0 and a.as_pointer()==b.as_pointer())


def material_slot_identity(original,evaluated):
    # Actual native 5.3 depsgraph produces separate evaluated Material IDs;
    # each evaluated .original is exactly the original slot's native ID.
    # No matching by name, evaluated display string or ordinary link fallback.
    if original is None or evaluated is None:
        need(original is None and evaluated is None,'Native evaluated material slot null mismatch')
        return None
    need(original.bl_rna.identifier=='Material' and evaluated.bl_rna.identifier=='Material'
         and original.is_evaluated is False and original.is_runtime_data is False
         and original.is_missing is False and original.is_editable is True
         and original.library is None and original.override_library is None
         and exact_id(original,original.original),
         'Source material is not exact ordinary original local ID')
    need(evaluated.is_evaluated is True and evaluated.is_missing is False
         and evaluated.library is None and evaluated.override_library is None
         and not exact_id(original,evaluated) and exact_id(original,evaluated.original),
         'Evaluated material slot does not point to exact source original ID')
    return original.as_pointer()


def mesh_geometry(m):
    # Compare geometry and all slot-index/material assignment and UV corners
    # exactly; material objects separate, checked via actual evaluated->original.
    return (tuple(tuple(v.co) for v in m.vertices),tuple(tuple(e.vertices)for e in m.edges),
            tuple(tuple(p.vertices)for p in m.polygons),tuple((l.vertex_index,l.edge_index)for l in m.loops),
            tuple(p.material_index for p in m.polygons),
            tuple((u.name,tuple(tuple(x.vector)for x in u.uv))for u in m.uv_layers))


def exact_evaluated_geometry(source,evaluated):
    need(exact_typed(mesh_geometry(evaluated),mesh_geometry(source)),
         'Stock evaluated geometry/topology/material indices/UV raw values differ')
    need(len(source.materials)==len(evaluated.materials),'Stock evaluated material slot count differs')
    # zip only after exact count equality; each same-position slot has exact
    # native source identity. Does not infer from names, repeat or order-free.
    return tuple(material_slot_identity(a,b)for a,b in zip(source.materials,evaluated.materials))


def evaluated_witness(bpy,ob):
    m=ob.data
    evaluated_object=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    need(evaluated_object.type=='MESH' and evaluated_object.is_evaluated is True
         and exact_id(ob,evaluated_object.original),'Stock evaluated object identity mismatch')
    e=evaluated_object.data
    exact_evaluated_geometry(m,e)
    need(all(p.use_smooth for p in e.polygons),'Stock evaluated faces are not smooth')
    need(all(not a.use_edge_sharp or b.use_edge_sharp for a,b in zip(m.edges,e.edges)),
         'Stock default ignored authored sharp edges')
    attr=e.attributes.get('sharp_edge')
    need((attr is None and not any(x.use_edge_sharp for x in e.edges)) or
         (attr is not None and (attr.domain,attr.data_type)==('EDGE','BOOLEAN')
          and tuple(x.value for x in attr.data)==tuple(x.use_edge_sharp for x in e.edges)),
         'Stock evaluated sharp-edge attribute mismatch')
    e.calc_loop_triangles()
    normals=[tuple(n.vector)for n in e.corner_normals]
    need(len(normals)==len(e.loops) and all(all(math.isfinite(x)for x in n)
         and abs(sum(x*x for x in n)-1.)<=2e-5 for n in normals),
         'Stock evaluated corner normal witness invalid')
    return {'count':[len(e.vertices),len(e.edges),len(e.polygons)],
            'sharpEdgeCount':sum(x.use_edge_sharp for x in e.edges),
            'cornerNormalsSha256':sha(b''.join(struct.pack('<3f',*n)for n in normals))}


def protected(bpy,ob,w):
    # Complete original identities, excluding only expected new stock groups
    # and libraries. Explicitly bound all other original mesh witnesses.
    ids=bpy.data.user_map()
    need(len(ids)<=MAX_IDS,'Auto Smooth scene ID witness over budget')
    # Exclude the exact new group/library ID identities, not types or names.
    excluded={i.as_pointer()for i in bpy.data.node_groups}|{i.as_pointer()for i in bpy.data.libraries}
    owners=tuple(sorted((i.bl_rna.identifier,i.name_full,i.as_pointer(),i.users)
                         for i in ids if i.as_pointer()not in excluded))
    meshes=[m for m in bpy.data.meshes if m!=ob.data]
    total=sum(max(sum(len(a.data)for a in m.attributes),sum(len(x)for x in (m.vertices,m.edges,m.polygons,m.loops)))for m in meshes)
    need(total<=MAX_OTHER_CELLS,'Unrelated mesh witness over budget')
    return (owners,w.context_witness(bpy.context,bpy.data,[]),
            tuple(w.mesh_witness(m)for m in meshes),
            tuple(sorted((o.name_full,tuple((m.name,m.type,m.show_viewport,m.show_render)for m in o.modifiers))
                         for o in bpy.data.objects if o!=ob)))


def preflight(bpy,ob,data,*,editable,selectable,limit,preview=False):
    deg,angle=request(ob.name,data);path=stock_asset(bpy)
    need(not bpy.data.node_groups and not bpy.data.libraries,
         'Existing node groups or library dependencies unsupported in stock add-only scope')
    c,w=helpers()
    before=c.preflight(ob,editable=editable,selectable=selectable,limit=limit,preview=preview)
    other=protected(bpy,ob,w)
    return deg,angle,path,before,other,c,w


def apply(bpy,ob,data,*,editable,selectable,limit,preview=False,enabled=False):
    need(enabled is True,'Stock Auto Smooth draft disabled pending native proof')
    deg,angle,path,before,other,c,w=preflight(bpy,ob,data,editable=editable,selectable=selectable,limit=limit,preview=preview)
    count=len(ob.data.polygons);smooth_before=sum(p.use_smooth for p in ob.data.polygons)
    layer=bpy.context.view_layer;saved=c.selection(layer)
    try:
        for o,selected in saved[1]:
            if selected!=(o==ob):o.select_set(o==ob,view_layer=layer)
        layer.objects.active=ob
        need(layer.objects.active==ob and [o for o in layer.objects if o.select_get(view_layer=layer)]==[ob],
             'Cannot isolate native active selection')
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
            op=bpy.ops.object.shade_auto_smooth
            need(op.poll() and op('EXEC_DEFAULT',use_auto_smooth=True,angle=angle)=={'FINISHED'},
                 'Native stock Shade Auto Smooth cancelled or unavailable')
    finally:
        for o,selected in saved[1]:
            if bool(o.select_get(view_layer=layer))!=selected:o.select_set(selected,view_layer=layer)
        layer.objects.active=saved[0]
    layer.update()
    need(c.selection(layer)==saved,'Native archived selection changed; rollback required')
    c.verify(ob,before,True)
    exact_source_after(c,ob,before)
    need(exact_typed(protected(bpy,ob,w),other),'Unrelated covered native IDs/context/mesh scalar bits changed; rollback required')
    need(stock_asset(bpy)==path,'Stock source identity changed during operator; rollback required')
    meta=modifier_witness(bpy,ob,path,angle)
    evaluated=evaluated_witness(bpy,ob)
    # Evaluation itself must not mutate protected original source.
    c.verify(ob,before,True)
    exact_source_after(c,ob,before)
    need(exact_typed(protected(bpy,ob,w),other),'Post-eval covered native state scalar bits changed; rollback required')
    return {'kind':'OBJECT_AUTO_SMOOTH','object':ob.name,'angleDegrees':deg,
            'faceCount':count,'smoothBefore':smooth_before,'smoothAfter':count,
            **meta,'evaluated':evaluated}
