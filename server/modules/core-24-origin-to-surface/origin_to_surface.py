"""CORE24 unwired, default-off, native surface-center origin guard.

Identity roots and bounded, nondegenerate axis-aligned original triangle
faces only. Arithmetic predicts a strict witness; never writes geometry.
Only Blender's genuine ORIGIN_CENTER_OF_MASS operator mutates scene data.
Caller owns the unsaved transaction/rollback, including postflight errors.
"""
import struct
from fractions import Fraction
import origin_to_geometry as identity

base=identity.base
typed=identity.typed
need=base.require
TARGET='ORIGIN_CENTER_OF_MASS'
OP='origin_to_surface'
CENTER_SOURCE='SURFACE_AREA'
MAX_FACES=4096
MAX_INTERMEDIATE=2**50
MIN_NORMAL=Fraction(1,2**126)
NORMAL_THRESHOLD=Fraction(struct.unpack('<f',struct.pack('<f',1.e-35))[0])


def request(data):
    need(type(data)is dict and set(data)=={'target','object'} and data['target']==TARGET
         and base.valid_name(data['object']),'Invalid Origin to Surface singleton request')
    return data['object']


def round_fraction32(q):
    """Normal finite IEEE binary32 or zero; exact rational nearest/even.
    Never pass an arbitrary rational through binary64 to round a second time.
    Deliberate bounded arithmetic: refuse under/overflow even if it could round
    to the edge of the permitted normal range. Arithmetic zeros canonicalized;
    the separately captured native spatial raw bits are not.
    """
    q=Fraction(q)
    if not q:
        return Fraction(0)
    sign=-1 if q<0 else 1
    q=abs(q)
    need(MIN_NORMAL<=q<=MAX_INTERMEDIATE,'Surface intermediate outside normal binary32 bounds')
    n,d=q.numerator,q.denominator
    e=n.bit_length()-d.bit_length()
    if (n<d<<e if e>=0 else n<<(-e)<d):
        e-=1
    shift=23-e
    if shift>=0:
        n<<=shift
    else:
        d<<=-shift
    k,r=divmod(n,d)
    if 2*r>d or (2*r==d and k&1):
        k+=1
    need(2**23<=k<=2**24,'Surface rounding significand out of range')
    unit=Fraction(1,2**shift) if shift>=0 else Fraction(2**(-shift))
    result=sign*k*unit
    need(MIN_NORMAL<=abs(result)<=MAX_INTERMEDIATE,'Surface rounded intermediate out of bounds')
    return result


def exact_fraction32(q,message):
    q=Fraction(q)
    need(round_fraction32(q)==q,message)
    return q


def madd32(previous,x,y):
    # Compare both source expression evaluations. Do not assume an actual
    # platform's compiler either contracts or does not contract multiply-add.
    staged=round_fraction32(previous+round_fraction32(x*y))
    fused=round_fraction32(previous+x*y)
    need(staged==fused,'Surface source multiply-add rounding disagreement')
    return staged


def triangle_area(a,b,c,version):
    # Both pinned native math_geom implementations cross(a-b,b-c).
    # Exact differences, products, squares and cross subtraction eliminate
    # contraction ambiguity for this restricted axis-aligned normal.
    u=tuple(exact_fraction32(x-y,'Surface edge subtraction is not exact')for x,y in zip(a,b))
    v=tuple(exact_fraction32(x-y,'Surface edge subtraction is not exact')for x,y in zip(b,c))
    cross=[]
    for i,j in ((1,2),(2,0),(0,1)):
        p=exact_fraction32(u[i]*v[j],'Surface cross product is not exact')
        q=exact_fraction32(u[j]*v[i],'Surface cross product is not exact')
        cross.append(exact_fraction32(p-q,'Surface cross product subtraction is not exact'))
    axes=[i for i,x in enumerate(cross)if x]
    need(bool(axes),'Degenerate Surface triangle unsupported')
    need(len(axes)==1 and a[axes[0]]==b[axes[0]]==c[axes[0]],
         'Only axis-aligned original Surface triangles supported')
    k=cross[axes[0]]
    sq=exact_fraction32(k*k,'Surface normal squared length is not exact')
    need(sq>NORMAL_THRESHOLD,'Surface triangle normal would use native fallback')
    magnitude=abs(k) # sqrt(exact square), exact normal-f32 on this axis.
    # Both pinned Mesh triangle-normal paths use C++ math::normal_tri,
    # normalize_and_get_length and vector scalar division, not the legacy
    # C normalize_v3 reciprocal/multiply helper. Own normal sign, not a
    # global winding convention. The later 1/area bound is stricter than
    # the inverse-magnitude bound; this correction cannot widen plan scope.
    normal=round_fraction32(k/magnitude)
    need(round_fraction32(k*normal)>0,'Surface signed area is not strictly positive')
    area=exact_fraction32(magnitude/2,'Surface area is not exact binary32')
    need(area>0,'Surface area is not strictly positive')
    return area


def surface_center(positions,faces,version):
    """Independent exact rational and bounded native-source order agreement.

    Per-face centroid and reciprocal need not be dyadic. The final independent
    mathematical area-weighted center MUST be exact binary32 and exactly equal
    to the native source-order prediction. Loose vertices never enter areas.
    """
    need(tuple(version) in base.VERSIONS,'Unsupported Blender runtime')
    need(type(positions)in (tuple,list) and 1<=len(positions)<=base.MAX_VERTICES,
         'Surface original vertex count unsupported')
    need(type(faces)in (tuple,list) and 1<=len(faces)<=MAX_FACES,
         'Surface requires 1–4096 original triangular faces')
    rows=tuple(tuple(Fraction(x)for x in identity.coordinates(p))for p in positions)
    total=Fraction(0);true=[Fraction(0)]*3;native=[Fraction(0)]*3
    # Native mid_v3_v3v3v3 divides by 3.0f. Additionally require the rounded
    # reciprocal multiplication to agree (conservative constant-opt boundary).
    third=round_fraction32(Fraction(1,3))
    for face in faces:
        need(type(face)in (tuple,list) and len(face)==3
             and all(type(i)is int and 0<=i<len(rows)for i in face) and len(set(face))==3,
             'Invalid original Surface triangular face indices')
        a,b,c=(rows[i]for i in face)
        area=triangle_area(a,b,c,version)
        total=exact_fraction32(total+area,'Surface total area accumulation is not exact')
        inv=round_fraction32(1/area)
        for i,(x,y,z)in enumerate(zip(a,b,c)):
            true[i]+=area*(x+y+z)/3
            sum1=exact_fraction32(x+y,'Surface midpoint accumulation is not exact')
            sum2=exact_fraction32(sum1+z,'Surface midpoint accumulation is not exact')
            centroid=round_fraction32(sum2/3)
            need(centroid==round_fraction32(sum2*third),
                 'Surface midpoint constant-division rounding disagreement')
            face_centroid=round_fraction32(madd32(Fraction(0),centroid,area)*inv)
            native[i]=madd32(native[i],face_centroid,area)
    need(total>0,'No strictly positive Surface area')
    inv=round_fraction32(1/total)
    rational=tuple(exact_fraction32(x/total,'Surface mathematical center is not exact binary32')for x in true)
    simulated=tuple(round_fraction32(x*inv)for x in native)
    need(rational==simulated,'Surface source-order center differs from mathematical center')
    return identity.coordinates(tuple(float(x)for x in rational))


def bounded_faces(ob):
    # Before any original face iteration/materialization by shared capture.
    count=len(ob.data.polygons)
    need(1<=count<=MAX_FACES,'Surface requires 1–4096 original triangular faces')
    return count


def faces_from_capture(before,count):
    raw=before['full'][0]
    m,=raw['meshes']
    rows=[r for r in before['meshesExtra']if r[:2]==m[:2]]
    need(len(rows)==1,'Missing or ambiguous native target loop witness')
    faces=tuple(row[0]for row in m[4])
    extra,=rows
    need(len(faces)==len(extra[2])==count and 1<=count<=MAX_FACES and
         identity.raw_equal(faces,tuple(r[0]for r in extra[2])),
         'Native target ordered face/loop witness mismatch')
    # Shared capture validates contiguous loop ranges/edge indices; independently
    # require exact target face order again rather than trusting public triangles.
    return faces


def strict_context(context,data_api,data,version):
    name=request(data)
    ob,_=identity.strict_context(context,data_api,{'target':identity.TARGET,'object':name},version)
    bounded_faces(ob)
    return ob


def plan(context,data_api,data,version):
    ob=strict_context(context,data_api,data,version)
    count=bounded_faces(ob)
    before=identity.capture(context,data_api,ob,version)
    p=before['positions'];faces=faces_from_capture(before,count)
    centre=surface_center(p,faces,version)
    targets=base.targets_of(p,centre)
    loc,world=identity.exact_world_plan(p,identity.identity_transform(before['transform']),centre,targets)
    need(identity.raw_equal(before['world'],world),'Actual native preflight world bits differ from exact Surface prediction')
    expected=identity.expected_after(before,targets,loc,world)
    need(identity.raw_equal(before,identity.capture(context,data_api,ob,version)),
         'Read-only Origin to Surface preflight changed native witness')
    return ob,before,expected,CENTER_SOURCE,centre


def verify_after(expected,actual):
    need(identity.raw_equal(expected,actual),
         'Native Origin to Surface compensation or protected raw witness mismatch; rollback required')


def apply(context,data_api,data,*,enabled=False):
    need(enabled is True,'Origin to Surface draft disabled')
    import bpy
    identity.runtime(context,data_api,bpy.app.version)
    ob,before,expected,source,centre=plan(context,data_api,data,bpy.app.version)
    need(source==CENTER_SOURCE,'Unknown Surface center source')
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
        need(op.poll(),'Native Origin to Surface poll failed')
        # Fixed native Surface enum, not median-geometry or volume. On Mesh
        # surface branch precedes center-mode logic; no pivot setting write.
        need(op(type='ORIGIN_CENTER_OF_MASS',center='MEDIAN')=={'FINISHED'},
             'Native Origin to Surface failed')
    finally:
        for o,was in saved:
            if o.select_get(view_layer=layer)!=was:o.select_set(was,view_layer=layer)
        layer.objects.active=active
        layer.update()
    actual=identity.capture(context,data_api,ob,bpy.app.version)
    verify_after(expected,actual)
    return {'target':TARGET,'object':ob.name,'centerSource':source,'center':list(centre),
            'originBeforeBits':before['transform']['originBits'],'originAfterBits':actual['transform']['originBits'],
            'positionsBeforeBits':[typed.f32_hex(p)for p in before['positions']],
            'positionsAfterBits':[typed.f32_hex(p)for p in actual['positions']],
            'worldBits':[typed.f32_hex(p)for p in actual['world']]}
