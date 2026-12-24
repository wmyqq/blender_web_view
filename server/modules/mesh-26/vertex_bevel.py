"""Vertex bevel isolated native scope. Shared archive transaction handles rollback."""
from array import array
from collections import Counter
import math

import bpy
import bmesh
from mathutils import Vector

def need(ok,msg):
    if not ok:raise ValueError(msg)


MAX_VERTS=128
MAX_ATTR_CELLS=1_000_000
MAX_PROJECT_MATERIALS=4096
SELECTION={".select_vert":"POINT",".select_edge":"EDGE",".select_poly":"FACE"}
HIDDEN={".hide_vert":"POINT",".hide_edge":"EDGE",".hide_poly":"FACE"}
TYPES={"BOOLEAN":("value",1),"INT":("value",1),"INT8":("value",1),
       "FLOAT":("value",1),"FLOAT_VECTOR":("vector",3),"FLOAT2":("vector",2),
       "FLOAT_COLOR":("color",4),"BYTE_COLOR":("color_srgb",4),
       "INT32_2D":("value",2)}
BUILTIN_NEW={"material_index":("FACE","INT"),"sharp_face":("FACE","BOOLEAN"),
             "sharp_edge":("EDGE","BOOLEAN"),".corner_vert":("CORNER","INT"),
             ".corner_edge":("CORNER","INT")}


# Exact native 5.3.1 mesh/BMesh shared UV selection schema. The new topology
# of this operation has no proof for authored true UV selections; refuse
# those before performing the native edit rather than clearing/copying flags.
SHARED_53={".uv_select_vert":("CORNER","BOOLEAN"),
           ".uv_select_edge":("CORNER","BOOLEAN"),
           ".uv_select_face":("FACE","BOOLEAN")}


def shared_schema_53(mesh,schema,*,after=False):
    if bpy.app.version!=(5,3,1):return
    present=set(schema)&set(SHARED_53)
    need(present in (set(),set(SHARED_53)) and (not present or bool(mesh.uv_layers)),
         "顶点倒角不支持部分或无 UV 的原生共享选择属性")
    for name in present:
        need(schema[name]==SHARED_53[name],
             "顶点倒角原生共享 UV 选择属性类型或域不符")
        need(all(row.value is False for row in mesh.attributes[name].data),
             "顶点倒角暂不支持非空共享 UV 选择，未写入")
    need(".uv_seam" not in schema and
         ("uv_seam" not in schema or schema["uv_seam"]==("EDGE","BOOLEAN")),
         "顶点倒角原生 UV 接缝属性类型或域不符")
    if after:
        need(present==(set(SHARED_53)if mesh.uv_layers else set()),
             "顶点倒角结果共享 UV 选择属性结构异常，未保存")


def local_id(value):
    return (value.library is None and value.override_library is None and value.is_editable
            and not value.is_evaluated and not value.is_runtime_data and not value.is_missing)


def sizes(mesh):
    return len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops)


def domain_sizes(mesh):
    v,e,f,l=sizes(mesh)
    return {"POINT":v,"EDGE":e,"FACE":f,"CORNER":l}


def attribute_schema(mesh):
    domains=domain_sizes(mesh);count=0;schema={}
    for a in mesh.attributes:
        need(a.domain in domains and a.data_type in TYPES and len(a.data)==domains[a.domain],
             "顶点倒角暂不支持异常或其他类型的网格属性")
        if a.name in SELECTION or a.name in HIDDEN:
            domain=(SELECTION|HIDDEN)[a.name]
            need(a.domain==domain and a.data_type=="BOOLEAN","顶点倒角原始隐藏或选择属性异常")
        if a.name=="material_index":
            need(a.domain=="FACE" and a.data_type=="INT","顶点倒角原始材质索引属性异常")
        count+=len(a.data)*TYPES[a.data_type][1]
        need(count<=MAX_ATTR_CELLS,"顶点倒角原始属性核验超过上限")
        schema[a.name]=(a.domain,a.data_type)
    shared_schema_53(mesh,schema)
    return schema


def has_hidden(mesh):
    for name in HIDDEN:
        a=mesh.attributes.get(name)
        if a is None:continue
        buf=bytearray(len(a.data))
        if buf:a.data.foreach_get("value",buf)
        if any(buf):return True
    return False


def material_state(obj):
    mesh=obj.data
    count=len(mesh.materials)
    need(count<=128 and len(obj.material_slots)==count,"顶点倒角原始材质槽异常")
    active=obj.active_material_index
    need((active==0 if count==0 else 0<=active<count),"顶点倒角原生活动材质槽无效")
    rows=[]
    for m,slot in zip(mesh.materials,obj.material_slots):
        # First card preserves only DATA-linked original slot semantics.
        need(slot.link=="DATA" and slot.material==m,"顶点倒角暂不支持对象材质覆盖")
        need(m is None or local_id(m),"顶点倒角暂不支持链接或库覆写材质")
        rows.append((slot.link,m,slot.material))
    raw=mesh.attributes.get("material_index")
    if raw is not None:
        need(raw.domain=="FACE" and raw.data_type=="INT" and len(raw.data)==len(mesh.polygons),
             "顶点倒角原始材质索引属性异常")
        buf=array('i',[0])*len(raw.data)
        if buf:raw.data.foreach_get("value",buf)
        need(all(0<=v<max(1,count) for v in buf),"顶点倒角原始材质索引超出原槽范围")
    return active,tuple(rows)


def vertex_bevel_scope(obj, *, editable, selectable, limit, preview=False):
    if preview:return "预览帧不能进行顶点倒角"
    if (obj is None or obj.type!="MESH" or obj.mode!="OBJECT" or bpy.context.mode!="OBJECT"
            or obj.data is None or obj.data.is_editmode):
        return "顶点倒角仅支持原始网格对象"
    mesh=obj.data
    if (not local_id(obj) or not local_id(mesh) or not editable(obj) or not selectable
            or obj.hide_select or not obj.visible_get()):
        return "顶点倒角仅支持可见可选、独占本地网格，不支持链接或库覆写"
    if (obj.animation_data or mesh.animation_data or mesh.shape_keys or len(obj.modifiers)
            or obj.parent or len(obj.constraints)):
        return "顶点倒角暂不支持有修改器、父级、约束、动画或形态键的网格"
    if len(obj.vertex_groups) or len(mesh.skin_vertices):
        return "顶点倒角首版暂不支持顶点组或蒙皮属性"
    if bpy.context.scene.tool_settings.use_mesh_automerge or bpy.context.scene.tool_settings.use_mesh_automerge_and_split:
        return "请关闭自动合并与自动拆分后进行顶点倒角"
    if mesh.has_custom_normals:
        return "顶点倒角暂不支持自定义角法线"
    if any(getattr(mesh,"use_mirror_"+a,False) for a in ("x","y","z","topology")):
        return "请关闭网格编辑对称后进行顶点倒角"
    m=obj.matrix_world
    determinant=m.to_3x3().determinant()
    if not all(math.isfinite(c) for row in m for c in row) or not math.isfinite(determinant) or determinant<=1e-10:
        return "顶点倒角要求有限、可逆且无镜像翻转的物体变换"
    v,e,f,l=sizes(mesh)
    if not (4<=v<=min(128,limit) and 6<=e<=min(256,limit) and 4<=f<=min(128,limit)) or l>min(1024,limit*4):
        return "顶点倒角需要满足编辑上限的小型封闭凸壳"
    try:
        attribute_schema(mesh)
        need(not has_hidden(mesh),"顶点倒角首版不支持含隐藏元素的网格")
        material_state(obj)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else "无法核查顶点倒角原始属性"
    return None


def _value(item,field,n):
    x=getattr(item,field)
    value=tuple(x) if n!=1 else x
    vs=value if n!=1 else (value,)
    need(len(vs)==n and all(type(a) in (int,float,bool) and math.isfinite(a) for a in vs),
         "顶点倒角原生属性存在非有限数据")
    return value


def capture_attrs(mesh):
    schema=attribute_schema(mesh);records={}
    for name,(domain,kind) in schema.items():
        if name in SELECTION:continue
        field,n=TYPES[kind]
        records[name]=(domain,kind,[_value(x,field,n) for x in mesh.attributes[name].data])
    return records


def roles(mesh):
    generic=mesh.attributes.active
    colors=mesh.color_attributes
    c=colors.active_color;ri=colors.render_color_index
    return (generic.name if generic else None,
            (c.name if c else None,colors[ri].name if 0<=ri<len(colors) else None,colors.default_color_name),
            (mesh.uv_layers.active_index,tuple((u.name,u.active_render,u.active_clone) for u in mesh.uv_layers)))


def restore_roles(mesh,wanted):
    name,(active,render,default),uv=wanted
    current=roles(mesh)
    if current[0]!=name:
        a=mesh.attributes.get(name) if name is not None else None
        need(name is None or a is not None,"无法恢复原生活动网格属性")
        mesh.attributes.active=a
    colors=mesh.color_attributes
    cur=roles(mesh)[1]
    if cur[0]!=active:
        a=colors.get(active) if active is not None else None
        need(active is None or a is not None,"无法恢复原生活动颜色属性")
        colors.active_color=a
    if cur[1]!=render:
        i=colors.find(render) if render is not None else -1
        need(render is None or i>=0,"无法恢复原生渲染颜色属性")
        colors.render_color_index=i
    if cur[2]!=default:colors.default_color_name=default
    need(roles(mesh)==wanted,"顶点倒角改变了原始属性或UV角色，未保存")


def read_topology(mesh):
    coordinates=[tuple(v.co) for v in mesh.vertices]
    need(all(math.isfinite(c) and abs(c)<=10000 for p in coordinates for c in p),"顶点倒角原始坐标无效")
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(s)==2 and all(0<=x<len(coordinates) for x in s) for s in ordered)
         and len(set(ordered))==len(edges),"顶点倒角原始边拓扑异常")
    faces=[];cycles=set();refs=[[] for _ in edges];loop_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices)
        start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coordinates) for i in vs),
             "顶点倒角原始面循环异常")
        key=frozenset(vs);need(key not in cycles,"顶点倒角暂不支持重复面")
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),
                 "顶点倒角原始面边索引异常")
            refs[e].append((p.index,a,b));es.append(e)
        faces.append(vs);loop_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),"顶点倒角原始面循环异常")
    for rr in refs:
        need(len(rr)<=2 and (len(rr)<2 or rr[0][1:]==tuple(reversed(rr[1][1:]))),
             "顶点倒角暂不支持非流形边或不连续的原始绕向")
    return coordinates,edges,faces,loop_edges,refs


def read_metadata(mesh):
    return ([v.hide for v in mesh.vertices],
            [(e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges],
            [(p.hide,p.material_index,p.use_smooth) for p in mesh.polygons])



def _cycle(items):
    z=tuple(items)
    return min(z[i:]+z[:i] for i in range(len(z)))


def _connected(refs,count):
    need(all(len(r)==2 for r in refs),"顶点倒角仅支持封闭流形网格")
    links=[set() for _ in range(count)]
    for r in refs:
        a,b=r[0][0],r[1][0]
        links[a].add(b);links[b].add(a)
    seen={0};stack=[0]
    while stack:
        for i in links[stack.pop()]-seen:
            seen.add(i);stack.append(i)
    need(len(seen)==count,"顶点倒角仅支持单一连通凸壳")


def _closed(topo):
    coords,edges,faces,_,refs=topo
    need(len(set(coords))==len(coords) and len(coords)-len(edges)+len(faces)==2,
         "顶点倒角需要无重复点的单一封闭壳")
    need({i for e in edges for i in e}==set(range(len(coords))),"顶点倒角暂不支持松散点")
    _connected(refs,len(faces))


def _scale(coords):
    p=[Vector(v) for v in coords]
    span=max((v-p[0]).length for v in p)
    eps=max(1e-7,span*2e-6,max(abs(x) for v in coords for x in v)*3e-7)
    need(math.isfinite(span) and span>eps*16,"顶点倒角原始尺度或精度不足")
    return p,eps


def _plane_polygon(p,face,eps):
    a=p[face[0]]
    n=Vector((0,0,0))
    for k in range(1,len(face)-1):n+=(p[face[k]]-a).cross(p[face[k+1]]-a)
    need(n.length>eps*eps,"顶点倒角遇到退化面")
    n.normalize()
    need(all(abs((p[i]-a).dot(n))<=eps for i in face),"顶点倒角原始面需共平面")
    for i,b in enumerate(face):
        c=face[(i+1)%len(face)];d=p[c]-p[b]
        need(d.length>eps and all((p[j]-p[b]).dot(n.cross(d.normalized()))>eps
              for j in face if j not in (b,c)),"顶点倒角需要严格凸面和非退化边")
    need(all((v-a).dot(n)<=eps for v in p),"顶点倒角原始网格不是凸壳")
    return a,n


def _tri_volume(mesh,topo,points,eps):
    # Blender's actual tessellation; validate it and test support of every
    # triangle rather than assuming the native multi-segment cap is planar.
    mesh.calc_loop_triangles()
    faces=topo[2];counts=Counter();vol=0.0
    center=sum(points,Vector((0,0,0)))/len(points)
    for t in mesh.loop_triangles:
        f=t.polygon_index;vs=tuple(t.vertices)
        need(0<=f<len(faces) and len(set(vs))==3 and set(vs)<=set(faces[f]),"原生倒角三角化索引异常")
        counts[f]+=1
        a,b,c=(points[i] for i in vs)
        n=(b-a).cross(c-a)
        need(n.length>eps*eps,"原生倒角三角面退化")
        n.normalize()
        need(all((v-a).dot(n)<=eps for v in points),"原生倒角结果不是凸壳，未保存")
        vol+=(a-center).dot((b-center).cross(c-center))/6.0
    need(all(counts[i]==len(f)-2 for i,f in enumerate(faces)) and math.isfinite(vol) and vol>eps**3,
         "原生倒角壳体体积或三角化异常")
    return vol


def _source(mesh):
    topo=read_topology(mesh);_closed(topo)
    p,eps=_scale(topo[0])
    planes=[_plane_polygon(p,f,eps) for f in topo[2]]
    volume=_tri_volume(mesh,topo,p,eps)
    return topo,p,eps,planes,volume


def vertex_bevel_block(obj,*,editable,selectable,limit,preview=False):
    block=vertex_bevel_scope(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    if block:return block
    try:
        _source(obj.data)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else "无法核查顶点倒角原始凸壳"
    return None


def _native(obj,vertex,offset,segments):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_selected=tuple(context.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    completed=False;mesh=obj.data
    try:
        for o in context.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(True,False,False)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入原生顶点倒角编辑模式")
        need(tuple(context.objects_in_mode)==(obj,),"无法隔离单一原生顶点倒角对象")
        bm=bmesh.from_edit_mesh(mesh)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear();bm.verts[vertex].select_set(True);bm.select_history.add(bm.verts[vertex])
        bm.select_flush_mode();bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.bevel.poll(),"Blender 无法执行原生顶点倒角")
        result=bpy.ops.mesh.bevel('EXEC_DEFAULT',offset=offset,offset_type='OFFSET',profile_type='SUPERELLIPSE',
             segments=segments,profile=.5,affect='VERTICES',clamp_overlap=False,material=-1,loop_slide=True,
             mark_seam=False,mark_sharp=False,harden_normals=False,face_strength_mode='NONE',
             miter_outer='SHARP',miter_inner='SHARP',vmesh_method='ADJ')
        need(result=={'FINISHED'},"Blender 未完成原生顶点倒角")
        completed=True
    finally:
        if obj.mode=='EDIT':
            need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出原生顶点倒角编辑模式")
        if not completed:tools.mesh_select_mode=old_mode
        for o in context.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active


def _verify_mapped_attrs(mesh,old,mappings):
    schema=attribute_schema(mesh)
    shared_schema_53(mesh,schema,after=True)
    for name,(domain,kind,values) in old.items():
        need(schema.get(name)==(domain,kind),"顶点倒角改变了原始属性类型或删除属性")
        field,n=TYPES[kind];data=mesh.attributes[name].data
        # These are explicitly proven through native loop/edge topology, not
        # raw integer comparison after destructive index rebuilding.
        if name not in (".edge_verts",".corner_vert",".corner_edge"):
            need(all(_value(data[j],field,n)==values[i] for i,j in mappings[domain].items()),
                 "顶点倒角改变了原始保留网格属性: "+name)
        for row in data:_value(row,field,n)
    for name,(domain,kind) in schema.items():
        if name in SELECTION or name in old:continue
        if bpy.app.version==(5,3,1) and name in SHARED_53:
            # shared_schema_53 already certified all three types, domain
            # lengths, UV presence and every bit false. Only wholly absent
            # previous group may be added; no blanket builtin allowance.
            need(not(set(old)&set(SHARED_53)),
                 "原生共享 UV 选择属性不是完整新增组，未保存")
            continue
        need(BUILTIN_NEW.get(name)==(domain,kind),"顶点倒角新增了意外网格属性")
        field,n=TYPES[kind]
        for row in mesh.attributes[name].data:_value(row,field,n)


def apply_vertex_bevel(obj,data,*,editable,selectable,limit):
    block=vertex_bevel_scope(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    mesh=obj.data
    need(type(data) is dict and set(data)=={"mode","ids","offset","segments"} and data["mode"]=="v",
         "顶点倒角参数无效")
    ids=data["ids"];offset=data["offset"];seg=data["segments"]
    need(type(ids) is list and len(ids)==1 and type(ids[0]) is int and 0<=ids[0]<len(mesh.vertices)
         and type(offset) in (int,float) and math.isfinite(offset) and type(seg) is int and seg in (1,2),
         "顶点倒角仅支持单个原始点、有效宽度和1–2段")
    target=ids[0]
    topo,p,eps,planes,old_volume=_source(mesh)
    coords,edges,faces,loop_edges,refs=topo
    neighbor=[e[0] if e[1]==target else e[1] for e in edges if target in e]
    incident=[i for i,f in enumerate(faces) if target in f]
    need(len(neighbor)==len(incident)==3,"顶点倒角仅支持三棱凸点")
    length=min((p[j]-p[target]).length for j in neighbor)
    need(eps*16<offset<=length*.25,"顶点倒角宽度必须大于精度下限且不超过最短相邻边的1/4")
    nnew,ecap,fcap=(3,3,1) if seg==1 else (7,9,3)
    need(max(len(coords)+nnew-1,len(edges)+ecap,len(faces)+fcap)<=limit,"顶点倒角将超过编辑预算")
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"顶点倒角需要独立网格且无外部引用")
    need(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"项目材质超过核查上限")
    material_users={m:m.users for m in bpy.data.materials}
    need(all(not obj.user_of_id(m) for m in material_users),"顶点倒角暂不支持对象潜在材质引用")
    attrs=capture_attrs(mesh);oldroles=roles(mesh);oldmat=material_state(obj);meta=read_metadata(mesh)
    old_selection=tuple(bpy.context.selected_objects);old_active=bpy.context.view_layer.objects.active
    _native(obj,target,offset,seg)
    need(obj.data==mesh and bpy.context.mode=="OBJECT" and
         tuple(bpy.context.selected_objects)==old_selection and bpy.context.view_layer.objects.active==old_active,
         "顶点倒角改变了对象范围")
    nt=read_topology(mesh);_closed(nt)
    nc,ne,nf,nle,nrefs=nt
    need((len(nc)-len(coords),len(ne)-len(edges),len(nf)-len(faces))==(nnew-1,ecap,fcap),"原生顶点倒角未生成预期拓扑")
    np=[Vector(v) for v in nc];lookup={c:i for i,c in enumerate(nc)}
    need(coords[target] not in lookup and all(c in lookup for i,c in enumerate(coords) if i!=target),
         "顶点倒角改变了其他原始顶点")
    vm={i:lookup[c] for i,c in enumerate(coords) if i!=target}
    newverts=set(range(len(nc)))-set(vm.values())
    need(len(newverts)==nnew and all((np[j]-a).dot(n)<=eps for j in newverts for a,n in planes),
         "顶点倒角新增顶点超出原始凸壳")
    need(all((np[i]-np[j]).length>eps for i in newverts for j in range(len(np)) if i!=j),
         "顶点倒角新点过近或退化")
    # Every rail has exactly one new endpoint at requested offset; actual
    # native coordinate is float32, compare to scale-aware tolerance.
    rail={}
    for j in neighbor:
        want=p[target]+(p[j]-p[target]).normalized()*offset
        hits=[i for i in newverts if (np[i]-want).length<=eps]
        need(len(hits)==1,"顶点倒角实际滑移轨道或宽度不符")
        rail[j]=hits[0]
    need(len(set(rail.values()))==3,"顶点倒角轨道端点重合")
    edge_lookup={frozenset(e):i for i,e in enumerate(ne)}
    em={}
    for i,(a,b) in enumerate(edges):
        key=frozenset((rail[b] if a==target else vm[a],rail[a] if b==target else vm[b]))
        need(key in edge_lookup,"顶点倒角改变了原始边连通")
        em[i]=edge_lookup[key]
    need(len(set(em.values()))==len(edges),"顶点倒角原始边映射不唯一")
    reverse={v:k for k,v in vm.items()};fm={};lm={};new_meta=read_metadata(mesh)
    # Match each original side face by its oriented sequence of surviving
    # original vertices. Check incident replacement corner endpoints and
    # preserve every retained authored original face/corner value.
    for fi,face in enumerate(faces):
        kept=[i for i in face if i!=target];expected=_cycle(kept)
        candidates=[j for j,f in enumerate(nf) if any(v in reverse for v in f)
                    and _cycle([reverse[v] for v in f if v in reverse])==expected]
        need(len(candidates)==1,"顶点倒角原始面映射不唯一")
        j=candidates[0];fm[fi]=j
        f=nf[j]
        if fi not in incident:need(_cycle(f)==_cycle([vm[x] for x in face]),"顶点倒角改变了非邻接面")
        else:
            rank=face.index(target);before=face[rank-1];after=face[(rank+1)%len(face)]
            run=[vm[before],rail[before]]
            start=f.index(vm[before]);next_ids=[f[(start+k)%len(f)] for k in range(seg+3)]
            need(next_ids[:2]==run and next_ids[-2:]==[rail[after],vm[after]] and
                 all(i in newverts for i in next_ids[1:-1]) and len(f)==len(face)+seg,
                 "顶点倒角原始面替换角连接异常")
            a,n=planes[fi]
            need(all(abs((np[v]-a).dot(n))<=eps for v in f),"顶点倒角改变了原始面平面")
        need(meta[2][fi]==new_meta[2][j],"顶点倒角改变了原始面材质或着色")
        oldpoly=mesh.polygons[j] # new index and loop positions
        old_start=sum(len(z) for z in faces[:fi])
        for k,v in enumerate(face):
            if v!=target:lm[old_start+k]=oldpoly.loop_start+f.index(vm[v])
    need(len(set(fm.values()))==len(faces),"顶点倒角原始面映射异常")
    cap=set(range(len(nf)))-set(fm.values())
    need(len(cap)==fcap and all(len(nf[i])==(3 if seg==1 else 4) and set(nf[i])<=newverts for i in cap),
         "顶点倒角新帽面类型或数量异常")
    capedges={i for j in cap for i in nle[j]}
    need(len(capedges)==ecap and capedges==set(range(len(ne)))-set(em.values()) and
         {v for j in cap for v in nf[j]}==newverts,"顶点倒角新帽连接异常")
    linked={i:set() for i in cap}
    for e in capedges:
        pair=[r[0] for r in nrefs[e] if r[0] in cap]
        if len(pair)==2:
            a,b=pair;linked[a].add(b);linked[b].add(a)
    seen={min(cap)};todo=list(seen)
    while todo:
        for i in linked[todo.pop()]-seen:seen.add(i);todo.append(i)
    need(seen==cap,"顶点倒角新帽不是单一连通区域")
    # Retain every original edge data when re-bound to a shortened rail, and
    # use true loop/face topology for checks even when Blender renumbers IDs.
    need(all(meta[0][i]==new_meta[0][j] for i,j in vm.items()) and
         all(meta[1][i]==new_meta[1][j] for i,j in em.items()) and not has_hidden(mesh) and not mesh.has_custom_normals,
         "顶点倒角改变了原始网格标记")
    need(material_state(obj)==oldmat and {m:m.users for m in bpy.data.materials}==material_users,
         "顶点倒角改变了原始材质槽或引用")
    allowed_material={meta[2][i][1] for i in incident}
    need(all(mesh.polygons[i].material_index in allowed_material for i in cap),"顶点倒角新帽材质不是原邻面")
    volume=_tri_volume(mesh,nt,np,eps)
    need(0<volume<old_volume,"顶点倒角结果体积异常")
    _verify_mapped_attrs(mesh,attrs,{"POINT":vm,"EDGE":em,"FACE":fm,"CORNER":lm})
    restore_roles(mesh,oldroles)
    need({v.index for v in mesh.vertices if v.select}==newverts and {e.index for e in mesh.edges if e.select}==capedges and
         {f.index for f in mesh.polygons if f.select}==cap and tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(True,False,False),
         "顶点倒角原生选区异常")
    return {"vertex":target,"offset":offset,"segments":seg,"vertices":sorted(newverts),"edges":sorted(capedges),"faces":sorted(cap)}
