"""Blender-native Alt+S, initially one bounded closed convex shell."""
from array import array
from collections import defaultdict
from math import isfinite, sqrt

import bpy
import bmesh


def need(cond, msg):
    if not cond:
        raise ValueError(msg)


def sub(a, b):
    return tuple(x-y for x,y in zip(a,b))


def dot(a, b):
    return sum(x*y for x,y in zip(a,b))


def cross(a, b):
    x,y,z=a
    u,v,w=b
    return y*w-z*v,z*u-x*w,x*v-y*u


def norm(a):
    return sqrt(dot(a,a))


def local(value):
    return (value.library is None and value.override_library is None and value.is_editable
            and not value.is_evaluated and not value.is_runtime_data and not value.is_missing)


def topology(mesh):
    edges=tuple(tuple(sorted(e.vertices)) for e in mesh.edges)
    faces=tuple(tuple(p.vertices) for p in mesh.polygons)
    n=len(mesh.vertices)
    need(len(edges)==len(set(edges)) and all(0<=a<b<n for a,b in edges),
         "法向缩放需要有效且无重复的原始边")
    need(len(faces)==len({frozenset(f) for f in faces}),"法向缩放不支持重复面")
    edge_ids={e:i for i,e in enumerate(edges)}
    incidences=defaultdict(list)
    links=[defaultdict(set) for _ in range(n)]
    cursor=0
    for p,f in zip(mesh.polygons,faces):
        need(3<=len(f)<=16 and len(set(f))==len(f) and all(0<=i<n for i in f)
             and p.loop_start==cursor and p.loop_total==len(f) and cursor+len(f)<=len(mesh.loops),
             "法向缩放不支持异常原始面循环")
        for j,a in enumerate(f):
            b=f[(j+1)%len(f)]
            before=f[j-1]
            key=tuple(sorted((a,b)))
            l=mesh.loops[cursor+j]
            need(l.vertex_index==a and key in edge_ids and l.edge_index==edge_ids[key],
                 "法向缩放需要一致的原始点边面索引")
            incidences[key].append(a<b)
            links[a][before].add(b)
            links[a][b].add(before)
        cursor+=len(f)
    need(cursor==len(mesh.loops) and len(incidences)==len(edges)
         and all(len(v)==2 and v[0]!=v[1] for v in incidences.values()),
         "法向缩放仅支持一致绕向的闭合双流形，不包含松散点边")
    need(n-len(edges)+len(faces)==2,"法向缩放需要单一凸闭壳")
    for link in links:
        need(len(link)>=3 and all(len(adj)==2 for adj in link.values()),
             "法向缩放不支持非流形顶点")
        seen=set()
        todo=[next(iter(link))]
        while todo:
            k=todo.pop()
            if k not in seen:
                seen.add(k)
                todo.extend(link[k]-seen)
        need(len(seen)==len(link),"法向缩放不支持在一点接触的多个壳体")
    seen=set()
    todo=[0]
    while todo:
        k=todo.pop()
        if k not in seen:
            seen.add(k)
            todo.extend(set(links[k])-seen)
    need(len(seen)==n,"法向缩放需要单一连通闭壳")
    return edges,faces


def points(mesh):
    return tuple(tuple(float(c) for c in v.co) for v in mesh.vertices)


def shape(coords, edges, faces):
    need(all(isfinite(v) and abs(v)<=10000 for p in coords for v in p),
         "法向缩放超出局部坐标范围")
    eps=max(1e-7,3e-7*max(abs(x) for p in coords for x in p),
            2e-6*max(max(col)-min(col) for col in zip(*coords)))
    need(all(norm(sub(a,b))>eps for i,a in enumerate(coords) for b in coords[:i]),
         "法向缩放发现重合或退化顶点")
    shortest=min(norm(sub(coords[a],coords[b])) for a,b in edges)
    center=tuple(sum(c)/len(coords) for c in zip(*coords))
    planes=[]
    volume=0.
    for f in faces:
        ring=[coords[i] for i in f]
        base=ring[0]
        tris=[cross(sub(ring[i],base),sub(ring[i+1],base)) for i in range(1,len(f)-1)]
        fan=tuple(sum(col) for col in zip(*tris))
        magnitude=norm(fan)
        need(magnitude>eps*shortest,"法向缩放发现退化面")
        normal=tuple(c/magnitude for c in fan)
        need(all(abs(dot(normal,sub(p,base)))<=eps for p in ring),
             "法向缩放仅支持平面网格面")
        # Every oriented edge must support all other corners. This rejects
        # bow-ties, non-convex and collinear polygon loops as well as reversing.
        for i,a in enumerate(ring):
            direction=sub(ring[(i+1)%len(ring)],a)
            threshold=eps*norm(direction)
            need(all(dot(normal,cross(direction,sub(p,a)))>threshold
                     for j,p in enumerate(ring) if j not in (i,(i+1)%len(ring))),
                 "法向缩放发现非凸或退化面循环")
        members=set(f)
        need(dot(normal,sub(center,base)) < -eps and
             all(dot(normal,sub(p,base))<=eps for j,p in enumerate(coords) if j not in members),
             "法向缩放需要外向、凸闭壳，不支持凹陷或翻转")
        # Compensate for world origin translation via the same interior point.
        volume+=sum(dot(sub(base,center),tri) for tri in tris)/6.
        planes.append(normal)
    need(isfinite(volume) and volume>eps*shortest**2,"法向缩放壳体体积退化")
    return eps,shortest,volume,tuple(planes)


def source(obj, *, editable, selectable, limit, preview=False):
    need(not preview,"预览帧不能进行法向缩放")
    need(obj is not None and obj.type=='MESH' and obj.data is not None
         and bpy.context.mode=='OBJECT' and obj.mode=='OBJECT' and not obj.data.is_editmode,
         "法向缩放仅支持原始网格对象")
    mesh=obj.data
    need(local(obj) and local(mesh) and editable(obj) and selectable and not obj.hide_select and obj.visible_get(),
         "法向缩放仅支持可见可选、独占的本地网格")
    need(not (obj.parent or obj.constraints or obj.animation_data or mesh.animation_data
              or obj.modifiers or mesh.shape_keys or mesh.has_custom_normals),
         "法向缩放不支持父级、约束、动画、修改器、形态键或自定义角法线")
    need(not any(getattr(mesh,'use_mirror_'+a,False) for a in ('x','y','z','topology')),
         "请关闭原生网格编辑对称后使用法向缩放")
    tools=bpy.context.scene.tool_settings
    need(not (tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or
              tools.use_transform_correct_face_attributes or tools.use_proportional_edit or tools.use_snap),
         "请关闭原生自动合并、属性纠正、比例编辑及吸附")
    sizes=(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))
    need(4<=sizes[0]<=min(limit,128) and 6<=sizes[1]<=min(limit,384)
         and 4<=sizes[2]<=min(limit,256) and len(mesh.loops)<=min(limit*4,768),
         "法向缩放首版仅支持小型凸闭壳（最多 128 个顶点）")
    for name,domain,size in zip(('.hide_vert','.hide_edge','.hide_poly'),
                                ('POINT','EDGE','FACE'),sizes):
        a=mesh.attributes.get(name)
        need(a is None or (a.domain==domain and a.data_type=='BOOLEAN' and len(a.data)==size
                          and not any(x.value for x in a.data)), "法向缩放不支持隐藏顶点、边或面")
    matrix=obj.matrix_world
    need(all(isfinite(v) and abs(v)<=10000 for row in matrix for v in row),"法向缩放对象矩阵超限")
    mat=matrix.to_3x3()
    axes=[mat.col[j] for j in range(3)]
    scales=[a.length for a in axes]
    need(mat.determinant()>0 and all(.1<=s<=10 and abs(s-scales[0])<1e-6*max(1.,s) for s in scales)
         and all(abs(axes[i].dot(axes[j]))<=1e-6*scales[i]*scales[j] for i in range(3) for j in range(i+1,3)),
         "法向缩放暂不支持反射、剪切或非均匀缩放")
    edges,faces=topology(mesh)
    coords=points(mesh)
    props=shape(coords,edges,faces)
    eps,shortest,*_=props
    bound={'minExclusive':16.*eps,'maxInclusive': min(1000.,shortest/4.)}
    need(bound['minExclusive']<bound['maxInclusive'],"法向缩放没有安全可用的距离范围")
    return coords,edges,faces,props,bound


def shrink_fatten_state(obj, *, editable, selectable, limit, preview=False):
    try:
        return None,source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)[-1]
    except ValueError as e:
        return str(e),None
    except (TypeError,RuntimeError,ReferenceError,IndexError,OverflowError):
        return "无法核验法向缩放的原始网格",None


def native(obj, coords, edges, faces, mode, distance):
    context=bpy.context
    scene=mesh=probe=None
    try:
        scene=bpy.data.scenes.new('Shrink Fatten scratch')
        mesh=bpy.data.meshes.new('Shrink Fatten scratch')
        mesh.from_pydata(coords,edges,faces)
        need(not mesh.validate(verbose=False,clean_customdata=False),"原生法向缩放隔离网格无效")
        mesh.update()
        need(points(mesh)==coords and topology(mesh)==(edges,faces),"原生法向缩放无法复现原始网格索引")
        provenance=mesh.attributes.new('Web Source Index','INT','POINT')
        provenance.data.foreach_set('value',range(len(coords)))
        probe=bpy.data.objects.new('Shrink Fatten scratch',mesh)
        scene.collection.objects.link(probe)
        layer=scene.view_layers[0]
        probe.select_set(True,view_layer=layer)
        layer.objects.active=probe
        probe.matrix_world=obj.matrix_world.copy()
        layer.update()
        need(all(abs(a-b)<=2e-6 for ar,br in zip(probe.matrix_world,obj.matrix_world) for a,b in zip(ar,br)),
             "原生法向缩放无法复现对象变换")
        scene.tool_settings.mesh_select_mode=tuple(x==mode for x in 'vef')
        with context.temp_override(scene=scene,view_layer=layer,active_object=probe,object=probe):
            need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入隔离原生编辑")
            try:
                bm=bmesh.from_edit_mesh(mesh)
                attr=bm.verts.layers.int.get('Web Source Index')
                need(attr is not None and [v[attr] for v in bm.verts]==list(range(len(coords))),
                     "法向缩放隔离编辑索引不一致")
                for group in (bm.verts,bm.edges,bm.faces):
                    for element in group:element.select=True
                bm.select_flush_mode()
                bm.select_history.clear()
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                with context.temp_override(edit_object=probe):
                    need(bpy.ops.transform.shrink_fatten.poll(),"Blender 无法执行原生法向缩放")
                    need(bpy.ops.transform.shrink_fatten('EXEC_DEFAULT',value=distance,use_even_offset=False,
                         mirror=False,use_proportional_edit=False,snap=False)=={'FINISHED'},
                         "Blender 未完成原生法向缩放")
            finally:
                if probe.mode=='EDIT':
                    need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出隔离原生编辑")
        proven=mesh.attributes.get('Web Source Index')
        need(proven is not None and [x.value for x in proven.data]==list(range(len(coords)))
             and topology(mesh)==(edges,faces)
             and all(x.select for group in (mesh.vertices,mesh.edges,mesh.polygons) for x in group),
             "原生法向缩放改变了索引、拓扑或选区")
        return points(mesh)
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scene is not None:bpy.data.scenes.remove(scene)


def apply_shrink_fatten(obj,data, *, editable, selectable, limit):
    need(type(data) is dict and set(data)=={'mode','ids','distance'} and data.get('mode') in ('v','e','f'),
         "法向缩放参数无效")
    mode,ids,distance=data['mode'],data['ids'],data['distance']
    coords,edges,faces,original,bounds=source(obj,editable=editable,selectable=selectable,limit=limit)
    count={'v':len(coords),'e':len(edges),'f':len(faces)}[mode]
    need(type(ids) is list and len(ids)==count and all(type(i) is int and 0<=i<count for i in ids)
         and len(set(ids))==count,"法向缩放必须选中该属性域的完整闭壳")
    need(type(distance) in (int,float) and isfinite(distance) and
         bounds['minExclusive']<abs(distance)<=bounds['maxInclusive'],"法向缩放距离超出安全范围")
    after=native(obj,coords,edges,faces,mode,distance)
    eps,shortest,old_volume,planes=original
    new_volume=shape(after,edges,faces)[2]
    sign=1 if distance>0 else -1
    need((new_volume-old_volume)*sign > eps*shortest**2, "法向缩放未产生正确方向的闭壳体积变化")
    deltas=[sub(b,a) for a,b in zip(coords,after)]
    need(all(abs(norm(d)-abs(distance))<=max(2*eps,abs(distance)*2e-5) for d in deltas)
         and all(dot(planes[i],deltas[v])*sign>eps for i,f in enumerate(faces) for v in f),
         "原生法向缩放实际位移或方向未通过核验")
    mesh=obj.data
    # Author only the actual native operator's coordinates. No geometry
    # reconstruction or edit-mode custom-data conversion on the original ID.
    mesh.vertices.foreach_set('co',array('f',(v for p in after for v in p)))
    mesh.update()
    return {'mode':mode,'ids':sorted(ids),'distance':distance,'movedCount':len(after)}
