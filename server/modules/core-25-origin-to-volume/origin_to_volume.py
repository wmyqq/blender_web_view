"""Pure prospective CORE25 Volume eligibility. No bpy/write/worker/UI/receipt.

Only one simple convex tetrahedron or five-vertex square pyramid, base split
by a single diagonal. Exact original positions, edges, triangle order and
identity spatial compensation. Native admission/readback remain future work.
"""
from fractions import Fraction as Q
from typing import NamedTuple
import origin_to_surface as arithmetic

identity=arithmetic.identity
base=arithmetic.base
need=base.require
TARGET='ORIGIN_CENTER_OF_VOLUME'
CENTER_SOURCE='VOLUME'
FAMILY_TETRA='TETRAHEDRON'
FAMILY_PYRAMID='SQUARE_PYRAMID'
SHAPE_COUNTS={4:(6,4),5:(9,6)}


class Shell(NamedTuple):
    positions:tuple
    edges:tuple
    faces:tuple
    family:str
    orientation:int       # +1 outward, -1 consistently inward
    base_cycle:tuple
    apex:int|None


class CenterCertificate(NamedTuple):
    shell:Shell
    reference:tuple
    signed_volume6:Q
    moment:tuple
    center:tuple


class ProspectivePlan(NamedTuple):
    certificate:CenterCertificate
    positions_after:tuple
    origin_after:tuple
    world_before_and_after:tuple


def seq(x):return type(x) in (tuple,list)
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return tuple(a[i]*b[j]-a[j]*b[i] for i,j in ((1,2),(2,0),(0,1)))
def det(a,b,c):return dot(cross(a,b),c)
def undirected(a,b):return (a,b) if a<b else (b,a)
def face_edges(f):return tuple(zip(f,f[1:]+f[:1]))


def connected(nodes,links):
    if not nodes:return False
    seen=set();todo=[next(iter(nodes))]
    while todo:
        n=todo.pop()
        if n not in seen:
            seen.add(n);todo.extend(links[n]-seen)
    return seen==set(nodes)


def read_indices(rows,size,count,maximum):
    need(seq(rows) and len(rows)==count,'Unsupported exact Volume shell cardinality')
    result=[]
    for row in rows:
        need(seq(row) and len(row)==size and all(type(i)is int and 0<=i<maximum for i in row)
             and len(set(row))==size,'Invalid or repeated Volume topology index')
        result.append(tuple(row))
    return tuple(result)


def prove_closed(n,edges,faces):
    # Native edge array must exactly equal the undirected face boundary set.
    edge_set={undirected(*e) for e in edges}
    need(len(edge_set)==len(edges),'Duplicate Volume native edge')
    need(len({tuple(sorted(f)) for f in faces})==len(faces),'Duplicate Volume triangle')
    need(set(i for f in faces for i in f)==set(range(n)),'Loose Volume vertex unsupported')
    uses={}
    for ordinal,f in enumerate(faces):
        for u,v in face_edges(f):uses.setdefault(undirected(u,v),[]).append((ordinal,u,v))
    need(set(uses)==edge_set,'Loose, missing or unrelated Volume native edge')
    adjacent={i:set() for i in range(len(faces))}
    for inc in uses.values():
        need(len(inc)==2 and inc[0][0]!=inc[1][0],'Volume edge must have exactly two distinct incident faces')
        (i,u,v),(j,x,y)=inc
        need((u,v)==(y,x),'Inconsistent Volume face winding on shared edge')
        adjacent[i].add(j);adjacent[j].add(i)
    need(connected(set(adjacent),adjacent),'Multiple or disconnected Volume shells unsupported')
    # Edge-manifold alone misses bow-tie vertices: each link is one cycle.
    for v in range(n):
        link_edges=[undirected(*(i for i in f if i!=v)) for f in faces if v in f]
        need(len(link_edges)>=3 and len(set(link_edges))==len(link_edges),'Invalid Volume vertex link')
        links={}
        for x,y in link_edges:
            links.setdefault(x,set()).add(y);links.setdefault(y,set()).add(x)
        need(all(len(k)==2 for k in links.values()) and connected(set(links),links),'Volume vertex link is not one simple cycle')


def prove_support(positions,faces):
    # Every triangle supports the same convex hull orientation. For a base
    # triangle one other vertex may be coplanar, but at least one is strict.
    sign=None
    for f in faces:
        a,b,c=(positions[i] for i in f);normal=cross(sub(b,a),sub(c,a))
        need(any(normal),'Degenerate original Volume triangle')
        strict={1 if x>0 else -1 for i,p in enumerate(positions) if i not in f and (x:=dot(normal,sub(p,a)))!=0}
        need(len(strict)==1,'Flat, nonconvex or intersecting Volume triangle shell')
        local=-next(iter(strict))  # outward means negative inner side
        need(sign is None or sign==local,'Inconsistent global Volume support orientation')
        sign=local
    return sign


def square_pyramid(positions,faces,apex):
    # Exact declared family, not a general triangle intersection algorithm.
    bottom=tuple(f for f in faces if apex not in f);sides=tuple(f for f in faces if apex in f)
    if len(bottom)!=2 or len(sides)!=4:return None
    base_vertices=set(range(5))-{apex}
    if (set(bottom[0])|set(bottom[1]))!=base_vertices or len(set(bottom[0])&set(bottom[1]))!=2:return None
    uses={}
    for f in bottom:
        for u,v in face_edges(f):uses.setdefault(undirected(u,v),[]).append((u,v))
    diagonal=[r for r in uses.values()if len(r)==2]
    if len(diagonal)!=1 or diagonal[0][0]!=diagonal[0][1][::-1] or len(uses)!=5:return None
    boundary=[r[0] for r in uses.values()if len(r)==1]
    if len(boundary)!=4 or {u for u,_ in boundary}!=base_vertices or {v for _,v in boundary}!=base_vertices:return None
    nxt=dict(boundary);start=min(base_vertices);cycle=[start]
    for _ in range(3):cycle.append(nxt[cycle[-1]])
    if len(set(cycle))!=4 or nxt[cycle[-1]]!=start:return None
    cycle=tuple(cycle)
    if {frozenset(f)for f in sides}!={frozenset((apex,u,v))for u,v in face_edges(cycle)}:return None
    a,b,c=(positions[i]for i in bottom[0]);normal=cross(sub(b,a),sub(c,a))
    if not any(normal)or any(dot(normal,sub(positions[i],a))!=0 for i in cycle)or dot(normal,sub(positions[apex],a))==0:return None
    lengths=[];vectors=[]
    for u,v in face_edges(cycle):
        e=sub(positions[v],positions[u]);vectors.append(e);lengths.append(dot(e,e))
        # All other base corners strictly on the interior side of each edge:
        # exact convex simple boundary, not merely equal perimeter lengths.
        if any(dot(normal,cross(e,sub(positions[i],positions[u])))<=0 for i in cycle if i not in (u,v)):return None
    if not lengths[0]or len(set(lengths))!=1 or any(dot(vectors[i],vectors[(i+1)%4])!=0 for i in range(4)):return None
    # This square boundary + one diagonal partitions base exactly; four side
    # faces are exactly the convex hull side facets. No patch overlap.
    return cycle


def prove_shell(positions,edges,faces):
    # Bounds before materialization: only 4/5 vertices, 6/9 edges, 4/6 faces.
    need(seq(positions)and len(positions)in SHAPE_COUNTS,'Only four-vertex tetrahedron or five-vertex square pyramid Volume shells')
    n=len(positions);ec,fc=SHAPE_COUNTS[n]
    e=read_indices(edges,2,ec,n);f=read_indices(faces,3,fc,n)
    need(all(seq(p)and len(p)==3 for p in positions),'Invalid original Volume coordinate width')
    p=tuple(tuple(Q(x)for x in identity.coordinates(row))for row in positions)
    need(len(set(p))==n,'Coincident original Volume vertices unsupported')
    prove_closed(n,e,f);orientation=prove_support(p,f)
    if n==4:
        need({frozenset(row)for row in f}=={frozenset(set(range(4))-{i})for i in range(4)},'Invalid tetrahedron face family')
        return Shell(p,e,f,FAMILY_TETRA,orientation,(),None)
    matches=[(apex,cycle)for apex in range(5)if (cycle:=square_pyramid(p,f,apex))is not None]
    need(len(matches)==1,'Only one planar, strictly convex square base and noncoplanar apex supported for Volume')
    apex,cycle=matches[0];return Shell(p,e,f,FAMILY_PYRAMID,orientation,cycle,apex)


def mean(rows):return tuple(sum(row[j]for row in rows)/len(rows)for j in range(3))


def mathematical_center(shell):
    # Independent exact determinant formula about original coordinate origin,
    # not the native reference or its ordered f32 stages.
    weights=[];positions=shell.positions
    for f in shell.faces:
        a,b,c=(positions[i]for i in f);weights.append(det(a,b,c))
    total=sum(weights);need(total*shell.orientation>0,'Zero or inconsistent signed Volume')
    center=tuple(sum(w*sum(positions[i][j]for i in f)for w,f in zip(weights,shell.faces))/(4*total)for j in range(3))
    # Independent analytic shape formulas also agree. A convex square pyramid
    # centroid is 1/4 of apex displacement from its square center.
    if shell.family==FAMILY_TETRA:geometric=mean(positions)
    else:
        square=mean(tuple(positions[i]for i in shell.base_cycle));apex=positions[shell.apex]
        geometric=tuple((3*b+a)/4 for b,a in zip(square,apex))
    need(center==geometric,'Independent exact Volume centroid formulas disagree')
    return total,center


def x32(x,message):return arithmetic.exact_fraction32(x,message)
def r32(x):return arithmetic.round_fraction32(x)
def add_exact(a,b,message):return x32(a+b,message)


def determinant_source(a,b,c):
    # Official sixfold signed tetra helper: dot(cross(a,b),c), in this order.
    cross_row=[]
    for i,j in ((1,2),(2,0),(0,1)):
        p=x32(a[i]*b[j],'Volume cross product is not exact binary32');q=x32(a[j]*b[i],'Volume cross product is not exact binary32')
        cross_row.append(x32(p-q,'Volume cross subtraction is not exact binary32'))
    p=tuple(x32(x*y,'Volume determinant product is not exact binary32')for x,y in zip(cross_row,c))
    t=add_exact(add_exact(p[0],p[1],'Volume determinant sum is not exact binary32'),p[2],'Volume determinant sum is not exact binary32')
    need(t==det(a,b,c),'Exact Volume determinant source-order mismatch');return t


def source_order(shell,mathematical_total,mathematical):
    # Both pinned runtimes accumulate every face-corner occurrence in order,
    # not the distinct-vertex median. All adds exact and final actual f32
    # reciprocal multiplication agrees with an independent rational mean.
    corners=tuple(shell.positions[i]for f in shell.faces for i in f);sums=[Q(0)]*3
    for p in corners:
        for j in range(3):sums[j]=add_exact(sums[j],p[j],'Volume reference corner sum is not exact binary32')
    ref=tuple(x32(q,'Volume mathematical reference is not exact binary32')for q in mean(corners))
    inv=r32(Q(1,len(corners)))
    need(tuple(r32(c*inv)for c in sums)==ref,'Volume source-order reference differs from mathematical corner mean')
    total=Q(0);moment=[Q(0)]*3
    for f in shell.faces:
        a,b,c=(tuple(x32(x-y,'Volume reference-relative subtraction is not exact binary32')for x,y in zip(shell.positions[i],ref))for i in f)
        t=determinant_source(a,b,c)
        need(t*shell.orientation>0,'Volume reference tetrahedra are zero or inconsistent signed')
        total=add_exact(total,t,'Volume signed total is not exact binary32')
        for j in range(3):
            q=add_exact(add_exact(a[j],b[j],'Volume triangle coordinate sum is not exact binary32'),c[j],'Volume triangle coordinate sum is not exact binary32')
            # Exact products/adds eliminate potential FMA difference here.
            cell=x32(t*q,'Volume moment product is not exact binary32')
            moment[j]=add_exact(moment[j],cell,'Volume moment accumulation is not exact binary32')
    need(total==mathematical_total and total*shell.orientation>0,'Volume signed total differs from independent exact polyhedron')
    # Source .25f/total then scale moment and add init. Require staged and
    # hypothetical fused agree and equal the independent exact centroid.
    scale=r32(Q(1,4)/total);simulated=[]
    for m,r in zip(moment,ref):
        staged=r32(r32(m*scale)+r);fused=r32(m*scale+r)
        need(staged==fused,'Volume final multiply-add rounding disagreement');simulated.append(staged)
    need(tuple(simulated)==mathematical,'Volume source-order center differs from mathematical center')
    return ref,total,tuple(moment)


def volume_center(positions,edges,faces,version):
    need(seq(version)and len(version)==3 and all(type(x)is int for x in version)and tuple(version)in base.VERSIONS,'Unsupported Blender runtime')
    shell=prove_shell(positions,edges,faces);total,mathematical=mathematical_center(shell)
    center=tuple(x32(c,'Volume mathematical center is not exact binary32')for c in mathematical)
    ref,signed_total,moment=source_order(shell,total,center)
    exact_center=identity.coordinates(tuple(float(c)for c in center))
    return CenterCertificate(shell,ref,signed_total,moment,exact_center)


def volume_plan(positions,edges,faces,origin,version):
    """Prospective exact compensation; no actual native guard/witness claim.

    Future leaf must independently verify original identity transform, actual
    context and world bits, native operation, archive readback before any write.
    """
    need(seq(origin)and len(origin)==3,'Invalid pure Volume origin coordinates')
    certificate=volume_center(positions,edges,faces,version)
    old_positions=tuple(tuple(float(x)for x in p)for p in certificate.shell.positions)
    target=base.targets_of(old_positions,certificate.center)
    loc,world=identity.exact_world_plan(old_positions,origin,certificate.center,target)
    return ProspectivePlan(certificate,target,loc,world)
