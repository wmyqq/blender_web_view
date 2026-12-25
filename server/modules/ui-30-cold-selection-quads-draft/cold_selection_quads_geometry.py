"""Source-only native incidence/convexity evidence. No bpy or tessellation.
Validates actual native rows; never chooses, creates or reorders a diagonal.
The leaf captures actual Mesh.loop_triangles, not an inferred rendering list.
"""
import math,re,struct
from fractions import Fraction

class GeometryRefused(ValueError):pass
def need(ok,why):
    if not ok:raise GeometryRefused(why)
def index(i,n):return type(i)is int and 0<=i<n
def scalar(x):
    need(type(x)is list and len(x)==2 and x[0]=='f32' and type(x[1])is str and re.fullmatch('[a-f0-9]{8}',x[1])is not None,
         'invalid-native-coordinate-bits')
    v=struct.unpack('<f',bytes.fromhex(x[1]))[0]
    need(math.isfinite(v)and abs(v)<=1e8,'unsupported-native-coordinate')
    return Fraction(v)
def point(x):
    need(type(x)is list and len(x)==3,'invalid-native-coordinate')
    return tuple(scalar(v)for v in x)
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def planar_convex(p):
    need(len(p)in (3,4)and len(set(p))==len(p),'duplicate-face-positions')
    n=cross(sub(p[1],p[0]),sub(p[2],p[0]))
    need(any(n),'degenerate-face')
    if len(p)==4:
        need(dot(n,sub(p[3],p[0]))==0,'nonplanar-quad')
        need(all(dot(cross(sub(p[(i+1)%4],p[i]),sub(p[(i+2)%4],p[(i+1)%4])),n)>0 for i in range(4)),
             'nonconvex-or-degenerate-quad')
    return n
def rows(x,n):
    need(type(x)is list and len(x)==n,'native-geometry-count')
    return x
def edge(x,y):return tuple(sorted((x,y)))

def actual_points(raw,faces):
    need(type(raw)is list and 3<=len(raw)<=12000,'native-vertex-budget')
    p=[point(x)for x in raw]
    for f in faces:
        need(type(f)is list and len(f)in (3,4)and all(index(i,len(p))for i in f),'unsupported-original-face')
        need(len(set(f))==len(f),'duplicate-face-index')
        planar_convex([p[i]for i in f])
    return p

def geometry(mesh,*,world=None):
    """Return counts from real original polygons/corners/triangles, not a
    triangulated mesh. Local/world exact geometry tests are rejection guards."""
    need(type(mesh)is dict and {'verts','edges','faces','loops','faceLoops','triangles'}<=set(mesh),'native-mesh-schema')
    verts,edges,faces,loops,face_loops,triangles=(mesh[k]for k in ('verts','edges','faces','loops','faceLoops','triangles'))
    need(type(faces)is list and 1<=len(faces)<=12000 and type(edges)is list and 1<=len(edges)<=12000,'native-mesh-budget')
    local=actual_points(verts,faces);count=len(local)
    if world is not None:
        need(type(world)is list and len(world)==count,'native-world-count')
        actual_points(world,faces)
    edgekeys=[]
    for row in edges:
        need(type(row)is list and len(row)==2 and all(index(i,count)for i in row)and row[0]!=row[1],'invalid-native-edge')
        edgekeys.append(edge(*row))
    need(len(set(edgekeys))==len(edgekeys),'duplicate-native-edge')
    need(len({tuple(sorted(f))for f in faces})==len(faces),'duplicate-native-face')
    need(type(loops)is list and len(loops)==sum(map(len,faces))and len(loops)<=18000 and type(face_loops)is list and
         len(face_loops)==len(faces),'native-corner-count')
    face_ranges=[];edge_uses={};seen_vertices=set();offset=0
    for i,f in enumerate(faces):
        fl=face_loops[i]
        need(type(fl)is list and len(fl)==2 and type(fl[0])is type(fl[1])is int and fl==[offset,len(f)],'native-face-loop-range')
        rr=list(range(offset,offset+len(f)));face_ranges.append(rr)
        for j,k in enumerate(rr):
            x,y=f[j],f[(j+1)%len(f)];r=loops[k]
            need(type(r)is list and len(r)==2 and index(r[0],count)and index(r[1],len(edges))and
                 r[0]==x and edgekeys[r[1]]==edge(x,y),'native-loop-edge-incidence')
            edge_uses.setdefault(r[1],[]).append((x,y));seen_vertices.add(x)
        offset+=len(f)
    # First ordinary source: no loose/isolated or nonmanifold geometry,
    # shared polygon boundary consistently oriented. Open surfaces still OK.
    need(set(edge_uses)==set(range(len(edges)))and seen_vertices==set(range(count)) and
         all(len(v)==1 or (len(v)==2 and v[0]==tuple(reversed(v[1])))for v in edge_uses.values()),
         'unsupported-loose-or-nonmanifold-geometry')
    expected_count=sum(len(f)-2 for f in faces)
    need(type(triangles)is list and len(triangles)==expected_count and expected_count<=18000,'native-triangle-count')
    groups=[[]for _ in faces];order=[]
    for idx,t in enumerate(triangles):
        need(type(t)is dict and set(t)=={'index','vertices','loops','polygonIndex'} and
             type(t['index'])is int and t['index']==idx and index(t['polygonIndex'],len(faces)),'native-triangle-identity')
        fidx=t['polygonIndex'];lp=t['loops'];v=t['vertices'];r=face_ranges[fidx]
        need(type(lp)is list and len(lp)==3 and all(index(i,len(loops))and i in r for i in lp) and len(set(lp))==3 and
             type(v)is list and len(v)==3 and all(index(i,count)for i in v) and len(set(v))==3 and
             v==[loops[i][0]for i in lp],'native-triangle-loop-vertex-incidence')
        planar_convex([local[i]for i in v])
        groups[fidx].append(tuple(lp));order.append(fidx)
    need(order==[i for i,f in enumerate(faces)for _ in range(len(f)-2)],'native-triangle-polygon-order')
    for fidx,group in enumerate(groups):
        ring=face_ranges[fidx]
        need(len(group)==len(ring)-2 and len({tuple(sorted(g))for g in group})==len(group),'duplicate-or-missing-native-triangle')
        boundary={edge(x,ring[(i+1)%len(ring)]):(x,ring[(i+1)%len(ring)])for i,x in enumerate(ring)}
        actual={}
        for t in group:
            for i,x in enumerate(t):
                y=t[(i+1)%3];actual.setdefault(edge(x,y),[]).append((x,y))
        need(all(actual.get(k)==[v]for k,v in boundary.items()),'native-triangle-boundary-winding')
        inner={k:v for k,v in actual.items()if k not in boundary}
        need(len(inner)==len(ring)-3 and all(len(v)==2 and v[0]==tuple(reversed(v[1]))for v in inner.values()),
             'native-triangle-internal-edge-incidence')
        if len(ring)==4:need(set(inner)<={edge(ring[0],ring[2]),edge(ring[1],ring[3])},'native-triangle-nonopposite-diagonal')
    return {'vertexCount':count,'edgeCount':len(edges),'faceCount':len(faces),'loops':len(loops),'triangleCount':expected_count}

def attribute_allowed(name,domain,kind,schema):
    """Same v2 known typed structural/UV schema, extra ordinary POINT FLOAT
    only. Unknown dot-reserved attributes or other domains/types refused."""
    if type(name)is not str or not name or type(domain)is not str or type(kind)is not str or type(schema)is not dict:
        return False
    known=schema.get(name);pair=(domain,kind)
    return known==pair or (known is None and not name.startswith('.') and pair==('POINT','FLOAT'))

def geometry_records(raw):
    """Every normal raw capture: owner-associated local/world source and actual
    triangle rows match complete native resource counts. No field masked."""
    need(type(raw)is dict and type(raw.get('meshes'))is dict and type(raw.get('objects'))is dict and type(raw.get('resource'))is dict,
         'native-geometry-resource-schema')
    meshes=raw['meshes'];objects=raw['objects'];resource=raw['resource'];rmeshes=resource.get('meshes');robjects=resource.get('objects')
    need(type(rmeshes)is dict and type(robjects)is dict and set(meshes)==set(rmeshes)and set(objects)==set(robjects),
         'native-geometry-resource-owner')
    owner={}
    for name,o in objects.items():
        need(type(o)is dict and o.get('type')=='MESH' and type(o.get('data'))is str and o['data']in meshes and o['data']not in owner and
             type(o.get('worldVerts'))is list and
             type(robjects[name])is dict and robjects[name].get('mesh')==o['data'],'native-geometry-resource-owner')
        owner[o['data']]=o.get('worldVerts')
    need(set(owner)==set(meshes),'native-geometry-resource-owner')
    for name,mesh in meshes.items():
        counts=geometry(mesh,world=owner[name]);r=rmeshes[name]
        need(type(r)is dict and all(type(r.get(k))is int and r[k]==v for k,v in counts.items()),'native-geometry-resource-count-mismatch')
    return raw
