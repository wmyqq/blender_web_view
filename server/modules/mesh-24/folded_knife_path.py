"""Bounded native multi-plane Knife.

The browser must prove a single visible screen chord; this validates only
ordered, forward raw BMesh segments through the proposed chain, each planar.
"""
import bmesh
from math import dist,sqrt

from knife_path import k, PathPlan, face_section, execute

# Conservative initial subset. Acutely bent folds and physical backtracking
# stay out even if some special camera can project them as a straight line.
MIN_ADJACENT_NORMAL_DOT=.5
MIN_SEGMENT_PROGRESS_DOT=2e-6


def unit(p):
    length=sqrt(k.dot(p,p))
    k.need(length>0,"切线长度无效")
    return k.scale(p,1/length)


def validate_folded(bm,faces,points,*,limit=30000):
    for sequence in (bm.verts,bm.edges,bm.faces):
        sequence.ensure_lookup_table();sequence.index_update()
    k.need(type(faces) is list and 2<=len(faces)<=8 and
           all(type(i) is int and 0<=i<len(bm.faces) for i in faces) and
           len(set(faces))==len(faces),"需要 2–8 个连续、互异的原始面")
    k.need(type(points) is list and len(points)==len(faces)+1,
           "需要首尾切点及每条原始共享边的一个切点")
    ordered=[bm.faces[i] for i in faces];chosen=set(ordered)
    frames=[]
    for f in ordered:
        k.need(not f.hide and not any(v.hide for v in f.verts) and not any(e.hide for e in f.edges),
               "路径包含隐藏面或边界元素")
        frames.append(k.convex_projection(f,strict=len(f.verts)>3))
    # Do not allow an arbitrary polyline on the fully coplanar subset of
    # Knife. Its older two-endpoint request is the correct native contract.
    points3=[k.point(v) for f in ordered for v in f.verts]
    plane_origin=points3[0]
    diameter=max(dist(p,plane_origin) for p in points3)
    normal=frames[0][1]
    coplanar=(all(k.dot(frame[1],normal)>1-2e-7 for frame in frames) and
              all(abs(k.dot(k.sub(p,plane_origin),normal))<=diameter*2e-6 for p in points3))
    k.need(not coplanar,"共面路径请使用原有的跨面直线刀切")
    for f,g in zip(frames,frames[1:]):
        k.need(k.dot(f[1],g[1])>=MIN_ADJACENT_NORMAL_DOT-2e-7,
               "相邻面折角超过 60° 或方向不一致")
    a,b=k.endpoint(bm,ordered[0],points[0]),k.endpoint(bm,ordered[-1],points[-1])
    for p,first in ((a,ordered[0]),(b,ordered[-1])):
        if p.edge is not None:
            k.need(set(p.edge.link_faces)&chosen=={first},"首尾只能落在路径外边界")
        else:
            k.need(all(p.vert not in f.verts for f in ordered if f!=first),
                   "首尾顶点必须属于一个路径面，不能借顶点跨面")
    interior=[]
    for i,(f,g) in enumerate(zip(ordered,ordered[1:])):
        raw=points[i+1]
        k.need(type(raw) is dict and set(raw)=={"e","from","t"},
               "内部切点必须位于共享边内部，不能穿过原始顶点")
        pair=set(f.edges)&set(g.edges)
        k.need(len(pair)==1,"连续面必须恰好共享一条原始边")
        edge=next(iter(pair))
        k.need(set(edge.link_faces)=={f,g} and edge.is_contiguous,
               "共享边需要正向连续的两邻面")
        p=k.endpoint(bm,f,raw)
        k.need(p.edge==edge,"内部切点不是连续两面的原始共享边")
        interior.append(p)
    pins=[a,*interior,b]
    split=[p for p in pins if p.edge is not None]
    k.need(len({p.edge for p in split})==len(split),"不能重复分割同一原始边")
    external=[q for p in (a,b) if p.edge is not None for q in p.edge.link_faces if q not in chosen]
    k.need(len(set(external))==len(external),"两端不能共同改变同一个路径外邻面")
    sections=tuple(face_section(f,p,q,frame) for f,p,q,frame in zip(ordered,pins,pins[1:],frames))
    whole=unit(k.sub(b.position,a.position))
    dirs=[unit(k.sub(q.position,p.position)) for p,q in zip(pins,pins[1:])]
    k.need(all(k.dot(d,whole)>MIN_SEGMENT_PROGRESS_DOT for d in dirs),
           "切段沿首尾空间方向折返或无正向进展")
    k.need(all(k.dot(d,e)>MIN_SEGMENT_PROGRESS_DOT for d,e in zip(dirs,dirs[1:])),
           "相邻切段发生折返或正交转角")
    n=len(sections);add=len(split)
    predicted=(len(bm.verts)+add,len(bm.edges)+add+n,len(bm.faces)+n,
        sum(len(f.verts) for f in bm.faces)+2*n+sum(len(p.edge.link_faces) for p in split))
    k.need(max(predicted[:3])<=limit and predicted[3]<=4*limit,"路径切割超出网格上限")
    # Local edge verification should scale with the target spans, not an
    # unbounded global scene coordinate. Native proof checks actual edge
    # midpoint against the planned one and local area independently.
    tol=max(frame[3] for frame in frames)*2e-6
    return PathPlan(sections,(a,b),tuple(pins),predicted,tol)


def apply_knife_folded_path_request(obj,data,*,editable,selectable,limit):
    """Native commit candidate; enclosing worker/server own archive publication."""
    block=k.knife_block(obj,editable=editable,selectable=selectable,limit=limit)
    k.need(block is None,block)
    k.need(type(data) is dict and set(data)=={"faces","points"},"折面刀切参数无效")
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
        route=validate_folded(bm,data["faces"],data["points"],limit=limit)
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
             and custom_normals==mesh.has_custom_normals,"折面刀切会改变原始网格属性，未保存")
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
