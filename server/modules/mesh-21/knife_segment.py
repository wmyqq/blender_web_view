"""One strict convex source face, one visible boundary chord.

No viewport/modal Blender operators. Preview can run plan() on an isolated
BMesh; the caller owns revision and visual/depth validation and must serialize
only after apply_plan succeeds. Never invoke this against the live bpy mesh.
"""
from array import array
from dataclasses import dataclass
import math

import bmesh
import bpy

MAX_SIDES = 32
MIN_EDGE_FACTOR = 0.015


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def sub(a,b):
    return tuple(x-y for x,y in zip(a,b,strict=True))


def scale(a,t):
    return tuple(x*t for x in a)


def dot(a,b):
    return sum(x*y for x,y in zip(a,b,strict=True))


def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])


def mix(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b,strict=True))


def point(v):
    p=tuple(float(x) for x in v.co)
    need(all(math.isfinite(x) for x in p),"顶点坐标不可用")
    return p


@dataclass(frozen=True)
class Endpoint:
    vert: object
    edge: object | None
    factor: float
    position: tuple


@dataclass(frozen=True)
class KnifePlan:
    face: object
    endpoints: tuple
    predicted: tuple
    epsilon: float


def convex_projection(face, *, strict=True):
    verts=[point(v) for v in face.verts]
    need(4<=len(verts)<=MAX_SIDES if strict else 3<=len(verts)<=MAX_SIDES,
         "仅支持有界凸面")
    local=[sub(v,verts[0]) for v in verts]
    radius=max(math.sqrt(dot(x,x)) for x in local)
    need(radius>0,"面已退化")
    area_eps=radius*radius*2e-7
    ax,ay,az=zip(*(cross(a,b) for a,b in zip(local,local[1:]+local[:1])))
    n=(sum(ax),sum(ay),sum(az))
    length=math.sqrt(dot(n,n))
    need(length>area_eps,"面已退化")
    unit=scale(n,1/length)
    need(all(abs(dot(p,unit))<=radius*2e-6 for p in local),"目标及受影响面必须平面")
    boundary=[]
    # Boundary-halfspace test, not turn direction alone: a self-crossing
    # pentagram can keep the same local turn sign at every corner.
    for i,a in enumerate(verts):
        j=(i+1)%len(verts)
        direction=sub(verts[j],a)
        need(dot(direction,direction)>area_eps,"边界线段过短")
        for k,p in enumerate(verts):
            if k not in (i,j):
                d=dot(cross(direction,sub(p,a)),unit)
                need(d>area_eps if strict else d>=-area_eps,"仅支持凸、不自交的平面")
        boundary.append((a,direction))
    return boundary,unit,area_eps,radius


def endpoint(bm,face,row):
    need(isinstance(row,dict),"切点无效")
    def get(seq,k):
        n=row.get(k)
        need(type(n) is int and 0<=n<len(seq),"切点索引无效")
        return seq[n]
    if set(row)=={"v"}:
        v=get(bm.verts,"v")
        need(v in face.verts and not v.hide,"切点不是目标面可见顶点")
        return Endpoint(v,None,0.,point(v))
    need(set(row)=={"e","from","t"},"切点类型无效")
    edge=get(bm.edges,"e")
    v=get(bm.verts,"from")
    t=row["t"]
    need(type(t) in (float,int) and math.isfinite(t) and MIN_EDGE_FACTOR<=t<=1-MIN_EDGE_FACTOR,
         "边内切点太靠近端点，请吸附顶点")
    need(edge in face.edges and not edge.hide and v in edge.verts and
         all(not u.hide for u in edge.verts),"切点不是目标面可见边")
    need(1<=len(edge.link_faces)<=2 and all(not f.hide for f in edge.link_faces),
         "不能分割隐藏或非流形面的共用边")
    need(len(edge.link_faces)==1 or edge.is_contiguous,"相邻面方向不一致")
    for neighbor in edge.link_faces:
        if neighbor!=face:
            need(not any(v.hide for v in neighbor.verts) and not any(e.hide for e in neighbor.edges),
                 "不能分割含隐藏边或顶点的相邻面")
            convex_projection(neighbor,strict=False)
    return Endpoint(v,edge,float(t),mix(point(v),point(edge.other_vert(v)),t))


def plan(bm,face_index,rows,*,limit=30000):
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.ensure_lookup_table()
        seq.index_update()
    need(type(face_index) is int and 0<=face_index<len(bm.faces),"目标面已失效")
    f=bm.faces[face_index]
    need(not f.hide and not any(v.hide for v in f.verts) and not any(e.hide for e in f.edges),
         "目标面或它的边界已隐藏")
    need(isinstance(rows,(tuple,list)) and len(rows)==2,"需要同一面上的两个切点")
    boundary,unit,eps,radius=convex_projection(f)
    a,b=(endpoint(bm,f,row) for row in rows)
    diff=sub(a.position,b.position)
    need(dot(diff,diff)>eps,"两个切点重合或间距太小")
    need(a.edge is None or a.edge!=b.edge,"不能沿同一原始边切割")
    if a.edge is None and b.edge is None:
        need(bm.edges.get((a.vert,b.vert)) is None,"切边与已有边重合")
    if a.edge is not None and b.edge is not None:
        need(set(a.edge.link_faces)&set(b.edge.link_faces)=={f},"两种切点涉及重复相邻面")
    mid=mix(a.position,b.position,.5)
    need(all(dot(cross(edge,sub(mid,p)),unit)>eps for p,edge in boundary),
         "切线必须穿过目标面的内部")
    added=[e.edge for e in (a,b) if e.edge is not None]
    loops=sum(len(x.verts) for x in bm.faces)
    predicted=(len(bm.verts)+len(added),len(bm.edges)+len(added)+1,
               len(bm.faces)+1,loops+sum(len(e.link_faces) for e in added)+2)
    need(max(predicted[:3])<=limit and predicted[3]<=4*limit,"切割超出网格上限")
    return KnifePlan(f,(a,b),predicted,radius*2e-6)


def apply_plan(bm,p):
    edge_split={}
    for x in sorted((x for x in p.endpoints if x.edge is not None),key=lambda x:x.edge.index):
        _e,v=bmesh.utils.edge_split(x.edge,x.vert,x.factor)
        need(math.dist(v.co,x.position)<=p.epsilon,"切点不在预期位置")
        edge_split[x.edge]=v
    a,b=(edge_split[x.edge] if x.edge is not None else x.vert for x in p.endpoints)
    f=p.face
    need(a in f.verts and b in f.verts and bm.edges.get((a,b)) is None,"切割端点已失效")
    material,smooth=f.material_index,f.smooth
    e=bm.edges.new((a,b))
    children=bmesh.utils.face_split_edgenet(f,(e,))
    need(len(children)==2 and set(e.link_faces)==set(children),
         "未创建两个面共用的切边")
    f,f2=children
    need(f.material_index==f2.material_index==material and f.smooth==f2.smooth==smooth,
         "新面的材质或平滑属性不一致")
    counts=(len(bm.verts),len(bm.edges),len(bm.faces),sum(len(f.verts) for f in bm.faces))
    need(counts==p.predicted and min(f.calc_area(),f2.calc_area())>0,"切割结果拓扑异常")
    bm.normal_update()
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.index_update()
        seq.ensure_lookup_table()
    return f,f2,e


def raw_material_block(obj, mesh):
    slot_count=len(mesh.materials)
    if len(obj.material_slots)!=slot_count:
        return "对象与原始网格的材质槽数量不一致，不能刀切"
    attr=mesh.attributes.get("material_index")
    if attr is None:
        return None
    if attr.domain!="FACE" or attr.data_type!="INT" or len(attr.data)!=len(mesh.polygons):
        return "原始面材质索引格式无效，不能刀切"
    raw=array("i",[0])*len(mesh.polygons)
    attr.data.foreach_get("value",raw)
    # BMFace.mat_nr is a signed short. A malformed FACE INT can silently
    # truncate on from_mesh/to_mesh even on faces this cut does not touch.
    upper=min(max(1,slot_count),32768)
    if any(i<0 or i>=upper for i in raw):
        return "原始面材质索引超出可写范围，不能刀切"
    return None


# Native Blender 5.3.1's shared UV flags are built-in BMesh header data
# rather than generic CustomData. Input conversion reads only a complete
# typed trio. The Knife family's existing schema-subset proof does not
# prove nonempty flag propagation through edge/face splits.
SHARED_UV_53={".uv_select_vert":("CORNER","BOOLEAN"),
              ".uv_select_edge":("CORNER","BOOLEAN"),
              ".uv_select_face":("FACE","BOOLEAN")}


def knife_shared_uv53(mesh,*,after=False):
    if bpy.app.version!=(5,3,1):return
    present={name for name in SHARED_UV_53 if mesh.attributes.get(name) is not None}
    need(present in (set(),set(SHARED_UV_53)) and (not present or bool(mesh.uv_layers)),
         "刀切不支持部分或无 UV 的原生共享选择属性")
    if after:
        need(present==(set(SHARED_UV_53)if mesh.uv_layers else set()),
             "原生刀切共享 UV 选择属性结构异常，未保存")
    lengths={"CORNER":len(mesh.loops),"FACE":len(mesh.polygons)}
    for name,(domain,kind) in SHARED_UV_53.items():
        if name not in present:continue
        a=mesh.attributes[name]
        need((a.domain,a.data_type)==(domain,kind) and len(a.data)==lengths[domain],
             "刀切原生共享 UV 选择属性类型、域或长度不符")
        need(all(row.value is False for row in a.data),
             "刀切暂不支持非空共享 UV 选择，未写入")


def knife_block(obj, *, editable, selectable, limit, preview=False):
    """Cheap scope for snapshot hints and actual worker enforcement."""
    if preview:
        return "预览帧不可刀切"
    # Mesh overrides can be directly editable under RNA with library=None;
    # their generated topology may still be replaced from the reference on
    # the next Blender load. Refuse both ID owners before material lookup or
    # any BMesh conversion; the global editable() predicate alone is weaker.
    if obj is None or obj.type != "MESH" or obj.data is None:
        return "刀切只支持本地可写原始对象与网格"
    mesh=obj.data
    if any(value.library is not None or value.override_library is not None
           or value.is_evaluated or value.is_runtime_data or value.is_missing
           or not value.is_editable for value in (obj,mesh)):
        return "刀切只支持本地可写原始对象与网格，不支持链接、库覆写或评估数据"
    if (not editable(obj) or not selectable or obj.hide_select or not obj.visible_get()
            or obj.mode != "OBJECT" or obj.data.is_editmode):
        return "刀切只支持可选、可见、独立的原始网格"
    if obj.animation_data is not None or obj.data.animation_data is not None:
        return "带动画数据的原始网格暂不支持刀切"
    if any(m.show_viewport for m in obj.modifiers):
        return "刀切暂不支持启用视口修改器的网格"
    matrix=obj.matrix_world
    if not all(math.isfinite(value) for row in matrix for value in row):
        return "刀切要求有限的正向对象变换"
    det=matrix.to_3x3().determinant()
    if not math.isfinite(det) or det <= 1e-10:
        return "刀切要求可逆、无镜像翻转的对象变换"
    mesh=obj.data
    # Keeping the custom-normal layer/flag is insufficient: the altered
    # smooth fan may decode old wedges in a different normal space.
    if mesh.has_custom_normals:
        return "首版刀切暂不支持包含自定义角法线的网格"
    if max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))>limit or len(mesh.loops)>4*limit:
        return "原始网格超过刀切编辑上限"
    try:
        knife_shared_uv53(mesh)
    except ValueError as error:
        return str(error)
    return raw_material_block(obj,mesh)


def attribute_focus(mesh):
    attr=mesh.attributes.active
    return attr.name if attr is not None else None


def color_focus(mesh):
    colors=mesh.color_attributes
    active=colors.active_color
    render_index=colors.render_color_index
    return (active.name if active is not None else None,
            colors[render_index].name if 0<=render_index<len(colors) else None,
            colors.default_color_name)


def restore_focus(mesh, active_name, color_names):
    # Native mesh conversion may remove old selection flag layers or move
    # their relative indices. Authored identity is the stable name, not index.
    if attribute_focus(mesh)!=active_name:
        attr=mesh.attributes.get(active_name) if active_name is not None else None
        need(active_name is None or attr is not None,"刀切无法恢复活动网格属性，未保存")
        mesh.attributes.active=attr
    colors=mesh.color_attributes
    old_active,old_render,old_default=color_names
    cactive,crender,cdefault=color_focus(mesh)
    if cactive!=old_active:
        attr=colors.get(old_active) if old_active is not None else None
        need(old_active is None or attr is not None,"刀切无法恢复活动颜色属性，未保存")
        colors.active_color=attr
    if crender!=old_render:
        idx=colors.find(old_render) if old_render is not None else -1
        need(old_render is None or idx>=0,"刀切无法恢复渲染颜色属性，未保存")
        colors.render_color_index=idx
    if cdefault!=old_default:
        colors.default_color_name=old_default
    need(attribute_focus(mesh)==active_name and color_focus(mesh)==color_names,
         "刀切无法保留原有活动或渲染网格属性，未保存")


def apply_knife_request(obj, data, *, editable, selectable, limit):
    """Build and verify topology in isolation; caller owns archive transaction."""
    block=knife_block(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    need(isinstance(data,dict) and set(data)=={"face","points"},"刀切参数无效")
    mesh=obj.data
    names=lambda:{(a.name,a.domain,a.data_type) for a in mesh.attributes if
                  a.name not in {".select_vert",".select_edge",".select_poly"}}
    uv_roles=lambda:(mesh.uv_layers.active_index,tuple((l.name,l.active_render,l.active_clone)
                                                       for l in mesh.uv_layers))
    attrs,roles,materials,has_normals=names(),uv_roles(),tuple(mesh.materials),mesh.has_custom_normals
    active_name,color_names=attribute_focus(mesh),color_focus(mesh)
    bm=bmesh.new(use_operators=False)
    try:
        bm.from_mesh(mesh)
        p=plan(bm,data["face"],data["points"],limit=limit)
        f1,f2,cut=apply_plan(bm,p)
        bm.select_history.clear()
        for sequence in (bm.faces,bm.edges,bm.verts):
            for element in sequence:
                if element.select:element.select_set(False)
        bm.select_mode={"EDGE"}
        cut.select_set(True)
        bm.select_flush_mode()
        bm.select_history.add(cut)
        bm.faces.active=None
        reply={"edge":cut.index,"vertices":[v.index for v in cut.verts],"faces":sorted([f1.index,f2.index])}
        bm.to_mesh(mesh)
        mesh.update()
        knife_shared_uv53(mesh,after=True)
        restore_focus(mesh,active_name,color_names)
        need(attrs<=names() and roles==uv_roles() and materials==tuple(mesh.materials)
             and has_normals==mesh.has_custom_normals,"刀切会改变原始网格属性，未保存")
        a,b=reply["vertices"]
        need(set(mesh.edges[reply["edge"]].vertices)=={a,b} and all({a,b}<=set(mesh.polygons[i].vertices)
             for i in reply["faces"]),"新切边索引与原生网格不符")
        return reply
    finally:
        bm.free()
