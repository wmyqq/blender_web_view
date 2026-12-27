"""Geometric admission and verification for native Blender Grid Fill.

This module validates geometry; it never creates or interpolates faces.
Simple concave and non-planar closed rims are admitted to the native operator;
non-simple, multi-loop, degenerate, and unsafe results remain rejected.
"""
import math
from mathutils import Vector


def need(ok,message):
    if not ok:raise ValueError(message)


def cross(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])


def dot2(a,b,c):
    return (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])


def length(a,b):
    return math.hypot(b[0]-a[0],b[1]-a[1])


def area(poly):
    if len(poly)<3:return 0.
    x,y=poly[0]
    return .5*sum((a[0]-x)*(b[1]-y)-(a[1]-y)*(b[0]-x) for a,b in zip(poly,poly[1:]+poly[:1]))


def box(poly):
    return (min(p[0] for p in poly),min(p[1] for p in poly),max(p[0] for p in poly),max(p[1] for p in poly))


def overlap(a,b,tol=0.):
    return a[0]<=b[2]+tol and b[0]<=a[2]+tol and a[1]<=b[3]+tol and b[1]<=a[3]+tol


def close(a,b,tol):
    return length(a,b)<=tol


def on_segment(a,b,p,tol):
    return (abs(cross(a,b,p))<=tol*length(a,b) and
            min(a[0],b[0])-tol<=p[0]<=max(a[0],b[0])+tol and
            min(a[1],b[1])-tol<=p[1]<=max(a[1],b[1])+tol)


def segment_contact(a,b,c,d,tol):
    if not overlap(box([a,b]),box([c,d]),tol):return False
    ab=length(a,b);cd=length(c,d)
    x,y=cross(a,b,c),cross(a,b,d);z,w=cross(c,d,a),cross(c,d,b)
    if ((x>tol*ab and y<-tol*ab) or (x<-tol*ab and y>tol*ab)) and (
            (z>tol*cd and w<-tol*cd) or (z<-tol*cd and w>tol*cd)):return True
    return (on_segment(a,b,c,tol) or on_segment(a,b,d,tol) or
            on_segment(c,d,a,tol) or on_segment(c,d,b,tol))


def simple_polygon(poly,tol):
    n=len(poly)
    for i in range(n):
        for j in range(i+2,n):
            if i==0 and j==n-1:continue
            if segment_contact(poly[i],poly[(i+1)%n],poly[j],poly[(j+1)%n],tol):
                return False
    return True


def signed_distances(poly,p):
    return [cross(a,b,p)/length(a,b) for a,b in zip(poly,poly[1:]+poly[:1])]


def _boundary_distance(poly,p):
    best=float("inf")
    for a,b in zip(poly,poly[1:]+poly[:1]):
        dx,dy=b[0]-a[0],b[1]-a[1]
        ll=dx*dx+dy*dy
        t=0. if ll==0. else max(0.,min(1.,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/ll))
        best=min(best,math.hypot(p[0]-(a[0]+t*dx),p[1]-(a[1]+t*dy)))
    return best

def _point_in_polygon(poly,p):
    # Even-odd containment works for both convex and concave simple rims.
    inside_flag=False
    x,y=p
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if on_segment(a,b,p,1e-12): return True
        if (a[1]>y)!=(b[1]>y):
            hit=a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])
            if hit>x: inside_flag=not inside_flag
    return inside_flag

def inside(poly,p,margin):
    # margin >= 0 means strict inward clearance; negative permits a small
    # boundary tolerance. Unlike the old half-plane test this handles concave
    # rims while preserving the old convex behavior.
    contained=_point_in_polygon(poly,p)
    distance=_boundary_distance(poly,p)
    if margin>=0.: return contained and distance>=margin
    return contained or distance<=-margin

def open_segment(poly,a,b,eps):
    """Conservatively test a segment stays inside a simple rim."""
    # A boundary edge is not an authored interior segment.
    if any((close(a,c,eps) and close(b,d,eps)) or (close(a,d,eps) and close(b,c,eps))
           for c,d in zip(poly,poly[1:]+poly[:1])):
        return False
    # Collect crossings with rim edges, then test each interval midpoint.
    ts=[0.,1.]
    dx,dy=b[0]-a[0],b[1]-a[1]
    for c,d in zip(poly,poly[1:]+poly[:1]):
        ex,ey=d[0]-c[0],d[1]-c[1]
        den=dx*ey-dy*ex
        if abs(den)<=eps: continue
        rx,ry=c[0]-a[0],c[1]-a[1]
        t=(rx*ey-ry*ex)/den;u=(rx*dy-ry*dx)/den
        if -eps<=t<=1.+eps and -eps<=u<=1.+eps: ts.append(max(0.,min(1.,t)))
    ts=sorted(set(round(t,14) for t in ts))
    for x,y in zip(ts,ts[1:]):
        if y-x<=1e-12: continue
        t=(x+y)/2.
        if not inside(poly,(a[0]+dx*t,a[1]+dy*t),-eps): return False
    return inside(poly,a,-eps) and inside(poly,b,-eps)


def segment_hits_interior(poly,a,b,eps):
    """Return true when any open portion of a segment enters the rim."""
    dx,dy=b[0]-a[0],b[1]-a[1]
    ts=[0.,1.]
    for c,d in zip(poly,poly[1:]+poly[:1]):
        ex,ey=d[0]-c[0],d[1]-c[1]
        den=dx*ey-dy*ex
        if abs(den)<=eps:continue
        rx,ry=c[0]-a[0],c[1]-a[1]
        t=(rx*ey-ry*ex)/den;u=(rx*dy-ry*dx)/den
        if -eps<=t<=1.+eps and -eps<=u<=1.+eps:
            ts.append(max(0.,min(1.,t)))
    ts=sorted(set(round(t,14) for t in ts))
    return any(y-x>1e-12 and inside(poly,(a[0]+dx*(x+y)/2,
                                           a[1]+dy*(x+y)/2),eps)
               for x,y in zip(ts,ts[1:]))


def clip_convex(poly,subject):
    out=list(subject)
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if not out:break
        src=out;out=[]
        prev=src[-1];dp=cross(a,b,prev)
        for curr in src:
            dc=cross(a,b,curr)
            if (dp>=0)!=(dc>=0):
                t=dp/(dp-dc)
                out.append((prev[0]+t*(curr[0]-prev[0]),prev[1]+t*(curr[1]-prev[1])))
            if dc>=0:out.append(curr)
            prev=curr;dp=dc
    return out


class PlanarRim:
    def __init__(self,coordinates,cycle):
        self.cycle=tuple(cycle)
        self.rim=set(cycle)
        origin=Vector(coordinates[cycle[0]])
        points=[Vector(coordinates[i])-origin for i in cycle]
        extent=max(p.length for p in points)
        self.tol=max(1e-7,extent*1e-6)
        self.eps=max(1e-10,self.tol*.01)
        need(extent>self.tol*10,"网格填充边界太小")
        n=Vector((0.,0.,0.))
        for a,b in zip(points,points[1:]+points[:1]):n+=a.cross(b)
        need(n.length>self.tol*self.tol,"网格填充边界面积不足")
        n.normalize()
        u=points[1]-points[0]
        u=(u-n*u.dot(n)).normalized()
        v=n.cross(u).normalized()
        self.origin=tuple(origin);self.u=tuple(u);self.v=tuple(v);self.n=tuple(n)
        proj=self.project(coordinates)
        poly=[proj[i][:2] for i in cycle]
        self.planar=all(abs(proj[i][2])<=self.tol for i in cycle)
        need(all(length(a,b)>self.tol for a,b in zip(poly,poly[1:]+poly[:1])) and
             simple_polygon(poly,self.tol),"网格填充边界重复、回退或自相交")
        self.area=area(poly)
        need(abs(self.area)>self.tol*self.tol,"网格填充边界面积不足")
        turns=[]
        for i,a in enumerate(poly):
            b,c=poly[(i+1)%len(poly)],poly[(i+2)%len(poly)]
            ab=length(a,b);bc=length(b,c);turn=cross(a,b,c)
            if abs(turn)>self.tol*max(ab,bc): turns.append(1 if turn>0 else -1)
            elif dot2(a,b,c)<=0: raise ValueError("网格填充边界回退")
        self.convex=not turns or all(x==turns[0] for x in turns)
        self.poly=poly
        self.bbox=box(poly)
        self.area_eps=max(self.area*1e-12,self.eps*self.eps)
        self.projected=proj

    def project(self,coordinates):
        o=self.origin;u=self.u;v=self.v;n=self.n
        out=[]
        for co in coordinates:
            x,y,z=[float(a)-b for a,b in zip(co,o)]
            out.append((x*u[0]+y*u[1]+z*u[2],x*v[0]+y*v[1]+z*v[2],x*n[0]+y*n[1]+z*n[2]))
        return out

    def point(self,a):return inside(self.poly,a,self.eps)

    def check_region(self,mesh,edges):
        p=self.projected;t=self.tol;eps=self.eps;poly=self.poly
        # All authored vertices in the plane and inside/on the rim must
        # actually belong to the selected rim. Prevent coincident islands
        # or T-junctions before entering native Edit Mode.
        for i,q in enumerate(p):
            if i not in self.rim and abs(q[2])<=t and inside(poly,q[:2],-eps):
                raise ValueError("网格填充区域内已有顶点或重叠边界")
        rim_edges=[(a,b) for a,b in zip(self.cycle,self.cycle[1:]+self.cycle[:1])]
        rim_ids={frozenset(edge) for edge in rim_edges}
        for i,j in edges:
            a,b=p[i],p[j]
            if not overlap(box([a[:2],b[:2]]),self.bbox,eps):continue
            if abs(a[2])<=t and abs(b[2])<=t:
                need(not open_segment(poly,a[:2],b[:2],eps),"网格填充区域内已有边")
                if frozenset((i,j)) not in rim_ids:
                    for c,d in rim_edges:
                        ca,cb=p[c][:2],p[d][:2]
                        if not segment_contact(a[:2],b[:2],ca,cb,t):continue
                        shared=set((i,j))&set((c,d))
                        need(len(shared)==1,"已有边与网格填充边界重合或接触")
                        h=next(iter(shared))
                        outer=j if i==h else i
                        ring=d if c==h else c
                        need(not (on_segment(p[h][:2],p[outer][:2],p[ring][:2],t) or
                                  on_segment(p[h][:2],p[ring][:2],p[outer][:2],t)),
                             "已有边与网格填充边界重合")
            elif a[2]*b[2]<0 and frozenset((i,j)) not in rim_ids:
                q=-a[2]/(b[2]-a[2])
                pos=(a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1]))
                need(not inside(poly,pos,-eps),"已有边穿过网格填充平面")
        # Real Blender tessellation of each source polygon, not a guessed
        # triangle fan. The plane intersection of a triangle is a segment
        # or point; conservative near-plane tolerance cannot admit cover.
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            pts=[p[i] for i in tri.vertices]
            uv=[q[:2] for q in pts]
            if not overlap(box(uv),self.bbox,eps):continue
            zs=[q[2] for q in pts]
            if min(zs)>t or max(zs)<-t:continue
            if all(abs(z)<=t for z in zs):
                intersection=clip_convex(poly,uv)
                need(abs(area(intersection))<=self.area_eps,"网格填充区域内已有共面面重叠")
                continue
            cut=[q[:2] for q in pts if abs(q[2])<=t]
            for a,b in zip(pts,pts[1:]+pts[:1]):
                if a[2]*b[2]<0:
                    q=-a[2]/(b[2]-a[2])
                    cut.append((a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1])))
            for i,a in enumerate(cut):
                need(not inside(poly,a,eps),"已有面穿过网格填充平面")
                for b in cut[i+1:]:
                    need(not segment_hits_interior(poly,a,b,eps),"已有面穿过网格填充平面")

    def check_patch(self,coordinates,faces,edges):
        p=self.project(coordinates);polygons=[];sign=0;total=0.
        # Coordinates not on the old ring must be strictly in the target
        # patch, and all original/new patch points must be planar.
        vids={i for face in faces for i in face}
        for i in vids:
            q=p[i]
            need(all(math.isfinite(x) and abs(x)<=10000. for x in q),
                 "网格填充新顶点坐标无效")
            if self.planar and self.convex:
                need(abs(q[2])<=self.tol,"网格填充新顶点不在原平面")
                need(inside(self.poly,q[:2],-self.eps) if i in self.rim else self.point(q[:2]),
                     "网格填充新顶点越过原边界")
        # Distinct native vertices must not collapse geometrically.
        ordered=sorted(vids,key=lambda i:p[i][0])
        for k,i in enumerate(ordered):
            for q in range(k+1,len(ordered)):
                j=ordered[q]
                if p[j][0]-p[i][0]>self.tol:break
                need(not close(p[i][:2],p[j][:2],self.tol),"网格填充新顶点重合")
        for face in faces:
            need(len(face)==4 and len(set(face))==4,"网格填充未生成四边面")
            poly=[p[i][:2] for i in face]
            a=area(poly)
            # For non-planar/native concave results, use 3-D triangle area and
            # do not impose a planar area-conservation or convex-corner rule.
            if not self.planar:
                a3=(Vector(p[face[1]])-Vector(p[face[0]])).cross(Vector(p[face[2]])-Vector(p[face[0]])).length
                if len(face)==4: a3=max(a3,(Vector(p[face[2]])-Vector(p[face[0]])).cross(Vector(p[face[3]])-Vector(p[face[0]])).length)
                need(a3>self.tol*self.tol,"网格填充出现零面积面")
                polygons.append((box(poly),poly));continue
            need(abs(a)>self.area_eps,"网格填充出现零面积面")
            orient=1 if a>0 else -1
            if sign==0:sign=orient
            # Native Grid Fill may reverse individual quads when a concave
            # rim is bridged.  Convex planar rims retain the historical
            # uniform-orientation guarantee; generalized native rims are
            # checked for non-degenerate geometry and containment instead.
            if self.convex:
                need(sign==orient,"网格填充新面翻向")
            canonical=poly if sign>0 else list(reversed(poly))
            if self.convex:
                for i,x in enumerate(canonical):
                    b,c=canonical[(i+1)%4],canonical[(i+2)%4]
                    need(cross(x,b,c)>self.tol*max(length(x,b),length(b,c)),
                         "网格填充产生非严格凸或共线角四边面")
            total+=abs(a);polygons.append((box(canonical),canonical))
        if self.planar and self.convex:
            need(abs(total-abs(self.area))<=max(abs(self.area)*1e-6,self.area_eps),"网格填充区域面积不守恒")
        # Pair-area intersection detects overlapping, including containment.
        # Sweep the x interval broadphase. It only removes disjoint AABBs;
        # actual overlapping boxes still undergo the exact convex clipping.
        polygons.sort(key=lambda row:row[0][0])
        if self.planar and self.convex:
            for i,(bbox,poly) in enumerate(polygons):
                for j in range(i+1,len(polygons)):
                    other_box,other=polygons[j]
                    if other_box[0]>bbox[2]:break
                    if overlap(bbox,other_box):
                        need(abs(area(clip_convex(poly,other)))<=self.area_eps,"网格填充的新面发生重叠")
        # Non-shared edge contacts (including T-junctions) are invalid.
        # Adjacent edges already proven to have positive area corners.
        segs=[(a,b,p[a][:2],p[b][:2],box([p[a][:2],p[b][:2]])) for a,b in edges]
        segs.sort(key=lambda row:row[4][0])
        if not (self.planar and self.convex):
            return
        for k,(a,b,x,y,bbox) in enumerate(segs):
            for q in range(k+1,len(segs)):
                c,d,u,v,other_box=segs[q]
                if other_box[0]>bbox[2]+self.tol:break
                if a in (c,d) or b in (c,d):
                    # Different edges sharing a vertex cannot overlap
                    # collinearly in the same direction.
                    h=next(i for i in (a,b) if i in (c,d))
                    i=b if a==h else a;j=d if c==h else c
                    need(not (on_segment(p[h][:2],p[i][:2],p[j][:2],self.tol) or
                              on_segment(p[h][:2],p[j][:2],p[i][:2],self.tol)),
                         "网格填充出现重叠边")
                elif overlap(bbox,other_box,self.tol):
                    need(not segment_contact(x,y,u,v,self.tol),"网格填充出现交叉边")
