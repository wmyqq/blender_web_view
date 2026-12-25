"""Isolated, unwired native CORE25 leaf; default OFF at callable boundary.

Only the frozen pure tetrahedron/square-pyramid prospective certificate and
actual ordinary identity-root native context are eligible. The sole write is
Blender's stock ORIGIN_CENTER_OF_VOLUME. Caller must own the unsaved native
transaction/rollback, including any actual postflight failure. No HTTP, UI,
public proof authority or shared worker wiring; no generic Volume fallback.
"""
from fractions import Fraction
import origin_to_volume as math_guard

identity=math_guard.identity
base=identity.base
typed=identity.typed
need=base.require
TARGET=math_guard.TARGET
CENTER_SOURCE=math_guard.CENTER_SOURCE
OP='origin_to_volume'


def request(data):
    need(type(data)is dict and set(data)=={'target','object'} and data['target']==TARGET
         and base.valid_name(data['object']),'Invalid Origin to Volume singleton request')
    return data['object']


def bounded_shell(ob):
    # Before materializing a new native target witness, restrict original
    # cardinality; no evaluated/display mesh or client supplied indices.
    m=ob.data;n=len(m.vertices)
    need(n in math_guard.SHAPE_COUNTS,'Only four-vertex tetrahedron or five-vertex square pyramid Volume shells')
    e,f=math_guard.SHAPE_COUNTS[n]
    need(len(m.edges)==e and len(m.polygons)==f and len(m.loops)==3*f,
         'Unsupported original Volume shell cardinality')
    return n,e,f,3*f


def strict_context(context,data_api,data,version):
    name=request(data)
    # Reuse the already actual-native qualified identity/ownership/context
    # checks *only*, not CORE23 arithmetic/apply nor CORE24 Surface operation.
    # The translated internal request never escapes this read-only helper.
    ob,_mode=identity.strict_context(context,data_api,{'target':identity.TARGET,'object':name},version)
    bounded_shell(ob)
    return ob


def topology_from_capture(captured,count):
    raw=captured['full'][0]
    need(type(count)is tuple and len(count)==4 and all(type(x)is int and x>0 for x in count)
         and count[0] in math_guard.SHAPE_COUNTS and count[1:3]==math_guard.SHAPE_COUNTS[count[0]]
         and count[3]==3*count[2],'Invalid native Volume integer shell count')
    need(type(raw['meshes'])is tuple and len(raw['meshes'])==1,'Missing or ambiguous native Volume target mesh witness')
    m,=raw['meshes']
    # Live ID pointer signatures and topology indices are typed, not merely
    # numerically equal: bool/float aliases must never satisfy an integer RNA
    # witness comparison or the inherited target-owner pointer match.
    ptr=lambda x:type(x)is int and x>0
    need(type(m)is tuple and len(m)==9 and base.valid_name(m[0]) and ptr(m[1]),
         'Invalid native Volume target mesh pointer signature')
    rows=captured['meshesExtra']
    need(type(rows)is tuple and all(type(row)is tuple and len(row)==6 and base.valid_name(row[0]) and ptr(row[1])for row in rows),
         'Invalid native Volume mesh loop pointer signature')
    extras=[row for row in rows if identity.raw_equal(row[:2],m[:2])]
    need(len(extras)==1,'Missing or ambiguous native Volume target loop witness')
    extra,=extras
    owners=raw['owners']
    need(type(owners)is tuple and all(type(row)is tuple and len(row)==12 and ptr(row[1])
         and (row[2]is None or ptr(row[2]))for row in owners),
         'Invalid native Volume object/data owner pointer signature')
    need(sum(identity.raw_equal(row[2],m[1])for row in owners)==1,
         'Missing or ambiguous native Volume actual owner pointer')
    positions=base.position_schema(m)
    edges=tuple(row[0]for row in m[3]);faces=tuple(row[0]for row in m[4])
    n,ne,nf,nl=count
    need((len(positions),len(edges),len(faces),len(extra[3]))==count
         and identity.raw_equal(positions,captured['positions']) and len(m[2])==n
         and len(extra[2])==nf and identity.raw_equal(faces,tuple(row[0]for row in extra[2])),
         'Native Volume target position or ordered face witness mismatch')
    # Both independent native polygon and loop arrays must prove each exact
    # triangle's contiguous three corners and the original edge incidence.
    # No reliance on Three.js triangles/evaluated tessellation or array counts.
    need(all(len(e)==2 and all(type(i)is int and 0<=i<n for i in e) and e[0]!=e[1]for e in edges),
         'Invalid native Volume edge endpoint')
    need(all(len(f)==3 and all(type(i)is int and 0<=i<n for i in f) and len(set(f))==3 for f in faces),
         'Invalid native Volume triangle index')
    for index,(f,start,size) in enumerate(extra[2]):
        need(type(start)is int and type(size)is int and 0<=start<nl
             and start==3*index and size==3 and start+size<=nl,
             'Native Volume ordered triangle loop range mismatch')
        loops=extra[3][start:start+size]
        want=tuple(f)
        need(len(loops)==3 and all(type(row)is tuple and len(row)==2 for row in loops)
             and all(type(row[0])is int and 0<=row[0]<n for row in loops)
             and identity.raw_equal(tuple(row[0]for row in loops),want),
             'Native Volume ordered corner vertex mismatch')
        for j,(vertex,edge_index) in enumerate(loops):
            need(type(edge_index)is int and 0<=edge_index<ne
                 and math_guard.undirected(vertex,want[(j+1)%3])==math_guard.undirected(*edges[edge_index]),
                 'Native Volume loop edge endpoint incidence mismatch')
    return positions,edges,faces


def capture(context,data_api,ob,version):
    count=bounded_shell(ob)
    captured=identity.capture(context,data_api,ob,version)
    topology_from_capture(captured,count)
    return captured


def plan(context,data_api,data,version):
    ob=strict_context(context,data_api,data,version)
    count=bounded_shell(ob)
    before=capture(context,data_api,ob,version)
    positions,edges,faces=topology_from_capture(before,count)
    origin=identity.identity_transform(before['transform'])
    plan=math_guard.volume_plan(positions,edges,faces,origin,version)
    world=plan.world_before_and_after
    need(identity.raw_equal(before['world'],world),'Actual native preflight world bits differ from exact Volume prediction')
    expected=identity.expected_after(before,plan.positions_after,plan.origin_after,world)
    # Raw owner/native ID pointers, original target/poly/loop/selection,
    # UV/material/typed fields, scene/pivot/cursor and all peers remain exact.
    need(identity.raw_equal(before,capture(context,data_api,ob,version)),
         'Read-only Origin to Volume preflight changed native witness')
    return ob,before,expected,CENTER_SOURCE,plan.certificate.center


def verify_after(expected,actual):
    need(identity.raw_equal(expected,actual),
         'Native Origin to Volume compensation or protected raw witness mismatch; rollback required')


def actual_center(before,actual,prospective):
    # Independent raw-actual displacement after successful operator. Do not
    # echo only the predicted center or claim a separately returned Blender
    # centroid/volume field. Exact prospective compensation already proved
    # the native origin delta representable. Compare actual vertex delta too.
    b=identity.identity_transform(before['transform']);a=identity.identity_transform(actual['transform'])
    delta=tuple(Fraction(x)-Fraction(y)for x,y in zip(a,b))
    need(delta==tuple(Fraction(x)for x in prospective),'Actual native Volume origin displacement differs; rollback required')
    old=before['positions'];new=actual['positions']
    need(len(old)==len(new)>0 and all(len(p)==len(q)==3 and tuple(Fraction(x)-Fraction(y)for x,y in zip(p,q))==delta for p,q in zip(old,new))
         and identity.raw_equal(before['world'],actual['world']),
         'Actual native Volume local/world displacement differs; rollback required')
    center=identity.coordinates(tuple(float(x)for x in delta))
    need(typed.f32_hex(center)==typed.f32_hex(prospective),'Actual native Volume displacement bit mismatch; rollback required')
    return center


def apply(context,data_api,data,*,enabled=False):
    need(enabled is True,'Origin to Volume draft disabled')
    import bpy
    version=bpy.app.version
    identity.runtime(context,data_api,version)
    ob,before,expected,source,center=plan(context,data_api,data,version)
    need(source==CENTER_SOURCE,'Unknown Volume center source')
    layer=context.view_layer
    saved=tuple((o,o.select_get(view_layer=layer))for o in layer.objects)
    active=layer.objects.active
    try:
        for o,was in saved:
            if was!=(o==ob):o.select_set(o==ob,view_layer=layer)
        layer.objects.active=ob
        need(tuple(bpy.context.selected_editable_objects)==(ob,) and layer.objects.active==ob,
             'Native editable Volume singleton staging failed')
        op=bpy.ops.object.origin_set
        need(op.poll(),'Native Origin to Volume poll failed')
        # Authoritative stock enum, not Surface, median geometry, evaluated
        # centroid, direct mesh writes or a generic numerical fallback.
        need(op(type='ORIGIN_CENTER_OF_VOLUME',center='MEDIAN')=={'FINISHED'},
             'Native Origin to Volume failed')
    finally:
        for o,was in saved:
            if o.select_get(view_layer=layer)!=was:o.select_set(was,view_layer=layer)
        layer.objects.active=active
        layer.update()
    actual=capture(context,data_api,ob,version)
    verify_after(expected,actual)
    measured=actual_center(before,actual,center)
    return {'target':TARGET,'object':ob.name,'centerSource':CENTER_SOURCE,'center':list(measured),
            'originBeforeBits':before['transform']['originBits'],'originAfterBits':actual['transform']['originBits'],
            'positionsBeforeBits':[typed.f32_hex(p)for p in before['positions']],
            'positionsAfterBits':[typed.f32_hex(p)for p in actual['positions']],
            'worldBits':[typed.f32_hex(p)for p in actual['world']]}
