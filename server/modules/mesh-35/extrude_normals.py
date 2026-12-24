"""Bounded Blender-native region extrude plus native local BMesh translation.

The background shrink/fatten macro can produce coincident vertices. Refuse
broader geometry and derive the exact unit selected-face normal on the
original cuboid instead, translating only the actual native cap vertices.
"""
import math
import bpy
import bmesh
from mathutils import Vector
from individual_extrude import (individual_scope, read_topology, read_metadata, _scale, _quad, _cycle,
                                capture_attrs, roles, restore_roles, material_state, has_hidden,
                                MAX_PROJECT_MATERIALS, SHARED_UV_SELECTION_53, _check_attrs)
LABEL="沿法线挤出"
def need(ok,message):
    if not ok:raise ValueError(LABEL+"："+message)
def translate_error(e):return str(e).replace("独立面挤出",LABEL)
def source(obj):
    mesh=obj.data;t=read_topology(mesh)
    co,edges,faces,loops,refs=t
    need((len(co),len(edges),len(faces))==(8,12,6) and len(set(co))==8 and all(len(r)==2 for r in refs),
         "首版仅支持闭合凸长方体六面壳体")
    points,eps=_scale(co)
    normals=[_quad(points,f,eps) for f in faces]
    need(all(n is not None for n in normals),"原始六面必须严格凸和平面")
    # Every face supports the whole solid; exactly four points on each
    # supporting plane. Every pair of planes is perpendicular or opposite.
    for i,f in enumerate(faces):
        n=normals[i];a=points[f[0]]
        need(all((points[j]-a).dot(n)<-eps for j in range(8) if j not in f),
             "原始壳体必须向外、严格凸")
        need(sum(abs(n.dot(m)+1)<1e-5 for m in normals)==1 and
             sum(abs(n.dot(m))<1e-5 for m in normals)==4, "六面必须为相互正交的长方体")
    return t,points,eps,normals
def extrude_normals_block(obj,*,editable,selectable,limit,preview=False):
    block=individual_scope(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    if block:return translate_error(block)
    try:source(obj)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,IndexError) as e:
        return translate_error(e) if isinstance(e,ValueError) else LABEL+"：无法核验原始壳体"
    return None
def native(obj,ids,moves,points,eps):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    selected=tuple(context.selected_objects);active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode);ok=False
    try:
        for o in selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"} and tuple(context.objects_in_mode)==(obj,),"无法隔离原生编辑网格")
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.ensure_lookup_table()
            for e in seq:e.select=False
        bm.select_history.clear()
        for i in ids:bm.faces[i].select_set(True)
        bm.faces.active=bm.faces[ids[-1]];bm.select_history.add(bm.faces[ids[-1]])
        bm.select_flush_mode();bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.extrude_region('EXEC_DEFAULT',use_normal_flip=False,use_dissolve_ortho_edges=False,mirror=False)=={"FINISHED"},
             "Blender 未完成原生区域挤出")
        bm=bmesh.from_edit_mesh(obj.data);selected_caps=[v for v in bm.verts if v.select]
        need(len(selected_caps)==len(moves),"原生挤出点数不匹配")
        translated=set()
        for v in selected_caps:
            matching=[i for i in moves if (points[i]-v.co).length<=eps]
            need(len(matching)==1 and matching[0] not in translated,"无法核验原生重复帽点")
            i=matching[0];translated.add(i)
            # Genuine Blender BMesh translation on the generated vertex.
            bmesh.ops.translate(bm,verts=[v],vec=moves[i])
        need(translated==set(moves),"原生帽点映射不全")
        bm.normal_update();need(all(e.is_manifold and e.is_contiguous for e in bm.edges),"原生结果未闭合")
        need(bm.calc_volume(signed=True)>0,"原生挤出体积异常")
        bmesh.update_edit_mesh(obj.data,loop_triangles=True,destructive=True);ok=True
    finally:
        try:
            if obj.mode=="EDIT":need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"无法退出原生编辑模式")
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in context.selected_objects:o.select_set(False)
            for o in selected:o.select_set(True)
            layer.objects.active=active
def apply_extrude_normals(obj,data,*,editable,selectable,limit):
    try:return _apply(obj,data,editable=editable,selectable=selectable,limit=limit)
    except ValueError as e:raise ValueError(translate_error(e)) from e
def _apply(obj,data,*,editable,selectable,limit):
    reason=extrude_normals_block(obj,editable=editable,selectable=selectable,limit=limit)
    if reason:raise ValueError(reason)
    need(type(data) is dict and set(data)=={"mode","ids","distance"} and data["mode"]=="f","参数无效")
    ids,distance=data["ids"],data["distance"]
    need(type(ids)is list and len(ids)==2 and all(type(i)is int and 0<=i<6 for i in ids) and len(set(ids))==2 and
         type(distance)in(int,float) and 0<distance<=1000 and math.isfinite(distance),
         "仅支持两个相邻面与有限正距离")
    ids=sorted(ids);chosen=set(ids);mesh=obj.data
    topo,points,eps,normals=source(obj);co,edges,faces,loops,refs=topo
    shared=set(loops[ids[0]])&set(loops[ids[1]])
    need(len(shared)==1,"所选两面必须共享一条边")
    minedge=min((points[a]-points[b]).length for a,b in edges)
    need(16*eps<distance<=minedge/4,"距离须大于精度下限且不超过最短边四分之一")
    need(limit>=24,"编辑预算不足")
    used=set(faces[ids[0]])|set(faces[ids[1]])
    moves={i:sum((normals[f]for f in ids if i in faces[f]),Vector((0,0,0))).normalized()*distance for i in used}
    need(all(abs(c)<=10000 for i,v in moves.items() for c in points[i]+v),"目标坐标超限")
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj} and len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,
         "需要独占网格，无外部引用")
    users={m:m.users for m in bpy.data.materials}
    need(all(not obj.user_of_id(m)for m in users),"不支持对象潜在材质引用")
    oldattrs,oldroles,oldmat,metadata=capture_attrs(mesh),roles(mesh),material_state(obj),read_metadata(mesh)
    starts=[p.loop_start for p in mesh.polygons]
    selected=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    native(obj,ids,moves,points,eps)
    need(obj.data==mesh and tuple(bpy.context.selected_objects)==selected and bpy.context.view_layer.objects.active==active,
         "对象范围发生改变")
    nc,ne,nf,nle,nrefs=read_topology(mesh);np=[Vector(v)for v in nc]
    need((len(nc),len(ne),len(nf))==(14,24,12) and len(set(nc))==14 and all(len(r)==2 for r in nrefs),
         "新拓扑不是预期的单一闭合壳体")
    lookup={c:i for i,c in enumerate(nc)}
    need(all(c in lookup for c in co),"原始顶点改变")
    vm={i:lookup[c] for i,c in enumerate(co)}
    new=set(range(14))-set(vm.values());vp={}
    for i,v in moves.items():
        hits=[j for j in new if (np[j]-points[i]-v).length<=eps]
        need(len(hits)==1,"原生帽点沿选面平均法线位移异常")
        vp[i]=hits[0]
    need(set(vp.values())==new,"帽点映射不完整")
    el={frozenset(e):i for i,e in enumerate(ne)};fl={_cycle(f):i for i,f in enumerate(nf)}
    def eid(a,b):
        q=el.get(frozenset((a,b)));need(q is not None,"缺失原生边");return q
    def fid(f):
        q=fl.get(_cycle(f));need(q is not None,"原生面连接或绕向不符");return q
    def lid(j,v):return mesh.polygons[j].loop_start+nf[j].index(v)
    em={};fm={};lm={}
    caps=set();sides=set();capedges=set();rails=set()
    copies={d:[]for d in ("POINT","EDGE","FACE","CORNER")}
    meta=read_metadata(mesh)
    copies["POINT"].extend(vp.items())
    for k,(a,b) in enumerate(edges):
        if k in shared:
            j=eid(vp[a],vp[b]);capedges.add(j)
        else:j=eid(vm[a],vm[b])
        em[k]=j
        need(meta[1][j]==metadata[1][k],"原边标记改变")
    for i,f in enumerate(faces):
        mv=vp if i in chosen else vm;j=fid([mv[v]for v in f]);fm[i]=j
        need(meta[2][j]==metadata[2][i],"原面材质或着色改变")
        for k,v in enumerate(f):lm[starts[i]+k]=lid(j,mv[v])
        if i not in chosen:continue
        caps.add(j)
        for k,v in enumerate(f):
            w=f[(k+1)%4];edge_i=loops[i][k];newedge=eid(vp[v],vp[w]);capedges.add(newedge)
            if edge_i in shared:continue
            copies["EDGE"].append((edge_i,newedge))
            rails.add(eid(vm[v],vp[v]));rails.add(eid(vm[w],vp[w]))
            s=fid([vm[v],vm[w],vp[w],vp[v]])
            # Blender's connected region extrude copies side attributes
            # from the remaining face adjoining each boundary edge.
            neighbor=next(row[0] for row in refs[edge_i] if row[0]!=i)
            sides.add(s);copies["FACE"].append((neighbor,s))
            need(meta[2][s]==metadata[2][neighbor],"侧壁未复制相邻保留面材质")
            for old,new_v in [(v,vm[v]),(w,vm[w]),(w,vp[w]),(v,vp[v])]:
                copies["CORNER"].append((starts[neighbor]+faces[neighbor].index(old),lid(s,new_v)))
    need(len(caps)==2 and len(sides)==6 and len(set(fm.values())|sides)==12 and
         len(capedges)==7 and len(rails)==6 and len(set(em.values())|capedges|rails)==24,
         "边面映射未完整覆盖原生结果")
    mesh.calc_loop_triangles()
    for triangle in mesh.loop_triangles:
        a,b,c=[np[i]for i in triangle.vertices]
        need((b-a).cross(c-a).length>eps*eps,"原生三角剖分退化")
    need(material_state(obj)==oldmat and {m:m.users for m in bpy.data.materials}==users and not has_hidden(mesh) and not mesh.has_custom_normals,
         "材质引用或原生属性状态改变")
    if bpy.app.version==(5,3,1):
        current=capture_attrs(mesh)
        synthesized=set(current)&set(SHARED_UV_SELECTION_53)-set(oldattrs)
        if synthesized:
            need(not (set(oldattrs)&set(SHARED_UV_SELECTION_53)) and
                 len(mesh.uv_layers)>0 and
                 all(key in current and current[key][:2]==shape and not any(current[key][2])
                     for key,shape in SHARED_UV_SELECTION_53.items()),
                 "新增了非预期共享 UV 选择属性")
    _check_attrs(mesh,oldattrs,{"POINT":vm,"EDGE":em,"FACE":fm,"CORNER":lm},copies)
    restore_roles(mesh,oldroles)
    need({v.index for v in mesh.vertices if v.select}==new and {e.index for e in mesh.edges if e.select}==capedges and
         {f.index for f in mesh.polygons if f.select}==caps,"原生选择不是仅选帽面")
    return {"sourceFaces":ids,"distance":distance,"faces":sorted(caps),"vertices":sorted(new),"edges":sorted(capedges),"sideFaces":sorted(sides)}
