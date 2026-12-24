"""Native Blender Bisect; deliberately bounded, convex closed shells only."""
import bpy
import bmesh
import math
from collections import Counter
from mathutils import Vector

BASE_ATTRIBUTES={'position','.edge_verts','.corner_vert','.corner_edge','.select_vert','.select_edge',
                 '.select_poly','.hide_vert','.hide_edge','.hide_poly','.uv_seam','sharp_edge','sharp_face','material_index'}

def need(ok,message):
    if not ok: raise ValueError(message)

# Verified native 5.3.1 schema. The seam flag is now named uv_seam, and
# three shared UV selection attributes replace the old per-map selections.
BASE_53={'position':('POINT','FLOAT_VECTOR'),'.edge_verts':('EDGE','INT32_2D'),
         '.corner_vert':('CORNER','INT'),'.corner_edge':('CORNER','INT'),
         '.select_vert':('POINT','BOOLEAN'),'.select_edge':('EDGE','BOOLEAN'),
         '.select_poly':('FACE','BOOLEAN'),'.hide_vert':('POINT','BOOLEAN'),
         '.hide_edge':('EDGE','BOOLEAN'),'.hide_poly':('FACE','BOOLEAN'),
         'uv_seam':('EDGE','BOOLEAN'),'sharp_edge':('EDGE','BOOLEAN'),
         'sharp_face':('FACE','BOOLEAN'),'material_index':('FACE','INT')}
SHARED_53={'.uv_select_vert':('CORNER','BOOLEAN'),'.uv_select_edge':('CORNER','BOOLEAN'),
           '.uv_select_face':('FACE','BOOLEAN')}

def schema_53(mesh, *, after=False):
    # Only the exact native, complete all-false group is supported. The
    # original clip proof does not define interpolation of authored UV
    # selections on new corners. Reject nonempty or malformed groups
    # instead of clearing or copying flags on our own.
    names={u.name for u in mesh.uv_layers}
    need(not names & (set(BASE_53)|set(SHARED_53)|{'.uv_seam'}),'平分 UV 图层名称冲突')
    domains={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    schema=BASE_53|SHARED_53|{name:('CORNER','FLOAT2')for name in names}
    present=set(a.name for a in mesh.attributes)
    shared=present&set(SHARED_53)
    need(shared in (set(),set(SHARED_53)) and (not shared or bool(names)),
         '平分不支持缺失或无 UV 的原生共享选择属性')
    if after:
        need(shared==(set(SHARED_53)if names else set()),'原生平分意外改变了共享 UV 选择属性结构')
    need(names<=present,'平分原始 UV 数据缺失')
    for a in mesh.attributes:
        need(schema.get(a.name)==(a.domain,a.data_type) and len(a.data)==domains[a.domain],
             '平分原生属性异常或包含不支持的自定义属性：'+a.name)
        if a.name in SHARED_53:
            need(not any(row.value for row in a.data),'平分暂不支持非空共享 UV 选择，未写入')
        if a.name in ('.hide_vert','.hide_edge','.hide_poly'):
            need(not any(row.value for row in a.data),'平分不支持隐藏网格元素，未写入')
        if a.name=='uv_seam':
            need(all(row.value==edge.use_seam for row,edge in zip(a.data,mesh.edges)),
                 '平分原生 UV 接缝属性与边标记不符')

def uv_rows(mesh,name):
    if bpy.app.version==(5,3,1):
        return tuple(tuple(item.vector)for item in mesh.attributes[name].data)
    return tuple(tuple(item.uv)for item in mesh.uv_layers[name].data)

def topology(mesh):
    points=[v.co.copy() for v in mesh.vertices]
    edges=[tuple(e.vertices) for e in mesh.edges]
    faces=[tuple(p.vertices) for p in mesh.polygons]
    return points,edges,faces

def epsilon(points):
    return max(1e-7,max(abs(x) for v in points for x in v)*3e-7,
               max((v-points[0]).length for v in points)*2e-6)

def scope(obj,editable,selectable,limit):
    mesh=obj.data
    need(editable(obj) and selectable and obj.visible_get() and not obj.hide_select and obj.mode=='OBJECT' and
         bpy.context.mode=='OBJECT' and not obj.modifiers and not obj.animation_data and not mesh.animation_data and
         not obj.constraints and not obj.parent and not mesh.has_custom_normals and not obj.vertex_groups and
         not mesh.skin_vertices and not mesh.use_mirror_x and not mesh.use_mirror_y and not mesh.use_mirror_z and
         not mesh.use_mirror_topology,'平分仅支持可写原始网格（无修改器、动画、对称、组、自定义法线或父级）')
    matrix=obj.matrix_world
    determinant=matrix.to_3x3().determinant()
    need(all(math.isfinite(v) for row in matrix for v in row) and math.isfinite(determinant) and determinant>1e-10,
         '平分需要可逆、无镜像翻转的有限物体矩阵')
    tools=bpy.context.scene.tool_settings
    need(not tools.use_mesh_automerge and not tools.use_mesh_automerge_and_split,'平分需要关闭自动合并')
    need(4<=len(mesh.vertices)<=min(limit,128) and 6<=len(mesh.edges)<=min(limit,384) and
         4<=len(mesh.polygons)<=min(limit,128) and len(mesh.loops)<=1024,'平分首版仅支持小型闭合壳')
    need(not any(v.hide for v in mesh.vertices) and not any(e.hide for e in mesh.edges) and
         not any(f.hide for f in mesh.polygons),'平分首版不支持隐藏元素')
    need(len(mesh.uv_layers)<=2,'平分首版最多支持两个 UV 图层')
    names={u.name for u in mesh.uv_layers}
    if bpy.app.version==(5,3,1):
        schema_53(mesh)
    else:
        need(all(a.name in BASE_ATTRIBUTES|names for a in mesh.attributes),'平分首版暂不支持自定义网格属性或 UV 固定点')
    need(all(s.link=='DATA' for s in obj.material_slots) and
         all(0<=p.material_index<max(1,len(mesh.materials)) for p in mesh.polygons),'平分原始材质槽无效')
    points,edges,faces=topology(mesh)
    need(all(math.isfinite(x) and abs(x)<=10000 for v in points for x in v),'平分原始坐标无效')
    eps=epsilon(points)
    need(all((v-w).length>eps*16 for i,v in enumerate(points) for w in points[i+1:]),'平分原始点太近或重复')
    refs=Counter();direction=Counter()
    for p,f in zip(mesh.polygons,faces):
        need(3<=len(f)<=8 and len(set(f))==len(f),'平分原面必须为凸平面3–8边面')
        normal=p.normal;origin=points[f[0]]
        need(normal.length>.9 and all(abs((points[i]-origin).dot(normal))<=eps for i in f) and
             all((v-origin).dot(normal)<=eps for v in points),'平分需要朝外的凸平面闭壳')
        for i,a in enumerate(f):
            b=f[(i+1)%len(f)];edge=points[b]-points[a]
            need(all((points[k]-points[a]).dot(normal.cross(edge.normalized()))>eps for k in f if k not in (a,b)),
                 '平分原面必须严格凸')
            refs[frozenset((a,b))]+=1;direction[(a,b)]+=1
    need(len(refs)==len(edges) and len({frozenset(e) for e in edges})==len(edges) and
         all(refs[frozenset((a,b))]==2 and direction[(a,b)]==direction[(b,a)]==1 for a,b in edges) and
         set(v for e in edges for v in e)==set(range(len(points))) and len(points)-len(edges)+len(faces)==2,
         '平分需要单一闭合流形壳')
    # Reachability proves the shell is a single connected component.
    seen={0}
    while True:
        extended=seen|{b for a,b in edges if a in seen}|{a for a,b in edges if b in seen}
        if extended==seen:break
        seen=extended
    need(len(seen)==len(points),'平分需要单一连接壳')
    origin=points[0]
    volume=sum((points[f[0]]-origin).dot((points[f[k]]-origin).cross(points[f[k+1]]-origin))/6
               for f in faces for k in range(1,len(f)-1))
    need(math.isfinite(volume) and volume>eps**3*64,'平分原始闭壳体积必须为正')
    uv={u.name:uv_rows(mesh,u.name) for u in mesh.uv_layers}
    need(all(math.isfinite(x) for values in uv.values() for row in values for x in row),'平分 UV 无效')
    return points,edges,faces,eps,uv

def bisect_block(obj,*,editable,selectable,limit,preview=False):
    if preview:return '预览帧不能平分原始网格'
    try:scope(obj,editable,selectable,limit)
    except (ValueError,RuntimeError,AttributeError,IndexError) as exc:return str(exc) if isinstance(exc,ValueError) else '无法验证平分原始网格'
    return None

def native(obj,axis,offset,keep,fill,eps):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    selected=tuple(context.selected_objects);active=layer.objects.active;old_mode=tuple(tools.mesh_select_mode)
    success=False
    try:
        for ob in selected:ob.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and tuple(context.objects_in_mode)==(obj,),
             '无法隔离平分网格')
        bpy.ops.mesh.select_all(action='SELECT')
        direction=[0.0]*3;direction[axis]=1.0
        center=[0.0]*3;center[axis]=offset
        # The operator RNA plane is in world coordinates (Blender converts
        # back to edit-mesh space). Transform point and covector separately.
        world_center=obj.matrix_world@Vector(center)
        world_normal=(obj.matrix_world.inverted().transposed().to_3x3()@Vector(direction)).normalized()
        need(bpy.ops.mesh.bisect(plane_co=world_center,plane_no=world_normal,threshold=eps,
            use_fill=fill,clear_inner=keep=='POSITIVE',clear_outer=keep=='NEGATIVE')=={'FINISHED'},'原生 Blender 未完成平分')
        tools.mesh_select_mode=(False,True,False)
        success=True
    finally:
        if obj.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
        if not success:tools.mesh_select_mode=old_mode
        for ob in context.selected_objects:ob.select_set(False)
        for ob in selected:ob.select_set(True)
        layer.objects.active=active

def cycle(values):
    row=tuple(values);return min(row[i:]+row[:i] for i in range(len(row)))

def apply_bisect(obj,data,*,editable,selectable,limit):
    points,edges,faces,eps,uv=scope(obj,editable,selectable,limit)
    need(type(data)is dict and set(data)=={'mode','ids','axis','offset','keep','fill'} and data['mode']=='f',
         '平分参数无效')
    ids=data['ids'];axis=data['axis'];offset=data['offset'];keep=data['keep'];fill=data['fill']
    need(type(ids)is list and len(ids)==len(faces) and all(type(x)is int for x in ids) and
         set(ids)==set(range(len(faces))), '平分必须全选闭壳原始面')
    need(axis in ('X','Y','Z') and type(offset) in (float,int) and math.isfinite(offset) and
         keep in ('BOTH','NEGATIVE','POSITIVE') and type(fill)is bool and not (keep=='BOTH' and fill),'平分参数无效')
    j='XYZ'.index(axis)
    signs=[v[j]-offset for v in points]
    need(min(signs)<-eps*16 and max(signs)>eps*16 and all(abs(v)>eps*16 for v in signs),'切面必须严格穿过内部并避开原始顶点')
    mesh=obj.data
    # Compute a certificate to verify native output, never use it to generate geometry.
    all_pts=list(points);cross={};old_mark={tuple(sorted(e.vertices)):(e.use_seam,e.use_edge_sharp) for e in mesh.edges}
    for a,b in edges:
        if signs[a]*signs[b]<0:
            t=-signs[a]/(signs[b]-signs[a]);cross[frozenset((a,b))]=len(all_pts);all_pts.append(points[a].lerp(points[b],t))
    ring=set(cross.values());need(len(ring)>=3 and len(ring)<=128,'原始切环无效')
    need(len(all_pts)<=limit,'平分结果将超限')
    keep_sides=(-1,1) if keep=='BOTH' else ((-1,)if keep=='NEGATIVE' else (1,))
    expected={}
    for f,poly in zip(faces,mesh.polygons):
        for side in keep_sides:
            clip=[];source_uv={}
            for k,a in enumerate(f):
                b=f[(k+1)%len(f)]
                if signs[a]*side>0:
                    clip.append(a)
                    source_uv[a]={name:rows[poly.loop_start+k] for name,rows in uv.items()}
                if signs[a]*signs[b]<0:
                    cut=cross[frozenset((a,b))];clip.append(cut)
                    t=-signs[a]/(signs[b]-signs[a])
                    source_uv[cut]={name:tuple(x+(y-x)*t for x,y in zip(rows[poly.loop_start+k],rows[poly.loop_start+(k+1)%len(f)]))
                                    for name,rows in uv.items()}
            if clip:expected[cycle(clip)]=(poly.material_index,poly.use_smooth,source_uv)
    original_mat=tuple(mesh.materials);uv_roles=tuple((u.name,u.active_render,u.active_clone) for u in mesh.uv_layers);active_uv=mesh.uv_layers.active_index
    retained=set(range(len(points))) if keep=='BOTH' else {i for i,s in enumerate(signs) if s*keep_sides[0]>0}
    native(obj,j,offset,keep,fill,eps)
    if bpy.app.version==(5,3,1):
        schema_53(mesh,after=True)
    final_uv={u.name:uv_rows(mesh,u.name) for u in mesh.uv_layers}
    np,ne,nf=topology(mesh)
    need(len(np)==len(retained)+len(ring),'原生平分点数不符')
    mapping={}
    for i,p in enumerate(np):
        hits=[k for k in retained|ring if (all_pts[k]-p).length<=eps and (k in ring or tuple(all_pts[k])==tuple(p))]
        need(len(hits)==1 and hits[0] not in mapping.values(),'原生平分坐标或点映射不符')
        mapping[i]=hits[0]
    cap=[];matched=set()
    need(tuple(mesh.materials)==original_mat and tuple((u.name,u.active_render,u.active_clone) for u in mesh.uv_layers)==uv_roles and
         mesh.uv_layers.active_index==active_uv,'原生平分改变了材质或 UV 角色')
    for p,f in zip(mesh.polygons,nf):
        logical=tuple(mapping[i] for i in f)
        need(p.area>eps*eps,'原生平分产生退化面')
        if set(logical)==ring:
            need(fill and keep!='BOTH' and p.normal[j]*keep_sides[0]<-.999,'原生封盖绕向错误')
            cap.append(p.index);continue
        key=cycle(logical);need(key in expected and key not in matched,'原生平分面循环不符')
        matched.add(key)
        mat,smooth,wants=expected[key]
        need((p.material_index,p.use_smooth)==(mat,smooth),'原生平分改变了源面材质或着色')
        for k,v in enumerate(logical):
            for name,uv_want in wants[v].items():
                got=final_uv[name][p.loop_start+k]
                need(all(abs(a-b)<=max(2e-5,abs(b)*2e-6) for a,b in zip(got,uv_want)),'原生平分 UV 插值不符')
    need(matched==set(expected) and len(cap)==int(fill),'原生平分面或封盖数量不符')
    refs=Counter(frozenset((a,f[(k+1)%len(f)])) for f in nf for k,a in enumerate(f))
    cut_edges=[];new_verts={i for i,x in mapping.items() if x in ring}
    for e,(a,b) in zip(mesh.edges,ne):
        logical=frozenset((mapping[a],mapping[b]))
        if logical<=ring:
            cut_edges.append(e.index)
            need(refs[frozenset((a,b))]==(2 if fill or keep=='BOTH' else 1),'原生切环连接不符')
        else:
            want=None
            if not logical&ring:want=old_mark.get(tuple(sorted(logical)))
            else:
                old=next((ends for ends,n in cross.items() if n in logical),None)
                if old and len(old&logical)==1:want=old_mark.get(tuple(sorted(old)))
            need(want is not None and refs[frozenset((a,b))]==2 and (e.use_seam,e.use_edge_sharp)==want,'原生平分改变了边连接或边标记')
    need(len(cut_edges)==len(ring) and len(refs)==len(ne) and
         set(cut_edges)=={e.index for e in mesh.edges if e.select} and new_verts=={v.index for v in mesh.vertices if v.select},
         '原生切环或边选区不符')
    need(all(math.isfinite(x) for rows in final_uv.values() for d in rows for x in d),'原生封盖 UV 无效')
    return {'axis':axis,'offset':offset,'keep':keep,'fill':fill,'vertices':sorted(new_verts),'edges':sorted(cut_edges),'capFaces':cap}
