"""Native BMesh straight chord across 2–8 source faces.

A path only describes candidate original face order and two outer endpoints;
derive every intermediate crossing from original adjacency and the chord.
Scope derives from MESH21; UI owns the viewport visibility proof.
"""
from dataclasses import dataclass
from math import dist, isfinite, sqrt
import bmesh

import knife_segment as k


@dataclass(frozen=True)
class Section:
    face: object
    start: object
    end: object
    areas: tuple


@dataclass(frozen=True)
class PathPlan:
    sections: tuple
    endpoints: tuple
    clip_vertices: tuple
    predicted: tuple
    tolerance: float


def length(v):
    return sqrt(k.dot(v,v))


def ordered_boundary(face,a,b):
    rows=[]
    for loop in face.loops:
        v=loop.vert
        key=[p for p in (a,b) if p.edge is None and p.vert==v]
        rows.append((k.point(v),key[0] if key else None))
        members=[p for p in (a,b) if p.edge==loop.edge]
        k.need(len(members)<=1,"两个切点落在同一边")
        if members:rows.append((members[0].position,members[0]))
    i=next(i for i,r in enumerate(rows) if r[1] is a)
    j=next(i for i,r in enumerate(rows) if r[1] is b)
    if i>j:i,j=j,i
    return ([v for v,_ in rows[i:j+1]],[v for v,_ in rows[j:]+rows[:i+1]])


def signed_area(points,unit):
    p=points[0]
    return .5*sum(k.dot(k.cross(k.sub(a,p),k.sub(b,p)),unit)
                  for a,b in zip(points[1:],points[2:]))


def face_section(face,a,b,frame):
    boundary,normal,eps,radius=frame
    d=k.sub(a.position,b.position)
    k.need(k.dot(d,d)>eps,"分面线过短或两点重合")
    mid=k.mix(a.position,b.position,.5)
    k.need(all(k.dot(k.cross(edge,k.sub(mid,v)),normal)>eps for v,edge in boundary),
           "某段不穿过原始面的内部")
    ai,bi=ordered_boundary(face,a,b)
    k.need(min(len(ai),len(bi))>=3,"会出现无效子面")
    areas=(signed_area(ai,normal),signed_area(bi,normal))
    k.need(min(areas)>eps,"某段生成的子面面积不足")
    return Section(face,a,b,tuple(sorted(areas)))


def crossing(bm,face,e,a,b,normal,tol):
    v0,v1=e.verts
    r=k.point(v0)
    u=k.sub(b,a)
    v=k.sub(k.point(v1),r)
    den=k.dot(k.cross(u,v),normal)
    k.need(abs(den)>2e-7*length(u)*length(v),"切线与共享边平行或重合")
    w=k.sub(r,a)
    line_fraction=k.dot(k.cross(w,v),normal)/den
    edge_fraction=k.dot(k.cross(w,u),normal)/den
    k.need(isfinite(line_fraction) and 0<line_fraction<1,"交点不在切线内部")
    k.need(isfinite(edge_fraction) and k.MIN_EDGE_FACTOR<=edge_fraction<=1-k.MIN_EDGE_FACTOR,
           "内部交点靠近共享边顶点，暂不支持")
    p=k.endpoint(bm,face,{"e":e.index,"from":v0.index,"t":edge_fraction})
    k.need(dist(k.mix(a,b,line_fraction),p.position)<=tol,"共享边交点不可精确定位")
    return line_fraction,p


def validate(bm,faces,points,*,limit=30000):
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.ensure_lookup_table();seq.index_update()
    k.need(type(faces) is list and 2<=len(faces)<=8 and
           all(type(i) is int and 0<=i<len(bm.faces) for i in faces) and
           len(set(faces))==len(faces),"需要 2–8 个连续、互异的原始面")
    k.need(type(points) is list and len(points)==2,"需要两个路径外边界切点")
    ordered=[bm.faces[i] for i in faces]; chosen=set(ordered)
    frames=[]
    for f in ordered:
        k.need(not f.hide and not any(v.hide for v in f.verts) and not any(e.hide for e in f.edges),
               "路径包含隐藏面或边界元素")
        frames.append(k.convex_projection(f,strict=len(f.verts)>3))
    coords=[k.point(v) for f in ordered for v in f.verts]
    plane_origin=coords[0]
    diameter=max(length(k.sub(p,plane_origin)) for p in coords)
    tol=diameter*2e-6
    # Plane at the beginning is authoritative; all faces must share its
    # winding, not merely have predictably intersecting screen coordinates.
    unit=frames[0][1]
    k.need(all(k.dot(f[1],unit)>1-2e-7 for f in frames) and
           all(abs(k.dot(k.sub(p,plane_origin),unit))<=tol for p in coords),
           "只支持同向且共面的连续原始面")
    a=k.endpoint(bm,ordered[0],points[0])
    b=k.endpoint(bm,ordered[-1],points[-1])
    k.need(dist(a.position,b.position)>tol,"首尾切点重合")
    for p,first in ((a,ordered[0]),(b,ordered[-1])):
        if p.edge is not None:
            k.need(set(p.edge.link_faces)&chosen=={first},"首尾只能落在路径外边界")
        else:
            k.need(all(p.vert not in f.verts for f in ordered if f!=first),
                   "首尾顶点必须属于一个路径面，不能借顶点跨面")
    internal=[]
    progress=0.
    for f,g in zip(ordered,ordered[1:]):
        pair=set(f.edges)&set(g.edges)
        k.need(len(pair)==1,"连续面必须恰好共享一条原始边")
        edge=next(iter(pair))
        k.need(set(edge.link_faces)=={f,g} and edge.is_contiguous,
               "共享边需要正向连续的两邻面")
        t,p=crossing(bm,f,edge,a.position,b.position,unit,tol)
        k.need(t>progress+2e-7 and t<1-2e-7,"跨面切点次序不正确")
        internal.append(p)
        progress=t
    pins=[a,*internal,b]
    split=[p for p in pins if p.edge is not None]
    k.need(len({p.edge for p in split})==len(split),"不能重复分割同一原始边")
    external_faces=[q for p in (a,b) if p.edge is not None for q in p.edge.link_faces if q not in chosen]
    k.need(len(set(external_faces))==len(external_faces),"两端不能共同改变同一个路径外邻面")
    sections=tuple(face_section(f,p,q,frame) for f,p,q,frame in
                   zip(ordered,pins,pins[1:],frames))
    add_v=len(split);n=len(sections)
    sizes=(len(bm.verts)+add_v,len(bm.edges)+add_v+n,len(bm.faces)+n,
           sum(len(f.verts) for f in bm.faces)+2*n+sum(len(p.edge.link_faces) for p in split))
    k.need(max(sizes[:3])<=limit and sizes[3]<=4*limit,"路径切割超出网格上限")
    return PathPlan(sections,(a,b),tuple(pins),sizes,tol)


def execute(bm,plan):
    # Split each original edge once, before dividing any face. Both
    # adjoining source faces then have the same midpoint BMVert by identity.
    fresh={}
    for p in sorted((p for p in plan.clip_vertices if p.edge is not None),key=lambda p:p.edge.index):
        e,v=bmesh.utils.edge_split(p.edge,p.vert,p.factor)
        k.need(v is not None and dist(v.co,p.position)<=plan.tolerance,
               "Native split 未生成预期交点")
        fresh[p.edge]=v
    edge_out=[]
    children_out=[]
    for seg in plan.sections:
        f=seg.face
        a,b=(p.vert if p.edge is None else fresh[p.edge] for p in (seg.start,seg.end))
        k.need(f.is_valid and a in f.verts and b in f.verts and
               bm.edges.get((a,b)) is None,"原始面或交点身份变化")
        material,smooth,area=f.material_index,f.smooth,f.calc_area()
        e=bm.edges.new((a,b))
        forms=bmesh.utils.face_split_edgenet(f,(e,))
        k.need(len(forms)==2 and set(e.link_faces)==set(forms) and e.is_manifold and e.is_contiguous,
               "Native edgenet 未保留双面共边")
        k.need(all(d.material_index==material and d.smooth==smooth for d in forms),
               "新面的材质或平滑标志异常")
        result_area=sorted(d.calc_area() for d in forms)
        k.need(all(abs(x-y)<=max(1e-6*area,1e-20) for x,y in zip(result_area,seg.areas)) and
               abs(sum(result_area)-area)<=max(1e-6*area,1e-20),"分面没有保持预期子面面积")
        edge_out.append(e);children_out.append(tuple(forms))
    for i in range(len(edge_out)-1):
        shared=set(edge_out[i].verts)&set(edge_out[i+1].verts)
        k.need(shared=={fresh[plan.clip_vertices[i+1].edge]},
               "相邻切边未引用同一个原生交点顶点")
    counts=(len(bm.verts),len(bm.edges),len(bm.faces),sum(len(q.verts) for q in bm.faces))
    k.need(counts==plan.predicted,"实际路径拓扑不符")
    bm.normal_update()
    for seq in (bm.verts,bm.edges,bm.faces): seq.index_update();seq.ensure_lookup_table()
    return tuple(edge_out),tuple(children_out)



def apply_knife_path_request(obj,data,*,editable,selectable,limit):
    """Native commit candidate; enclosing worker/server own archive publication."""
    block=k.knife_block(obj,editable=editable,selectable=selectable,limit=limit)
    k.need(block is None,block)
    k.need(type(data) is dict and set(data)=={"faces","points"},"跨面刀切参数无效")
    mesh=obj.data
    original_counts=(len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))
    names=lambda:{(a.name,a.domain,a.data_type) for a in mesh.attributes if
                  a.name not in {".select_vert",".select_edge",".select_poly"}}
    uv_roles=lambda:(mesh.uv_layers.active_index,tuple((l.name,l.active_render,l.active_clone)
                                                       for l in mesh.uv_layers))
    attrs,roles,materials,custom_normals=names(),uv_roles(),tuple(mesh.materials),mesh.has_custom_normals
    active_name,color_names=k.attribute_focus(mesh),k.color_focus(mesh)
    bm=bmesh.new(use_operators=False)
    try:
        bm.from_mesh(mesh)
        # The request is tied to original mesh indices: check the BMesh
        # conversion did not normalize away any original source element.
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.ensure_lookup_table();seq.index_update()
        k.need((len(bm.verts),len(bm.edges),len(bm.faces),sum(len(f.verts) for f in bm.faces))
               ==original_counts,"原始网格转换改变了拓扑，未刀切")
        route=validate(bm,data["faces"],data["points"],limit=limit)
        for f in route.sections:
            fi=f.face.index
            k.need(tuple(v.index for v in f.face.verts)==tuple(mesh.polygons[fi].vertices)
                   and all(k.point(v)==tuple(mesh.vertices[v.index].co) for v in f.face.verts),
                   "原始面或顶点身份无法验证，未刀切")
        for p in route.clip_vertices:
            if p.edge is not None:
                e=p.edge
                k.need({v.index for v in e.verts}==set(mesh.edges[e.index].vertices),
                       "原始切边身份无法验证，未刀切")
        cuts,children=execute(bm,route)
        inner=[next(iter(set(a.verts)&set(b.verts))) for a,b in zip(cuts,cuts[1:])]
        ticks=[next(v for v in cuts[0].verts if v!=inner[0]),*inner,
               next(v for v in cuts[-1].verts if v!=inner[-1])]
        k.need(len(set(ticks))==len(ticks) and all(dist(v.co,p.position)<=route.tolerance
               for v,p in zip(ticks,route.clip_vertices,strict=True)),"切线顶点顺序无法验证")
        bm.select_history.clear()
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:
                if el.select:el.select_set(False)
        bm.select_mode={"EDGE"}
        for e in cuts:e.select_set(True)
        bm.select_flush_mode()
        for e in cuts:bm.select_history.add(e)
        bm.faces.active=None
        reply={"edges":[e.index for e in cuts],"vertices":[v.index for v in ticks],
               "faces":[sorted(f.index for f in row) for row in children],
               "delta":[a-b for a,b in zip(route.predicted[:3],original_counts[:3])]}
        planned_materials=tuple(f.material_index for f in bm.faces)
        bm.to_mesh(mesh)
        mesh.update()
        k.knife_shared_uv53(mesh,after=True)
        k.restore_focus(mesh,active_name,color_names)
        k.need(attrs<=names() and roles==uv_roles() and materials==tuple(mesh.materials)
             and custom_normals==mesh.has_custom_normals,"跨面刀切会改变原始网格属性，未保存")
        delta=(len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))
        k.need(delta==route.predicted and tuple(f.material_index for f in mesh.polygons)==planned_materials,
               "原生结果的网格数量或材质索引与预期不符")
        for i,(edge,faces) in enumerate(zip(reply["edges"],reply["faces"],strict=True)):
            a,b=reply["vertices"][i:i+2]
            k.need(set(mesh.edges[edge].vertices)=={a,b} and
                   all(sum(mesh.loops[i].edge_index==edge for i in mesh.polygons[f].loop_indices)==1
                       for f in faces),"新切边与保存网格的原始面域不符")
        return reply
    finally:
        bm.free()
