"""Native Blender Spin for a bounded, unambiguous complete directional wire."""
import math
import bpy
import bmesh
from mathutils import Vector, Quaternion
from individual_extrude import (local_id, attribute_schema, material_state, has_hidden,
    read_topology, _scale, _cycle, capture_attrs, roles, restore_roles, _check_attrs,
    MAX_PROJECT_MATERIALS)
LABEL="旋绕"
def need(ok,msg):
    if not ok:raise ValueError(LABEL+"："+msg)
def clean(e):return str(e).replace("独立面挤出",LABEL)

def source(obj,editable,selectable,limit,preview=False):
    need(not preview,"预览帧只读")
    need(obj is not None and obj.type=="MESH" and obj.data is not None and
         obj.mode=="OBJECT" and bpy.context.mode=="OBJECT" and not obj.data.is_editmode,
         "需要原始网格")
    m=obj.data
    need(local_id(obj) and local_id(m) and editable(obj) and selectable and not obj.hide_select and obj.visible_get(),
         "需要可见可写独占本地网格")
    need(not(obj.animation_data or m.animation_data or m.shape_keys or len(obj.modifiers) or obj.parent or len(obj.constraints)
             or len(obj.vertex_groups) or len(m.skin_vertices) or m.has_custom_normals or len(m.uv_layers)),
         "不支持已有UV、修改器、动画、父级、约束、蒙皮或自定义法线")
    need(not any(getattr(m,"use_mirror_"+a,False) for a in ("x","y","z","topology")) and
         not bpy.context.scene.tool_settings.use_mesh_automerge and not bpy.context.scene.tool_settings.use_mesh_automerge_and_split,
         "请关闭网格镜像编辑、自动合并与拆分")
    matrix=obj.matrix_world.copy();axes=[matrix.to_3x3().col[i].copy() for i in range(3)]
    lengths=[a.length for a in axes]
    need(all(math.isfinite(c) for row in matrix for c in row) and min(lengths)>1e-5 and
         max(lengths)<1e5 and max(lengths)-min(lengths)<=max(lengths)*2e-6 and
         matrix.to_3x3().determinant()>0 and all(abs(axes[i].dot(axes[j]))<=lengths[i]*lengths[j]*2e-6 for i in range(3) for j in range(i)),
         "要求有限、正向均匀缩放及旋转（无镜像或剪切）")
    t=read_topology(m);co,edges,faces,_,_=t
    n=len(co)
    need(2<=n<=min(16,limit) and len(edges)==n-1 and not faces and len(set(co))==n,"仅支持2–16点单一开放线链")
    attribute_schema(m);need(not has_hidden(m),"不支持隐藏元素")
    material_state(obj)
    # Directional edge incidence is intentional: the native spin face winding
    # follows original edge direction. Refuse mixed/reversed local edges.
    forward={};back={}
    for a,b in edges:
        need(a not in forward and b not in back,"线链必须连续同向、无分叉或反向连接")
        forward[a]=b;back[b]=a
    starts=set(range(n))-set(back)
    need(len(starts)==1,"线链起点不唯一")
    order=[next(iter(starts))]
    while order[-1] in forward:
        nxt=forward[order[-1]]
        need(nxt not in order,"线链不得闭合")
        order.append(nxt)
    need(len(order)==n,"线链不连续")
    pts,eps=_scale(co)
    need(all((pts[b]-pts[a]).length>eps for a,b in edges),"原始线段过短")
    return t,pts,eps,order,matrix

def spin_wire_block(obj,*,editable,selectable,limit,preview=False):
    try:source(obj,editable,selectable,limit,preview)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,IndexError) as e:
        return clean(e) if isinstance(e,ValueError) else LABEL+"：无法核验原始线链"
    return None

def native(obj,mode,steps,angle,center,axis,flip):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    selected=tuple(context.selected_objects);active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode);ok=False
    try:
        for o in selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(mode=="v",mode=="e",False)
        need(bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"} and tuple(context.objects_in_mode)==(obj,),"无法隔离编辑模式")
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.verts,bm.edges,bm.faces):
            for e in seq:e.select=False
        bm.select_history.clear()
        for e in (bm.verts if mode=="v" else bm.edges):e.select_set(True)
        bm.select_flush_mode();bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.spin('EXEC_DEFAULT',steps=steps,dupli=False,angle=math.radians(angle),
             use_auto_merge=False,use_normal_flip=flip,center=center,axis=axis)=={"FINISHED"},"Blender 未完成原生旋绕")
        ok=True
    finally:
        try:
            if obj.mode=="EDIT":need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"无法退出原生编辑模式")
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in context.selected_objects:o.select_set(False)
            for o in selected:o.select_set(True)
            layer.objects.active=active

def apply_spin_wire(obj,data,*,editable,selectable,limit):
    try:return _apply(obj,data,editable,selectable,limit)
    except ValueError as e:raise ValueError(clean(e)) from e
def _apply(obj,data,editable,selectable,limit):
    t,points,eps,order,matrix=source(obj,editable,selectable,limit);co,edges,faces,_,_=t;n=len(co);m=obj.data
    need(type(data)is dict and set(data)=={"mode","ids","axis","center","angle","steps","flipNormals"},"参数无效")
    mode,ids,axis,center,angle,steps,flip=(data[k]for k in ("mode","ids","axis","center","angle","steps","flipNormals"))
    need(mode in("v","e") and type(ids)is list and len(ids)==(n if mode=="v" else n-1) and
         all(type(i)is int and 0<=i<len(ids)for i in ids) and len(ids)==len(set(ids)),
         "须选择完整单一线链的所有顶点或边")
    need(axis in("X","Y","Z") and type(center)is list and len(center)==3 and
         all(type(c)in(int,float) and -10000<=c<=10000 and math.isfinite(c)for c in center) and
         type(angle)in(int,float) and 0<abs(angle)<=315 and math.isfinite(angle) and
         type(steps)is int and 1<=steps<=16 and 1<=abs(angle)/steps<=90 and type(flip)is bool,
         "轴、局部中心、角度或步数无效")
    c=Vector(center);a=Vector(tuple(float(i=="XYZ".index(axis))for i in range(3)))
    local=[p-c for p in points]
    ax=[p.dot(a)for p in local];rad=[p-a*z for p,z in zip(local,ax)]
    radii=[v.length for v in rad]
    eps=max(eps,max(radii)*2e-6,max(abs(v)for v in center)*3e-7)
    need(all(r>eps*16 for r in radii),"轮廓不能触及旋转轴")
    direction=rad[order[0]].normalized()
    need(all((r-direction*d).length<=eps and r.dot(direction)>0 for r,d in zip(rad,radii)),
         "全部轮廓必须处于轴的同一个径向半平面")
    def monotonic(values):
        diffs=[values[b]-values[a]for a,b in zip(order,order[1:])]
        return all(x>eps*16 for x in diffs) or all(x<-eps*16 for x in diffs)
    need(monotonic(ax) or monotonic(radii),"轮廓轴向或半径必须严格单调")
    vc=n*(steps+1);ec=(n-1)*(steps+1)+n*steps;fc=(n-1)*steps
    need(max(vc,ec,fc)<=limit,"结果超出编辑预算")
    # Precompute only an independent geometric acceptance reference, never
    # build geometry. Native operator creates all rings and quads.
    prediction=[[c+Quaternion(a,-math.radians(angle)*k/steps)@(p-c) for p in points] for k in range(steps+1)]
    prediction[0]=points
    need(all(abs(v)<=10000 for ring in prediction for p in ring for v in p),"旋绕目标坐标超限")
    flat=[p for ring in prediction for p in ring]
    need(all((flat[i]-flat[j]).length>eps*4 for i in range(len(flat)) for j in range(i)),"旋绕环间坐标过近")
    need(bpy.data.user_map(subset={m}).get(m)=={obj} and len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"需要原始网格独占")
    users={mat:mat.users for mat in bpy.data.materials}
    need(all(not obj.user_of_id(mat)for mat in users),"不支持对象潜在材质引用")
    attrs,oldroles,oldmat=capture_attrs(m),roles(m),material_state(obj)
    selected=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    cursor=bpy.context.scene.cursor.location.copy()
    native(obj,mode,steps,angle,matrix@c,(matrix.to_3x3()@a).normalized(),flip)
    need(obj.data==m and tuple(bpy.context.selected_objects)==selected and bpy.context.view_layer.objects.active==active and
         bpy.context.scene.cursor.location==cursor,"原生旋绕改变了对象范围或3D游标")
    nc,ne,nf,nle,refs=read_topology(m)
    need((len(nc),len(ne),len(nf))==(vc,ec,fc) and len(set(nc))==vc,"原生旋绕拓扑数量或坐标异常")
    need(all(p in nc for p in co),"原始线链坐标改变")
    np=[Vector(v)for v in nc];ringmap=[];used=set()
    for k,r in enumerate(prediction):
        row=[]
        for p in r:
            hits=[j for j,v in enumerate(np)if (v-p).length<=eps]
            need(len(hits)==1 and hits[0] not in used,"原生旋绕点不符合对应环位置")
            used.add(hits[0]);row.append(hits[0])
        ringmap.append(row)
    edge_lookup={frozenset(v):i for i,v in enumerate(ne)}
    face_lookup={_cycle(v):i for i,v in enumerate(nf)}
    def eid(a,b):
        j=edge_lookup.get(frozenset((a,b)));need(j is not None,"缺少原生环边或纵向边");return j
    olde={};oldv={i:ringmap[0][i]for i in range(n)}
    copies={d:[]for d in("POINT","EDGE","FACE","CORNER")}
    rings=[];all_edges=set();all_faces=set()
    for k,row in enumerate(ringmap):
        eids=[]
        for i,(u,v)in enumerate(edges):
            j=eid(row[u],row[v]);all_edges.add(j);eids.append(j)
            if k==0:olde[i]=j
            else:copies["EDGE"].append((i,j))
        rings.append(sorted(eids))
        if k==0:continue
        prev=ringmap[k-1]
        for i in range(n):
            copies["POINT"].append((i,row[i]));all_edges.add(eid(prev[i],row[i]))
        for u,v in edges:
            seq=(prev[u],prev[v],row[v],row[u])
            if flip:seq=tuple(reversed(seq))
            f=face_lookup.get(_cycle(seq));need(f is not None,"原生旋绕面绕向不符")
            all_faces.add(f)
    need(len(all_edges)==ec and len(all_faces)==fc,"原生旋绕环拓扑不完整")
    m.calc_loop_triangles()
    for tri in m.loop_triangles:
        x,y,z=(np[i]for i in tri.vertices)
        need((y-x).cross(z-x).length>eps*eps,"原生旋绕生成退化面")
    _check_attrs(m,attrs,{"POINT":oldv,"EDGE":olde,"FACE":{},"CORNER":{}},copies)
    restore_roles(m,oldroles)
    need(not has_hidden(m) and not m.has_custom_normals and len(m.uv_layers)==0 and
         material_state(obj)==oldmat and {mat:mat.users for mat in bpy.data.materials}==users,"原始属性或材质引用改变")
    need({v.index for v in m.vertices if v.select}==set(ringmap[-1]) and
         {e.index for e in m.edges if e.select}==set(rings[-1]) and not any(p.select for p in m.polygons) and
         tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(mode=="v",mode=="e",False),
         "原生选择不是仅最后一环")
    return {"sourceIds":sorted(ids),"mode":mode,"axis":axis,"center":center,"angle":angle,"steps":steps,"flipNormals":flip,
            "ringVertices":ringmap,"ringEdges":rings,"faces":sorted(all_faces),"selected":sorted(ringmap[-1] if mode=="v" else rings[-1])}
