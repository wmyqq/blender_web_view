"""Original mesh edit G: bounded native 3D Smooth proportional translation."""
from array import array
import math

import bpy
import bmesh
from mathutils import Vector

VERTEX_LIMIT=10000
RADIUS_MIN=.001
RADIUS_MAX=100
LOCAL_LIMIT=100
WORLD_LIMIT=10000
MIN_SCALE=.1
MAX_SCALE=10
SAMPLE=16.
WEIGHT_TOL=2e-5


def need(ok,message):
    if not ok:
        raise ValueError(message)


def number(x):
    return type(x) in (int,float) and math.isfinite(x)


def co_buffer(mesh):
    points=array('f',[0])*(3*len(mesh.vertices))
    mesh.vertices.foreach_get('co',points)
    return points


def packed_rows(flat,stride):
    return list(zip(*[iter(flat)]*stride))


def world_admitted(coords,matrix,local_limit):
    # Conservative AABB envelope, checking the raw local positions only.
    if not coords or not all(-local_limit<=x<=local_limit for x in coords):
        return False
    bounds=[(min(coords[i::3]),max(coords[i::3])) for i in range(3)]
    for j in range(3):
        low=high=float(matrix[j][3])
        for i,(a,b) in enumerate(bounds):
            m=float(matrix[j][i])
            values=(m*a,m*b)
            low+=min(values);high+=max(values)
        if not -WORLD_LIMIT<=low<=high<=WORLD_LIMIT:
            return False
    return True


def _hidden(mesh):
    for name,domain,size in (('.hide_vert','POINT',len(mesh.vertices)),
                            ('.hide_edge','EDGE',len(mesh.edges)),
                            ('.hide_poly','FACE',len(mesh.polygons))):
        attr=mesh.attributes.get(name)
        if attr is None:continue
        if attr.domain!=domain or attr.data_type!='BOOLEAN' or len(attr.data)!=size:
            return True
        flags=bytearray(size)
        attr.data.foreach_get('value',flags)
        if any(flags):return True
    return False


def _local_editable_id(value):
    # A local Object may own a local-looking library override Mesh. Its
    # archive can resync from the linked reference, silently reverting edits.
    return (value.library is None and value.override_library is None and
            not value.is_runtime_data and not value.is_evaluated and
            not value.is_missing and value.is_editable)


def proportional_move_block(obj, *, editable, selectable, limit, preview=False):
    if preview:return "预览帧不能进行比例编辑"
    if not obj or obj.type!='MESH' or obj.mode!='OBJECT' or bpy.context.mode!='OBJECT':
        return "比例编辑仅支持原始网格物体"
    mesh=obj.data
    if (not editable(obj) or not _local_editable_id(obj) or not _local_editable_id(mesh) or
            mesh.is_editmode or not selectable or not obj.visible_get()):
        return "比例编辑仅支持可见、可选且独占的本地原始网格"
    if obj.parent or len(obj.constraints) or obj.animation_data or mesh.animation_data:
        return "暂不支持有父级、约束或动画的网格比例编辑"
    if len(obj.modifiers) or mesh.shape_keys or mesh.has_custom_normals:
        return "暂不支持有修改器、形态键或自定义角法线的比例编辑"
    if any(getattr(mesh,'use_mirror_'+key,False) for key in ('x','y','z','topology')):
        return "请关闭网格编辑对称后使用比例编辑"
    tools=bpy.context.scene.tool_settings
    # Blender additionally computes per-island transform centers in
    # INDIVIDUAL_ORIGINS; v1 intentionally uses the ordinary global G axis.
    if tools.transform_pivot_point=='INDIVIDUAL_ORIGINS':
        return "比例编辑暂不支持独立原点枢轴"
    if tools.use_mesh_automerge or tools.use_transform_correct_face_attributes or tools.use_snap or tools.use_snap_align_rotation:
        return "请关闭原生自动合并、面属性纠正及吸附后使用比例编辑"
    if not 0<len(mesh.vertices)<=VERTEX_LIMIT or max(len(mesh.edges),len(mesh.polygons))>limit or len(mesh.loops)>limit*4:
        return "比例编辑要求 1–10000 个原始顶点，且边面不超过编辑上限"
    if _hidden(mesh):
        return "比例编辑暂不支持隐藏网格元素或异常隐藏属性"
    matrix=obj.matrix_world
    if not all(math.isfinite(v) for row in matrix for v in row):
        return "对象矩阵无效"
    mat=matrix.to_3x3()
    axes=[mat.col[j] for j in range(3)]
    scales=[v.length for v in axes]
    if not (all(MIN_SCALE<=s<=MAX_SCALE for s in scales) and mat.determinant()>0 and
            all(abs(axes[i].dot(axes[j]))<=1e-6*scales[i]*scales[j] for i in range(3) for j in range(i+1,3))):
        return "比例编辑暂不支持反射、剪切或超出 0.1–10 缩放范围的对象"
    if not world_admitted(co_buffer(mesh),matrix,LOCAL_LIMIT):
        return "比例编辑原始坐标超出局部 ±100 或世界 ±10000 范围"
    return None


def validate_request(mesh,data, *, commit):
    keys={'ids','radius','connected'}|({'delta'} if commit else set())
    need(type(data) is dict and set(data)==keys,"比例编辑参数无效")
    ids,radius,connected=data['ids'],data['radius'],data['connected']
    need(type(ids) is list and 1<=len(ids)<=len(mesh.vertices) and
         all(type(i) is int and 0<=i<len(mesh.vertices) for i in ids) and
         len(set(ids))==len(ids),"比例编辑顶点选择无效")
    need(number(radius) and RADIUS_MIN<=radius<=RADIUS_MAX,"比例编辑半径必须在 0.001–100 以内")
    need(type(connected) is bool,"仅连接网格必须是布尔值")
    if commit:
        delta=data['delta']
        need(type(delta) is list and len(delta)==3 and all(number(x) and abs(x)<=WORLD_LIMIT for x in delta),
             "比例编辑世界位移无效")
        need(any(x!=0 for x in delta),"比例编辑没有位移")
    return ids,radius,connected


def original_topology(mesh):
    points=co_buffer(mesh)
    count=len(mesh.vertices)
    edge_data=array('i',[0])*(2*len(mesh.edges))
    mesh.edges.foreach_get('vertices',edge_data)
    edges=packed_rows(edge_data,2)
    need(all(0<=a<count and 0<=b<count and a!=b for a,b in edges),"比例编辑发现无效原始边")
    ordered_edges=[tuple(sorted(e)) for e in edges]
    need(len(set(ordered_edges))==len(edges),"比例编辑暂不支持重复边")
    nloops=len(mesh.loops)
    lv=array('i',[0])*nloops;le=array('i',[0])*nloops
    mesh.loops.foreach_get('vertex_index',lv);mesh.loops.foreach_get('edge_index',le)
    faces=[]
    curs=0
    seen=set()
    for f in mesh.polygons:
        start,end=f.loop_start,f.loop_start+f.loop_total
        need(start==curs and start+3<=end<=nloops,"比例编辑发现无效原始面循环")
        v=tuple(lv[start:end]);e=le[start:end]
        need(all(0<=i<count for i in v) and len(set(v))==len(v),"比例编辑暂不支持退化面")
        need(all(0<=idx<len(edges) and tuple(sorted((v[j],v[(j+1)%len(v)])))==ordered_edges[idx]
                 for j,idx in enumerate(e)),"比例编辑原始面与边索引不一致")
        identity=frozenset(v)
        need(identity not in seen,"比例编辑暂不支持重复面")
        seen.add(identity);faces.append(v);curs=end
    need(curs==nloops,"比例编辑发现无效原始面循环")
    return points,edges,ordered_edges,faces,le


def _native_scratch(obj,ids,radius,connected,delta,source):
    """Run only in a disposable scene. Never convert original custom data."""
    points,edges,ordered_edges,faces,loop_edges=source
    context=bpy.context
    target_scene=target_mesh=probe=None
    try:
        target_scene=bpy.data.scenes.new("Web Proportional Scratch")
        target_mesh=bpy.data.meshes.new("Web Proportional Scratch")
        target_mesh.from_pydata(packed_rows(points,3),edges,faces)
        need(len(target_mesh.edges)==len(edges),"比例编辑原始边无法复现")
        # from_pydata sorts endpoint directions. Preserve authored native
        # direction as well as ID before connected graph propagation.
        for edge,ends in zip(target_mesh.edges,edges):
            need(tuple(sorted(edge.vertices))==tuple(sorted(ends)),"比例编辑原始边无法复现")
            if tuple(edge.vertices)!=ends:edge.vertices=ends
        # Validate only the synthetic copy. No repair of the authored object.
        need(not target_mesh.validate(verbose=False,clean_customdata=False),
             "比例编辑发现原始拓扑异常")
        target_mesh.update()
        need(len(target_mesh.vertices)==len(points)//3 and co_buffer(target_mesh)==points and
             [tuple(e.vertices) for e in target_mesh.edges]==edges and
             [tuple(f.vertices) for f in target_mesh.polygons]==faces,
             "比例编辑原始拓扑无法复现")
        check_loops=array('i',[0])*len(target_mesh.loops)
        target_mesh.loops.foreach_get('edge_index',check_loops)
        need(check_loops==loop_edges,"比例编辑原始面边索引无法复现")
        attr=target_mesh.attributes.new('Web Original ID','INT','POINT')
        attr.data.foreach_set('value',range(len(target_mesh.vertices)))
        probe=bpy.data.objects.new("Web Proportional Scratch",target_mesh)
        target_scene.collection.objects.link(probe)
        layer=target_scene.view_layers[0]
        layer.objects.active=probe
        probe.select_set(True,view_layer=layer)
        tools=target_scene.tool_settings
        tools.mesh_select_mode=(True,False,False)
        tools.transform_pivot_point='MEDIAN_POINT'
        tools.use_mesh_automerge=False
        tools.use_transform_correct_face_attributes=False
        tools.use_snap=False
        probe.matrix_world=obj.matrix_world.copy()
        layer.update()
        need(all(abs(a-b)<=1e-5 for ar,br in zip(probe.matrix_world,obj.matrix_world) for a,b in zip(ar,br)),
             "比例编辑无法复现原始对象矩阵")
        with context.temp_override(scene=target_scene,view_layer=layer,active_object=probe,object=probe):
            need(bpy.ops.transform.translate.poll(),"Blender 无法执行原生比例移动")
            need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),"Blender 无法进入隔离编辑模式")
            try:
                bm=bmesh.from_edit_mesh(target_mesh)
                bm.verts.ensure_lookup_table()
                provenance=bm.verts.layers.int.get('Web Original ID')
                need(provenance is not None and
                     all(v[provenance]==i for i,v in enumerate(bm.verts)),"比例编辑原始顶点索引改变")
                for sequence in (bm.faces,bm.edges,bm.verts):
                    for elem in sequence:elem.select=False
                for i in ids:bm.verts[i].select_set(True)
                bm.select_flush_mode()
                bmesh.update_edit_mesh(target_mesh)
                with context.temp_override(edit_object=probe):
                    result=bpy.ops.transform.translate(
                        'EXEC_DEFAULT',value=delta,orient_type='GLOBAL',orient_matrix_type='GLOBAL',
                        constraint_axis=(False,False,False),mirror=False,
                        use_proportional_edit=True,proportional_edit_falloff='SMOOTH',
                        proportional_size=radius,use_proportional_connected=connected,
                        use_proportional_projected=False,snap=False,use_snap_project=False,
                        use_automerge_and_split=False)
                    need('FINISHED' in result,"Blender 未执行原生比例移动")
            finally:
                if probe.mode=='EDIT':
                    need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),"Blender 无法退出隔离编辑模式")
        attr=target_mesh.attributes.get('Web Original ID')
        need(attr is not None and len(attr.data)==len(points)//3 and
             [a.value for a in attr.data]==list(range(len(points)//3)), "比例编辑原始顶点索引改变")
        need([tuple(sorted(e.vertices)) for e in target_mesh.edges]==ordered_edges and
             [tuple(f.vertices) for f in target_mesh.polygons]==faces and
             len(target_mesh.vertices)==len(points)//3, "比例编辑改变了隔离拓扑")
        check_loops=array('i',[0])*len(target_mesh.loops)
        target_mesh.loops.foreach_get('edge_index',check_loops)
        need(check_loops==loop_edges,"比例编辑改变了隔离面边索引")
        selected=set(ids)
        need(all(v.select==(v.index in selected) for v in target_mesh.vertices),"比例编辑原始选区改变")
        coords=co_buffer(target_mesh)
        need(all(math.isfinite(x) for x in coords),"比例编辑产生了非有限坐标")
        return coords
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if target_mesh is not None:bpy.data.meshes.remove(target_mesh)
        if target_scene is not None:bpy.data.scenes.remove(target_scene)


def _check_scope(obj, data, editable, selectable, limit, commit):
    block=proportional_move_block(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    return validate_request(obj.data,data,commit=commit)


def proportional_preview(obj,data, *, editable, selectable, limit):
    ids,radius,connected=_check_scope(obj,data,editable,selectable,limit,False)
    source=original_topology(obj.data)
    before=source[0]
    linear=obj.matrix_world.to_3x3()
    inv=linear.inverted()
    # Prefer the world axis with the strongest local signal to limit float
    # quantization. The sample is synthetic; actual commit uses actual delta.
    axis=max(range(3),key=lambda i:max(abs(v) for v in inv.col[i]))
    sample=tuple(SAMPLE if i==axis else 0. for i in range(3))
    after=_native_scratch(obj,ids,radius,connected,sample,source)
    member=set(ids)
    m=[tuple(row) for row in linear]
    weights=[]
    for i in range(len(before)//3):
        start=3*i
        x,y,z=(float(after[start+j])-float(before[start+j]) for j in range(3))
        world=[a*x+b*y+c*z for a,b,c in m]
        weight=world[axis]/SAMPLE
        need(math.isfinite(weight) and -WEIGHT_TOL<=weight<=1+WEIGHT_TOL and
             all(abs(v)<=WEIGHT_TOL*SAMPLE for j,v in enumerate(world) if j!=axis),
             "比例编辑原生权重精度不足")
        if i in member:
            need(abs(weight-1.)<=WEIGHT_TOL,"比例编辑选中顶点权重精度不足")
            weight=1.
        else:weight=max(0.,min(weight,1.))
        weights.append(weight)
    return {"object":obj.name,"ids":ids,"radius":radius,"connected":connected,
            "vertexCount":len(weights),"weights":weights}


def proportional_move(obj,data, *, editable, selectable, limit):
    ids,radius,connected=_check_scope(obj,data,editable,selectable,limit,True)
    source=original_topology(obj.data)
    before=source[0]
    coords=_native_scratch(obj,ids,radius,connected,tuple(data['delta']),source)
    need(world_admitted(coords,obj.matrix_world,WORLD_LIMIT),"比例编辑结果超出坐标范围")
    moved=sum(a!=b for a,b in zip(packed_rows(coords,3),packed_rows(before,3)))
    need(moved>0,"比例编辑没有可保存的原生位移")
    # Only position RNA is written on the original; native ID tables, other
    # attributes, UVs, native selection and object IDs are untouched.
    obj.data.vertices.foreach_set('co',coords)
    obj.data.update()
    return {"movedCount":moved}
