"""Blender Edit Mode Solidify (not modifier), strict coplanar convex disc."""
import math
from collections import defaultdict
import bpy,bmesh
from mathutils import Vector
# Shared native data-proof utilities, loaded by worker before this module.
from individual_extrude import (local_id, attribute_schema, has_hidden, material_state,
    capture_attrs, roles, restore_roles, read_topology, read_metadata, _check_attrs, _cycle, _scale, SHARED_UV_SELECTION_53)

def need(ok,why):
    if not ok:raise ValueError("面实体化："+str(why))

def area(points,normal):
    origin=points[0]
    return .5*sum((a-origin).cross(b-origin).dot(normal) for a,b in zip(points,points[1:]+points[:1]))

def disc(mesh):
    t=read_topology(mesh);coords,edges,faces,loops,refs=t
    need(1<=len(faces)<=8 and 3<=len(coords)<=64 and len(edges)<=96,"需要1–8个完整开放小面")
    need(len(set(coords))==len(coords),"原网格含重合点")
    points,eps=_scale(coords)
    need(len(coords)-len(edges)+len(faces)==1 and all(1<=len(r)<=2 for r in refs)
         and {v for f in faces for v in f}==set(range(len(coords))),"需要无松散几何的拓扑圆盘")
    normal=mesh.polygons[0].normal.copy()
    need(abs(normal.length-1)<1e-5,"原始面法线无效")
    need(all(abs((p-points[0]).dot(normal))<=eps for p in points),"仅支持共平面面组")
    vertex_count=len(coords)
    need(all((points[a]-points[b]).length>eps for a in range(vertex_count) for b in range(a)),"原始点过近")
    areas=[]
    for i,f in enumerate(faces):
        need(3<=len(f)<=8 and (mesh.polygons[i].normal-normal).length<=1e-5,"面须3–8边、方向一致")
        q=[points[v]for v in f]
        for j,a in enumerate(q):
            k=(j+1)%len(q);e=q[k]-a
            need(e.length>eps and all((p-a).dot(normal.cross(e.normalized()))>eps
                 for l,p in enumerate(q)if l not in (j,k)),"原始面非严格凸或退化")
        areas.append(area(q,normal))
    # Convex SAT: a strict interior overlap has no separating edge axis.
    for i,f in enumerate(faces):
        for g in faces[i+1:]:
            p=[points[v]for v in f];q=[points[v]for v in g]
            def separates(poly):
                for a,b in zip(poly,poly[1:]+poly[:1]):
                    axis=normal.cross((b-a).normalized())
                    aa=[(v-a).dot(axis)for v in p];bb=[(v-a).dot(axis)for v in q]
                    if min(max(aa),max(bb))-max(min(aa),min(bb))<=eps:return True
                return False
            need(separates(p)or separates(q),"不同面内部重叠")
    border={};boundary_edges={}
    for e,r in enumerate(refs):
        if len(r)==1:
            i,a,b=r[0]
            need(a not in border,"边界分叉")
            border[a]=b;boundary_edges[(a,b)]=(e,i)
    need(3<=len(border)<=64 and set(border)==set(border.values()),"非单一闭合边界")
    start=min(border);ring=[start];nextv=border[start]
    while nextv!=start:
        need(nextv not in ring,"边界不是简单闭合环")
        ring.append(nextv);nextv=border[nextv]
    need(len(ring)==len(border),"边界多个环")
    # Confirm full face edge-connected component independently of Euler.
    nbr=defaultdict(set)
    for r in refs:
        if len(r)==2:
            a,b=r[0][0],r[1][0];nbr[a].add(b);nbr[b].add(a)
    seen={0};stack=[0]
    while stack:
        for i in nbr[stack.pop()]-seen:seen.add(i);stack.append(i)
    need(len(seen)==len(faces),"面组不相连")
    rp=[points[v]for v in ring]
    for a,b in zip(rp,rp[1:]+rp[:1]):
        axis=normal.cross((b-a).normalized())
        need(all((p-a).dot(axis)>=-eps for p in points),"整个外边界不凸")
    total=area(rp,normal)
    need(total>eps*eps and abs(total-sum(areas))<=eps*sum((b-a).length for a,b in zip(rp,rp[1:]+rp[:1])),"圆盘铺面面积不符")
    return t,points,eps,normal,boundary_edges,total

def scope(obj,editable,selectable,preview):
    need(not preview and obj and obj.type=="MESH" and obj.mode=="OBJECT"and bpy.context.mode=="OBJECT","需要原始网格")
    mesh=obj.data
    need(local_id(obj)and local_id(mesh)and editable(obj)and selectable and obj.visible_get()and not obj.hide_select,
         "需要可见可选、独占本地原始网格")
    need(not obj.animation_data and not mesh.animation_data and not mesh.shape_keys and not obj.modifiers and not obj.parent
         and not obj.constraints and not obj.vertex_groups and not mesh.skin_vertices and not mesh.has_custom_normals,
         "不支持修改器、约束、父级、动画、形态键、蒙皮、顶点组或自定义角法线")
    need(not has_hidden(mesh),"不支持隐藏元素")
    tools=bpy.context.scene.tool_settings
    need(not tools.use_mesh_automerge and not tools.use_mesh_automerge_and_split and not any(getattr(mesh,"use_mirror_"+a,False) for a in ("x","y","z","topology")),"关闭编辑对称及自动合并")
    need(len(mesh.vertices)<=64 and len(mesh.edges)<=96 and 1<=len(mesh.polygons)<=8 and len(mesh.loops)<=64,"源网格超限")
    need(all(math.isfinite(c)for row in obj.matrix_world for c in row)and obj.matrix_world.to_3x3().determinant()>1e-10,"物体变换无效或反射")
    attribute_schema(mesh);material_state(obj)

def solidify_block(obj,*,editable,selectable,limit,preview=False):
    try:
        scope(obj,editable,selectable,preview);disc(obj.data)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError)as error:
        return str(error)if isinstance(error,ValueError)else"无法核查面实体化"
    return None

def native(obj,thickness):
    c=bpy.context;layer=c.view_layer;tools=c.scene.tool_settings;old_active=layer.objects.active
    old_selected=tuple(c.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    try:
        for o in c.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"} and tuple(c.objects_in_mode)==(obj,),"未能隔离原生编辑对象")
        bpy.ops.mesh.select_all(action="SELECT")
        need(bpy.ops.mesh.solidify(thickness=thickness)=={"FINISHED"},"Blender 未完成原生面实体化")
    finally:
        if obj.mode=="EDIT":need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"未退出原生编辑模式")
        tools.mesh_select_mode=old_mode
        for o in c.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active

def apply_solidify(obj,data,*,editable,selectable,limit):
    scope(obj,editable,selectable,False)
    mesh=obj.data
    need(type(data)is dict and set(data)=={"mode","ids","thickness"}and data["mode"]=="f","参数无效")
    ids=data["ids"];thickness=data["thickness"]
    need(type(ids)is list and all(type(i)is int for i in ids) and sorted(ids)==list(range(len(mesh.polygons))),"须选择全部面")
    t,points,eps,normal,boundary,total=disc(mesh)
    coords,edges,faces,loops,refs=t
    minedge=min((points[a]-points[b]).length for a,b in edges)
    need(type(thickness)in (int,float)and math.isfinite(thickness)and eps*16<thickness<=min(1000,minedge/4),"厚度须为有限正值且不超过最短邻边1/4")
    moved=[p-normal*thickness for p in points]
    need(all(math.isfinite(c)and abs(c)<=10000 for p in moved for c in p),"新坐标超限")
    expected=(2*len(coords),2*len(edges)+len(boundary),2*len(faces)+len(boundary))
    need(max(expected)<=limit and bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"网格用户或预算无效")
    attrs=capture_attrs(mesh);oldroles=roles(mesh);oldmat=material_state(obj);meta=read_metadata(mesh)
    starts=[p.loop_start for p in mesh.polygons];obj_sel=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    native(obj,thickness)
    need(obj.data==mesh and tuple(bpy.context.selected_objects)==obj_sel and bpy.context.view_layer.objects.active==active,"原生对象范围变化")
    nc,ne,nf,nle,nrefs=read_topology(mesh);newmeta=read_metadata(mesh)
    need((len(nc),len(ne),len(nf))==expected and len(set(nc))==len(nc)and all(len(r)==2 for r in nrefs),"原生结果不是预期闭壳")
    lookup={p:i for i,p in enumerate(nc)}
    need(all(p in lookup for p in coords),"原始顶点未保留")
    v0={i:lookup[p]for i,p in enumerate(coords)}
    new=set(range(len(nc)))-set(v0.values());v1={}
    for i,want in enumerate(moved):
        match=[j for j in new if (Vector(nc[j])-want).length<=eps]
        need(len(match)==1,"新帽坐标与原生厚度不符");v1[i]=match[0]
    need(set(v1.values())==new,"新帽索引不唯一")
    el={frozenset(e):i for i,e in enumerate(ne)};fl={_cycle(f):i for i,f in enumerate(nf)}
    def eid(a,b):
        i=el.get(frozenset((a,b)));need(i is not None,"实际边连接不符");return i
    def fid(f):
        i=fl.get(_cycle(f));need(i is not None,"实际面绕向或连接不符");return i
    em={};fm={};lm={};caps=[];sides=[];copies={"POINT":list(v1.items()),"EDGE":[],"FACE":[],"CORNER":[]}
    for i,(a,b)in enumerate(edges):
        j=eid(v0[a],v0[b]);k=eid(v1[a],v1[b]);em[i]=j;copies["EDGE"].append((i,k))
        need(meta[1][i]==newmeta[1][j]==newmeta[1][k],"原始边或新帽边标记变化")
    for (a,b)in boundary:eid(v0[a],v1[a]);eid(v0[b],v1[b])
    def corner(old_face,old_vertex,new_face,new_vertex):
        return (starts[old_face]+faces[old_face].index(old_vertex),
                mesh.polygons[new_face].loop_start+nf[new_face].index(new_vertex))
    for i,f in enumerate(faces):
        j=fid([v0[v]for v in f]);k=fid([v1[v]for v in reversed(f)])
        fm[i]=j;caps.append(k);copies["FACE"].append((i,k))
        need(meta[2][i]==newmeta[2][j]==newmeta[2][k],"原帽或新帽材质着色变化")
        for v in f:
            a,b=corner(i,v,j,v0[v]);lm[a]=b
            copies["CORNER"].append(corner(i,v,k,v1[v]))
    for (a,b),(e,i)in boundary.items():
        j=fid([v0[b],v0[a],v1[a],v1[b]]);sides.append(j);copies["FACE"].append((i,j))
        need(meta[2][i]==newmeta[2][j],"侧壁材质着色未复制")
        for v in (a,b):
            copies["CORNER"].append(corner(i,v,j,v0[v]));copies["CORNER"].append(corner(i,v,j,v1[v]))
    need(len(set(fm.values())|set(caps)|set(sides))==len(nf),"面映射不完整")
    # Blender canonicalizes an explicit all-zero built-in material_index
    # layer to its implicit default. This is semantically identical and is
    # the only omission permitted; preserve all real custom attributes.
    if "material_index" in attrs and mesh.attributes.get("material_index") is None:
        domain,kind,values=attrs.pop("material_index")
        need(domain=="FACE" and kind=="INT"and all(v==0 for v in values)
             and all(p.material_index==0 for p in mesh.polygons),"材质索引属性丢失")
    if bpy.app.version==(5,3,1):
        current=capture_attrs(mesh)
        synthesized=(set(current)&set(SHARED_UV_SELECTION_53))-set(attrs)
        if synthesized:
            need(not (set(attrs)&set(SHARED_UV_SELECTION_53)) and
                 len(mesh.uv_layers)>0 and
                 all(key in current and current[key][:2]==shape and not any(current[key][2])
                     for key,shape in SHARED_UV_SELECTION_53.items()),
                 "新增了非预期共享 UV 选择属性")
    try:
        _check_attrs(mesh,attrs,{"POINT":v0,"EDGE":em,"FACE":fm,"CORNER":lm},copies)
    except ValueError as error:
        need(False,str(error).replace("独立面挤出",""))
    restore_roles(mesh,oldroles);need(material_state(obj)==oldmat,"材质槽角色变化")
    need(set(p.index for p in mesh.polygons if p.select)==set(caps)
         and {v.index for v in mesh.vertices if v.select}==new
         and {e.index for e in mesh.edges if e.select}=={j for _,j in copies["EDGE"]},
         "新帽选择与原生回执不符")
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        vol=bm.calc_volume(signed=True)
        need(all(e.is_manifold and e.is_contiguous for e in bm.edges)and abs(vol-total*thickness)<=max(1e-6,total*thickness*1e-5),"闭壳体积或绕向异常")
    finally:bm.free()
    return {"before":[len(coords),len(edges),len(faces)],"after":list(expected),"thickness":thickness,
            "faces":sorted(caps),"originalFaces":sorted(fm.values()),"sideFaces":sorted(sides),
            "vol":vol,"normal":list(normal),"sideUvCollapsed":bool(mesh.uv_layers)}
