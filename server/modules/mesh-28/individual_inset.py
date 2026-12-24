"""Native Blender Individual Inset, bounded to isolated quads or a simple adjacent quad pair.

Geometry is created only by bpy.ops.mesh.inset. Reindex-safe validation below
proves the native result still partitions each original quad before archive save.
"""
import math

import bmesh
import bpy
from mathutils import Vector

# Shared isolated-face source proofs and generic mesh attribute readers. This
# operation does not depend on, or apply, the extrusion algorithm.
from individual_extrude import (
    BUILTIN_NEW, MAX_PROJECT_MATERIALS, SHARED_UV_SELECTION_53,
    _bounds, _cycle, _quad, _separate, _scale, _isolated, capture_attrs,
    has_hidden, individual_scope, material_state, read_metadata, read_topology,
    restore_roles, roles,
)


LABEL = "独立面内插"
SELECTION_MODE = (False, False, True)
INTERNAL_TOPOLOGY = {"position", ".corner_edge", ".corner_vert", ".edge_verts"}


def need(ok, reason):
    if not ok:
        raise ValueError(LABEL + "：" + reason)


def _message(error):
    return str(error).replace("独立面挤出", LABEL)


def _scope(obj, *, editable, selectable, limit, preview=False):
    reason = individual_scope(obj, editable=editable, selectable=selectable, limit=limit, preview=preview, minimum=(6,7))
    return reason.replace("独立面挤出", LABEL) if reason else None


def individual_inset_block(obj, *, editable, selectable, limit, preview=False):
    reason = _scope(obj, editable=editable, selectable=selectable, limit=limit, preview=preview)
    if reason:
        return reason
    try:
        _inset_source(obj.data)
    except (TypeError, ValueError, RuntimeError, ReferenceError, OverflowError, IndexError) as e:
        return _message(e) if isinstance(e, ValueError) else LABEL + "：无法核查原始网格"
    return None


def _strip(topo, points, eps):
    """Only the complete simple 2–3 quad strip, no loose or attached geometry."""
    coords,edges,faces,loops,refs=topo
    n=len(faces)
    if n not in (2,3) or len(coords)!=2*n+2 or len(edges)!=3*n+1:
        return None
    normals={i:_quad(points,f,eps) for i,f in enumerate(faces)}
    if any(v is None for v in normals.values()) or any(v.dot(normals[0])<.99999 for v in normals.values()):
        return None
    origin=points[faces[0][0]]
    if any(abs((v-origin).dot(normals[0]))>eps for v in points):
        return None
    if any(len(r) not in (1,2) for r in refs) or set(v for f in faces for v in f)!=set(range(len(coords))):
        return None
    pairs=set()
    for a in range(n):
        for b in range(a+1,n):
            fa,fb=faces[a],faces[b]
            shared=set(fa)&set(fb)
            edge_ids=set(loops[a])&set(loops[b])
            if not shared:
                if not _separate(_bounds([points[i] for i in fa]),_bounds([points[i] for i in fb]),eps):
                    return None
                continue
            if len(shared)!=2 or len(edge_ids)!=1:
                return None
            e=next(iter(edge_ids))
            if set(edges[e])!=shared or len(refs[e])!=2:
                return None
            # Both convex faces must lie strictly on opposite sides of the
            # same oriented shared edge. No partial overlap or same winding.
            k=loops[a].index(e)
            u,v=fa[k],fa[(k+1)%4]
            j=loops[b].index(e)
            if (fb[j],fb[(j+1)%4])!=(v,u):
                return None
            inward=normals[a].cross((points[v]-points[u]).normalized())
            if any((points[w]-points[u]).dot(inward)>=-eps for w in fb if w not in shared):
                return None
            pairs.add((a,b))
    return (normals,pairs) if len(pairs)==n-1 else None


def _inset_source(mesh):
    topo=read_topology(mesh)
    need(len(set(topo[0]))==len(topo[0]),"原始网格含重合点")
    points,eps=_scale(topo[0])
    isolated=_isolated(topo,points,eps)
    strip=_strip(topo,points,eps)
    need(len(isolated)>=2 or strip is not None,
         "需要至少两个完全独立的凸平面四边面，或完整的2–3个共面凸四边面条带（暂不支持闭壳或其他相邻面）")
    return topo,points,eps,isolated,strip


def _separated(topology, points, chosen, eps):
    coordinates, edges, faces, loops, _ = topology
    vertices_used = {v for i in chosen for v in faces[i]}
    edges_used = {e for i in chosen for e in loops[i]}
    boxes = (
        [_bounds([points[i]]) for i in range(len(coordinates)) if i not in vertices_used]
        + [_bounds([points[v] for v in e]) for i, e in enumerate(edges) if i not in edges_used]
        + [_bounds([points[v] for v in f]) for i, f in enumerate(faces) if i not in chosen]
    )
    for i in chosen:
        box = _bounds([points[v] for v in faces[i]])
        need(all(_separate(box, b, eps) for b in boxes),
             "选面范围与其他选面或无关原始几何不能严格分离，未保存")
        boxes.append(box)


def _invoke_native(obj, ids, thickness, even, interpolate):
    context = bpy.context
    layer, tools = context.view_layer, context.scene.tool_settings
    old_active = layer.objects.active
    selected_before = tuple(context.selected_objects)
    mode_before = tuple(tools.mesh_select_mode)
    finished = False
    try:
        for o in context.selected_objects:
            o.select_set(False)
        obj.select_set(True)
        layer.objects.active = obj
        tools.mesh_select_mode = SELECTION_MODE
        need(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}, "无法进入原生编辑模式")
        need(tuple(context.objects_in_mode) == (obj,), "无法隔离选中编辑对象")
        bm = bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces, bm.edges, bm.verts):
            seq.ensure_lookup_table()
            seq.index_update()
            for elem in seq:
                elem.select = False
        bm.select_history.clear()
        for i in ids:
            bm.faces[i].select_set(True)
        bm.faces.active = bm.faces[ids[-1]]
        bm.select_history.add(bm.faces[ids[-1]])
        bm.select_flush_mode()
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        need(bpy.ops.mesh.inset.poll(), "Blender 无法执行原生面内插")
        need(bpy.ops.mesh.inset(
            "EXEC_DEFAULT", use_individual=True, thickness=thickness, depth=0.0,
            use_even_offset=even, use_interpolate=interpolate, use_boundary=True,
            use_relative_offset=False, use_edge_rail=False, use_outset=False,
            use_select_inset=False, release_confirm=False,
        ) == {"FINISHED"}, "Blender 未完成原生独立面内插")
        finished = True
    finally:
        try:
            if obj.mode == "EDIT":
                need(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}, "无法退出原生编辑模式")
        finally:
            if not finished:
                tools.mesh_select_mode = mode_before
            for o in context.selected_objects:
                o.select_set(False)
            for o in selected_before:
                o.select_set(True)
            layer.objects.active = old_active


def _area(points, face, normal):
    origin = points[face[0]]
    return 0.5 * sum((points[face[i]]-origin).cross(points[face[i+1]]-origin).dot(normal)
                     for i in range(1, len(face)-1))


def _check_attrs(mesh, now, old, exact, links, shared_corners):
    for name, (domain, kind, old_values) in old.items():
        need(name in now and now[name][:2] == (domain, kind), "原始网格属性被删除或改型：" + name)
        if name in INTERNAL_TOPOLOGY:
            continue
        values = now[name][2]
        need(all(old_values[i] == values[j] for i, j in exact[domain]),
             "原生内插改变了应保留的原始属性：" + name)
        if bpy.app.version==(5,3,1) and name in SHARED_UV_SELECTION_53 and domain=="CORNER":
            need(all(old_values[i]==values[j] for i,j in shared_corners),
                 "原生内插改变了原始共享 UV 选择属性："+name)
        need(all(values[i] == values[j] for i, j in links[domain]),
             "相邻原生内圈角属性不一致：" + name)
    for name, (domain, kind, _) in now.items():
        if name not in old:
            if bpy.app.version==(5,3,1) and name in SHARED_UV_SELECTION_53:
                # Only a complete previously absent group of exact all-false
                # native selection layers on a UV mesh is allowed. Authored
                # flags use the strict mapping checks above, never rewritten.
                need(len(mesh.uv_layers)>0 and not (set(old)&set(SHARED_UV_SELECTION_53)) and
                     all(k in now and now[k][:2]==shape and not any(now[k][2])
                         for k,shape in SHARED_UV_SELECTION_53.items()),
                     "新增了非预期共享 UV 选择属性")
                continue
            need(BUILTIN_NEW.get(name) == (domain, kind), "出现意外新增网格属性：" + name)


def _verify_product(mesh, topo, oldpoints, eps, candidates, ids, oldmeta, starts, thickness, even, interpolate):
    oldco, oldedges, oldfaces, oldfaceedges, oldrefs = topo
    co, edges, faces, _, refs = read_topology(mesh)
    count = len(ids)
    need((len(co)-len(oldco), len(edges)-len(oldedges), len(faces)-len(oldfaces)) ==
         (4*count, 8*count, 4*count) and len(set(co)) == len(co), "原生拓扑数量或坐标不符")
    points = [Vector(v) for v in co]
    vlookup = {p: i for i, p in enumerate(co)}
    need(all(p in vlookup for p in oldco), "原始顶点位置变化")
    vertex = {i: vlookup[p] for i, p in enumerate(oldco)}
    inner_pts = set(range(len(co))) - set(vertex.values())
    need(all((points[i]-points[j]).length > eps for i in inner_pts
             for j in range(len(co)) if j != i), "内圈与其他坐标过近")
    edge = {frozenset(v): i for i, v in enumerate(edges)}
    face = {_cycle(v): i for i, v in enumerate(faces)}
    meta = read_metadata(mesh)
    exact = {d: [] for d in ("POINT", "EDGE", "FACE", "CORNER")}
    links = {d: [] for d in exact}
    shared_corners=[]
    exact["POINT"].extend(vertex.items())
    need(all(meta[0][j] == oldmeta[0][i] for i, j in vertex.items()), "原始点可见性变化")

    def edge_id(a, b):
        key = frozenset((a, b))
        need(key in edge, "原生边连接不符")
        return edge[key]

    def face_id(vs):
        key = _cycle(vs)
        need(key in face, "原生面绕序或连接不符")
        return face[key]

    def loop_id(f, v):
        return mesh.polygons[f].loop_start + faces[f].index(v)

    old_edge_ids, untouched, cap, rim, capedges, rails, used_inner = (set() for _ in range(7))
    for i, (a,b) in enumerate(oldedges):
        j = edge_id(vertex[a], vertex[b])
        old_edge_ids.add(j)
        exact["EDGE"].append((i,j))
        need(meta[1][j] == oldmeta[1][i] and len(refs[j]) == len(oldrefs[i]), "原始边标记或连接发生变化")

    inner_neighbors = {v: [] for v in vertex.values()}
    for a,b in edges:
        if a in inner_neighbors and b in inner_pts:
            inner_neighbors[a].append(b)
        elif b in inner_neighbors and a in inner_pts:
            inner_neighbors[b].append(a)
    chosen=set(ids)
    for i, f in enumerate(oldfaces):
        outer = [vertex[v] for v in f]
        if i not in chosen:
            j = face_id(outer)
            untouched.add(j)
            exact["FACE"].append((i,j))
            need(meta[2][j] == oldmeta[2][i], "无关面材质或着色发生变化")
            exact["CORNER"].extend((starts[i]+k, loop_id(j,v)) for k,v in enumerate(outer))
            continue
        normal = candidates[i]
        origin = points[outer[0]]
        halfspaces = []
        for k, v in enumerate(outer):
            w=outer[(k+1)%4]
            halfspaces.append((points[v], normal.cross((points[w]-points[v]).normalized())))
        choices=[]
        for outer_v in outer:
            matching=[v for v in inner_neighbors[outer_v]
                      if abs((points[v]-origin).dot(normal))<=eps and
                      all((points[v]-base).dot(inward)>eps for base,inward in halfspaces)]
            need(len(matching)==1, "每个旧角在各自原始面必须对应一个原生内圈角")
            choices.append(matching[0])
        inner=choices
        need(len(set(inner))==4 and not used_inner.intersection(inner), "内圈点映射重复")
        used_inner.update(inner)
        need(all(abs((points[v]-origin).dot(normal)) <= eps for v in inner)
             and all((points[v]-base).dot(inward)>eps for v in inner for base,inward in halfspaces)
             and all((points[v]-points[w]).length>eps for v,w in zip(inner,outer)),
             "厚度使内圈越过原始面或退化")
        # Verify offset mode independently, without using this calculation to
        # create vertices. Equal offset follows both inset edge lines; non-even
        # follows Blender's unit inward bisector.
        for k, (v,w) in enumerate(zip(outer,inner)):
            a, b = halfspaces[k-1][1], halfspaces[k][1]
            move = points[w]-points[v]
            if even:
                need(abs(move.dot(a)-thickness)<=eps and abs(move.dot(b)-thickness)<=eps,
                     "原生等距内圈厚度不符")
            else:
                direction = (a+b).normalized()
                need((move-direction*thickness).length<=eps, "原生非等距内圈厚度不符")

        j = face_id(inner)
        cap.add(j)
        exact["FACE"].append((i,j))
        need(meta[2][j] == oldmeta[2][i], "内圈面材质或着色发生变化")
        shared_corners.extend((starts[i]+k,loop_id(j,w)) for k,w in enumerate(inner))
        if not interpolate:
            exact["POINT"].extend(zip(f,inner))
            exact["CORNER"].extend((starts[i]+k,loop_id(j,w)) for k,w in enumerate(inner))

        region={j}
        for k,v in enumerate(outer):
            n=(k+1)%4
            w=outer[n]
            a,b=inner[k],inner[n]
            r=face_id([v,w,b,a])
            rim.add(r)
            region.add(r)
            exact["FACE"].append((i,r))
            need(meta[2][r] == oldmeta[2][i], "环带材质或着色发生变化")
            ce=edge_id(a,b); rail=edge_id(v,a)
            capedges.add(ce); rails.add(rail)
            source_edge=oldfaceedges[i][k]
            exact["EDGE"].append((source_edge,ce))
            need(meta[1][ce] == oldmeta[1][source_edge] and len(refs[ce])==len(refs[rail])==2,
                 "环带或内圈边属性、邻接不符")
            exact["CORNER"].extend(((starts[i]+k,loop_id(r,v)),(starts[i]+n,loop_id(r,w))))
            links["CORNER"].extend(((loop_id(j,a),loop_id(r,a)),(loop_id(j,b),loop_id(r,b))))

        # Every face is convex, coplanar, inside the original convex quad, and
        # all face orientations agree. Opposite incidence plus equal area
        # disallows self-crossing/overlapping regions or uncovered gaps.
        need(len(region)==5 and all(
            (new_normal := _quad(points,faces[g],eps)) is not None and new_normal.dot(normal)>.99999
            for g in region), "原生环带或内圈不是同向的严格凸四边面")
        before_area = _area(oldpoints, f, normal)
        after_area = sum(_area(points,faces[g],normal) for g in region)
        need(abs(after_area-before_area)<=max(before_area*2e-5,eps*eps*16),
             "内插结果未保留原始面覆盖面积")

    need(len(untouched)==len(oldfaces)-count and len(cap)==count and len(rim)==4*count and
         len(untouched|cap|rim)==len(faces), "原始面与新面映射不完整")
    need(len(old_edge_ids)==len(oldedges) and len(capedges)==len(rails)==4*count and
         len(old_edge_ids|capedges|rails)==len(edges), "原始边与新边映射不完整")
    need(used_inner==inner_pts, "生成未预期的顶点")
    need({v.index for v in mesh.vertices if v.select}==inner_pts and
         {e.index for e in mesh.edges if e.select}==capedges and
         {f.index for f in mesh.polygons if f.select}==cap and
         tuple(bpy.context.scene.tool_settings.mesh_select_mode)==SELECTION_MODE,
         "原生选择不是仅选内圈面")
    return exact,links,shared_corners,{"sourceFaces":ids,"thickness":thickness,"even":even,"interpolate":interpolate,
                        "faces":sorted(cap),"vertices":sorted(inner_pts),"edges":sorted(capedges),
                        "sideFaces":sorted(rim)}


def apply_individual_inset(obj, data, *, editable, selectable, limit):
    try:
        return _apply(obj,data,editable=editable,selectable=selectable,limit=limit)
    except ValueError as error:
        raise ValueError(_message(error)) from error


def _apply(obj, data, *, editable, selectable, limit):
    reason=_scope(obj,editable=editable,selectable=selectable,limit=limit)
    if reason:
        raise ValueError(reason)
    need(type(data) is dict and set(data)=={"mode","ids","thickness","even","interpolate"} and data["mode"]=="f",
         "参数无效")
    mesh=obj.data
    ids,thickness,even,interpolate=(data[k] for k in ("ids","thickness","even","interpolate"))
    need(type(ids) is list and 2<=len(ids)<=16 and
         all(type(i) is int and 0<=i<len(mesh.polygons) for i in ids) and len(set(ids))==len(ids) and
         type(thickness) in (int,float) and 0<thickness<=1000 and math.isfinite(thickness) and
         type(even) is bool and type(interpolate) is bool,
         "要求2–16个不重复原始面、有限正厚度、布尔选项")
    ids=sorted(ids)
    topo,points,eps,candidates,strip=_inset_source(mesh)
    coordinates,edges,faces,loops,_=topo
    if set(ids)<=set(candidates):
        _separated(topo,points,ids,eps)
    else:
        need(strip is not None and tuple(ids) in strip[1],
             "仅支持完全独立的凸平面四边面，或完整条带中的单对相邻凸平面四边面")
        candidates=strip[0]
    minedge=min((points[a]-points[b]).length for i in ids for e in loops[i] for a,b in [edges[e]])
    need(eps*16<thickness<=minedge/4,"厚度须大于精度下限且不超过选面最短边四分之一")
    n=len(ids)
    need(max(len(coordinates)+4*n,len(edges)+8*n,len(faces)+4*n)<=limit and
         len(mesh.loops)+16*n<=limit*4,"结果将超过编辑预算")
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"需要独占原始网格且无外部引用")
    need(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"项目材质超过核查上限")
    users={m:m.users for m in bpy.data.materials}
    need(all(not obj.user_of_id(m) for m in users),"暂不支持对象潜在材质引用")
    attrs,oldroles,oldmat,meta=capture_attrs(mesh),roles(mesh),material_state(obj),read_metadata(mesh)
    starts=[p.loop_start for p in mesh.polygons]
    selection=tuple(bpy.context.selected_objects)
    active=bpy.context.view_layer.objects.active
    _invoke_native(obj,ids,thickness,even,interpolate)
    need(obj.data==mesh and bpy.context.mode=="OBJECT" and tuple(bpy.context.selected_objects)==selection and
         bpy.context.view_layer.objects.active==active,"原生内插改变了对象范围")
    exact,links,shared_corners,receipt=_verify_product(mesh,topo,points,eps,candidates,ids,meta,starts,thickness,even,interpolate)
    need(not has_hidden(mesh) and not mesh.has_custom_normals and material_state(obj)==oldmat and
         {m:m.users for m in bpy.data.materials}==users,"原始材质引用或隐藏状态发生变化")
    _check_attrs(mesh,capture_attrs(mesh),attrs,exact,links,shared_corners)
    restore_roles(mesh,oldroles)
    return receipt
