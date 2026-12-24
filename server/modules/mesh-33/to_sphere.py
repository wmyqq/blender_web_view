"""Blender native To Sphere, guarded to full selected convex meshes."""
import math
import bmesh
import bpy
from mathutils import Vector

def need(ok, message):
    if not ok:
        raise ValueError("球形化：" + message)

def finite(p):
    return all(math.isfinite(x) and abs(x) <= 10000 for x in p)

def mean(points):
    return sum(points, Vector((0,0,0))) / len(points)

def shape_guard(mesh, coords, center, eps):
    # Every face is planar and strictly convex; for a closed shell it has
    # outward winding and all vertices lie in the inward half-space.
    need(1<=len(mesh.polygons)<=128 and len(mesh.edges)<=192,"网格超出凸形上限")
    faces = [tuple(p.vertices) for p in mesh.polygons]
    edges = {tuple(sorted(e.vertices)): 0 for e in mesh.edges}
    need(len(edges)==len(mesh.edges) and faces and len(faces)<=128, "需一张凸平面或闭合凸壳")
    used=set()
    for face in faces:
        need(3<=len(face)<=64 and len(set(face))==len(face), "面布线无效")
        used.update(face)
        for a,b in zip(face,face[1:]+face[:1]):
            k=tuple(sorted((a,b)))
            need(k in edges,"面缺边")
            edges[k]+=1
    closed=len(faces)>1
    need(len(used)==len(coords) and all(n==(2 if closed else 1) for n in edges.values()),"网格含松散边点或非流形边")
    if closed:
        need(len(coords)-len(edges)+len(faces)==2,"需单一闭合凸壳")
    for face in faces:
        points=[coords[i] for i in face]
        normal=(points[1]-points[0]).cross(points[2]-points[1])
        need(normal.length>eps*eps,"存在退化面")
        normal.normalize()
        need(all(abs((p-points[0]).dot(normal))<=eps for p in points),"存在非平面")
        # A planar convex simple polygon must keep all other face corners
        # and the planar pivot strictly inside each oriented supporting edge.
        for i,p in enumerate(points):
            q=points[(i+1)%len(points)]
            tangent=(q-p)
            need(tangent.length>eps,"存在退化边")
            inside=normal.cross(tangent.normalized())
            need(all((o-p).dot(inside)>eps for j,o in enumerate(points) if j not in (i,(i+1)%len(points))),"面非严格凸或自交")
            if not closed:
                need((center-p).dot(inside)>eps,"枢轴须在平面内部")
        if closed:
            need((center-points[0]).dot(normal)<-eps and all((p-points[0]).dot(normal)<=eps for p in coords),"闭壳须外向凸形且枢轴在内部")
        else:
            need(abs((center-points[0]).dot(normal))<=eps and len(face)==len(coords),"枢轴须在面内")
    need(all((coords[a]-coords[b]).length>eps for a in range(len(coords)) for b in range(a)),"顶点过于接近")

def to_sphere(ob,data,*,editable,selectable):
    mesh=ob.data
    need(editable(ob) and selectable and ob.visible_get() and not ob.modifiers and not ob.constraints and not ob.parent,
         "只支持独占可见原始网格，无修改器、父级与约束")
    need(not mesh.has_custom_normals,"暂不支持自定义角法线")
    need(isinstance(data,dict) and set(data)=={"mode","ids","factor","pivot","cursor"},"参数无效")
    n=len(mesh.vertices)
    ids=data["ids"];factor=data["factor"];pivot=data["pivot"];cursor=data["cursor"]
    need(data["mode"]=="v" and 3<=n<=64 and type(ids) is list and len(ids)==n
         and all(type(i) is int for i in ids) and sorted(ids)==list(range(n)),"请选择全部 3–64 个顶点")
    need(type(factor) in (int,float) and math.isfinite(factor) and 0<=factor<=1,"系数须为 0–1")
    need(factor>0,"零系数没有变化")
    need(pivot in ("MEDIAN_POINT","CURSOR"),"枢轴无效")
    need(not any(e.hide for seq in (mesh.vertices,mesh.edges,mesh.polygons) for e in seq),"网格存在隐藏元素")
    linear=ob.matrix_world.to_3x3()
    axes=[linear.col[i] for i in range(3)]
    scale=axes[0].length
    need(scale>1e-6 and scale<=1000 and linear.determinant()>0
         and all(abs(a.length-scale)<=scale*1e-6 for a in axes)
         and all(abs(axes[i].dot(axes[j]))<=scale*scale*1e-6 for i in range(3) for j in range(i+1,3)),
         "对象须为正均匀缩放、无剪切")
    coords=[v.co.copy() for v in mesh.vertices]
    need(all(finite(p) for p in coords),"坐标超限")
    if pivot=="CURSOR":
        need(type(cursor) is list and len(cursor)==3 and all(type(x) in (int,float) and math.isfinite(x) and abs(x)<=10000 for x in cursor),"游标无效")
        native_cursor=bpy.context.scene.cursor.location.copy()
        need((Vector(cursor)-native_cursor).length<=1e-6,"场景游标已变化")
        center=ob.matrix_world.inverted() @ native_cursor
    else:
        need(cursor is None,"中心模式无需游标")
        center=mean(coords)
    world=ob.matrix_world @ center
    need(finite(center) and finite(world),"枢轴超限")
    radius=[(p-center).length for p in coords]
    eps=max(max(radius)*1e-6,1e-7)
    need(min(radius)>16*eps,"枢轴与顶点过近")
    shape_guard(mesh,coords,center,eps)
    average=sum(radius)/len(radius)
    expected=[p+(center+(p-center)*(average/r)-p)*factor for p,r in zip(coords,radius)]
    # Scratch scene includes actual object matrix and explicit world center.
    # Blender background does not honor cursor pivot reliably without override.
    context=bpy.context;scratch=copy=probe=None
    try:
        scratch=bpy.data.scenes.new("Sphere Scratch")
        copy=mesh.copy()
        probe=bpy.data.objects.new("Sphere Scratch",copy)
        scratch.collection.objects.link(probe)
        layer=scratch.view_layers[0]
        probe.matrix_world=ob.matrix_world.copy();layer.objects.active=probe;probe.select_set(True,view_layer=layer)
        scratch.cursor.location=world
        scratch.tool_settings.mesh_select_mode=(True,False,False)
        scratch.tool_settings.transform_pivot_point=pivot
        layer.update()
        with context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
            need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),"无法启动原生变换")
            try:
                bm=bmesh.from_edit_mesh(copy);bm.verts.ensure_lookup_table()
                need(len(bm.verts)==n and all(tuple(v.co)==tuple(p) for v,p in zip(bm.verts,coords)),"原生索引不符")
                for v in bm.verts:v.select_set(True)
                bm.select_flush_mode()
                with context.temp_override(edit_object=probe):
                    done=bpy.ops.transform.tosphere(value=factor,mirror=False,use_proportional_edit=False,
                                                     snap=False,center_override=tuple(world))
                need("FINISHED" in done,"Blender 未能计算球形化")
                result=[v.co.copy() for v in bm.verts]
            finally:
                if probe.mode=="EDIT":bpy.ops.object.mode_set(mode="OBJECT")
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if copy is not None:bpy.data.meshes.remove(copy)
        if scratch is not None:bpy.data.scenes.remove(scratch)
    need(len(result)==len(coords) and all(finite(p) for p in result)
         and all((p-q).length<=8*eps for p,q in zip(expected,result)),"原生结果与独立径向校验不符")
    shape_guard(mesh,result,center,eps)
    need(any((a-b).length>eps for a,b in zip(coords,result)),"选区已经等半径或无有效变化")
    # Only coordinate assignment to the original mesh; native custom data,
    # materials, edges, faces, selection and object transform are untouched.
    for v,p in zip(mesh.vertices,result):v.co=p
    mesh.update()
    return {"ids":ids,"factor":factor,"pivot":pivot,"center":list(center),"vertices":[list(p) for p in result]}
