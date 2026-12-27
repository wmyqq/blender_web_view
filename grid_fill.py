"""MESH25: actual native Blender Grid Fill for verified simple closed rims.

Simple concave and non-planar rims follow Blender's native result; archive
transactions own rollback of any native failure.
"""
from array import array
from collections import Counter
import math

import bpy
import bmesh
from grid_fill_geometry import PlanarRim, need

MAX_RING=128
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
         "网格填充不支持部分或无 UV 的原生共享选择属性")
    for name in present:
        need(schema[name]==SHARED_53[name],
             "网格填充原生共享 UV 选择属性类型或域不符")
        need(all(row.value is False for row in mesh.attributes[name].data),
             "网格填充暂不支持非空共享 UV 选择，未写入")
    need(".uv_seam" not in schema and
         ("uv_seam" not in schema or schema["uv_seam"]==("EDGE","BOOLEAN")),
         "网格填充原生 UV 接缝属性类型或域不符")
    if after:
        need(present==(set(SHARED_53)if mesh.uv_layers else set()),
             "网格填充结果共享 UV 选择属性结构异常，未保存")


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
             "网格填充暂不支持异常或其他类型的网格属性")
        if a.name in SELECTION or a.name in HIDDEN:
            domain=(SELECTION|HIDDEN)[a.name]
            need(a.domain==domain and a.data_type=="BOOLEAN","网格填充原始隐藏或选择属性异常")
        if a.name=="material_index":
            need(a.domain=="FACE" and a.data_type=="INT","网格填充原始材质索引属性异常")
        count+=len(a.data)*TYPES[a.data_type][1]
        need(count<=MAX_ATTR_CELLS,"网格填充原始属性核验超过上限")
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
    need(count<=128 and len(obj.material_slots)==count,"网格填充原始材质槽异常")
    active=obj.active_material_index
    need((active==0 if count==0 else 0<=active<count),"网格填充原生活动材质槽无效")
    rows=[]
    for m,slot in zip(mesh.materials,obj.material_slots):
        # First card preserves only DATA-linked original slot semantics.
        need(slot.link=="DATA" and slot.material==m,"网格填充暂不支持对象材质覆盖")
        need(m is None or local_id(m),"网格填充暂不支持链接或库覆写材质")
        rows.append((slot.link,m,slot.material))
    raw=mesh.attributes.get("material_index")
    if raw is not None:
        need(raw.domain=="FACE" and raw.data_type=="INT" and len(raw.data)==len(mesh.polygons),
             "网格填充原始材质索引属性异常")
        buf=array('i',[0])*len(raw.data)
        if buf:raw.data.foreach_get("value",buf)
        need(all(0<=v<max(1,count) for v in buf),"网格填充原始材质索引超出原槽范围")
    return active,tuple(rows)


def grid_fill_block(obj, *, editable, selectable, limit, preview=False):
    if preview:return "预览帧不能进行网格填充"
    if (obj is None or obj.type!="MESH" or obj.mode!="OBJECT" or bpy.context.mode!="OBJECT"
            or obj.data is None or obj.data.is_editmode):
        return "网格填充仅支持原始网格对象"
    mesh=obj.data
    if (not local_id(obj) or not local_id(mesh) or not editable(obj) or not selectable
            or obj.hide_select or not obj.visible_get()):
        return "网格填充仅支持可见可选、独占本地网格，不支持链接或库覆写"
    if (obj.animation_data or mesh.animation_data or mesh.shape_keys or len(obj.modifiers)
            or obj.parent or len(obj.constraints)):
        return "网格填充暂不支持有修改器、父级、约束、动画或形态键的网格"
    if len(obj.vertex_groups) or len(mesh.skin_vertices):
        return "网格填充首版暂不支持顶点组或蒙皮属性"
    if mesh.has_custom_normals:
        return "网格填充暂不支持自定义角法线"
    if any(getattr(mesh,"use_mirror_"+a,False) for a in ("x","y","z","topology")):
        return "请关闭网格编辑对称后进行网格填充"
    m=obj.matrix_world
    determinant=m.to_3x3().determinant()
    if not all(math.isfinite(c) for row in m for c in row) or not math.isfinite(determinant) or determinant<=1e-10:
        return "网格填充要求有限、可逆且无镜像翻转的物体变换"
    v,e,f,l=sizes(mesh)
    if not v or e<4 or max(v,e,f)>limit or l>limit*4:
        return "原始网格不满足网格填充编辑上限"
    try:
        attribute_schema(mesh)
        need(not has_hidden(mesh),"网格填充首版不支持含隐藏元素的网格")
        material_state(obj)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else "无法核查网格填充原始属性"
    return None


def _value(item,field,n):
    x=getattr(item,field)
    value=tuple(x) if n!=1 else x
    vs=value if n!=1 else (value,)
    need(len(vs)==n and all(type(a) in (int,float,bool) and math.isfinite(a) for a in vs),
         "网格填充原生属性存在非有限数据")
    return value


def capture_attrs(mesh):
    schema=attribute_schema(mesh);records={}
    for name,(domain,kind) in schema.items():
        if name in SELECTION:continue
        field,n=TYPES[kind]
        records[name]=(domain,kind,[_value(x,field,n) for x in mesh.attributes[name].data])
    return records


def verify_attrs(mesh,old):
    schema=attribute_schema(mesh)
    shared_schema_53(mesh,schema,after=True)
    for name,(domain,kind,values) in old.items():
        need(schema.get(name)==(domain,kind),"网格填充改变了原始网格属性，未保存")
        field,n=TYPES[kind];data=mesh.attributes[name].data
        need(len(data)>=len(values) and all(_value(data[i],field,n)==value for i,value in enumerate(values)),
             "网格填充改变了原始网格属性值，未保存")
        for i in range(len(values),len(data)):_value(data[i],field,n)
    for name,(domain,kind) in schema.items():
        if name in SELECTION or name in old:continue
        if bpy.app.version==(5,3,1) and name in SHARED_53:
            # shared_schema_53 already certified all three types, domain
            # lengths, UV presence and every bit false. Only wholly absent
            # previous group may be added; no blanket builtin allowance.
            need(not(set(old)&set(SHARED_53)),
                 "原生共享 UV 选择属性不是完整新增组，未保存")
            continue
        need(BUILTIN_NEW.get(name)==(domain,kind),
             "网格填充新增了意外网格属性，未保存")
        field,n=TYPES[kind]
        for row in mesh.attributes[name].data:_value(row,field,n)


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
    need(roles(mesh)==wanted,"网格填充改变了原始属性或UV角色，未保存")


def read_topology(mesh):
    coordinates=[tuple(v.co) for v in mesh.vertices]
    need(all(math.isfinite(c) and abs(c)<=10000 for p in coordinates for c in p),"网格填充原始坐标无效")
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(s)==2 and all(0<=x<len(coordinates) for x in s) for s in ordered)
         and len(set(ordered))==len(edges),"网格填充原始边拓扑异常")
    faces=[];cycles=set();refs=[[] for _ in edges];loop_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices)
        start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coordinates) for i in vs),
             "网格填充原始面循环异常")
        key=frozenset(vs);need(key not in cycles,"网格填充暂不支持重复面")
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),
                 "网格填充原始面边索引异常")
            refs[e].append((p.index,a,b));es.append(e)
        faces.append(vs);loop_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),"网格填充原始面循环异常")
    for rr in refs:
        need(len(rr)<=2 and (len(rr)<2 or rr[0][1:]==tuple(reversed(rr[1][1:]))),
             "网格填充暂不支持非流形边或不连续的原始绕向")
    return coordinates,edges,faces,loop_edges,refs


def read_metadata(mesh):
    return ([v.hide for v in mesh.vertices],
            [(e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges],
            [(p.hide,p.material_index,p.use_smooth) for p in mesh.polygons])


def request_ring(mesh,data,limit,topo):
    need(type(data) is dict and set(data)=={"mode","ids","anchorVertex","span","offset","simple"}
         and data["mode"]=="e","网格填充参数无效")
    ids=data["ids"];coords,edges,faces,loops,refs=topo
    need(type(ids) is list and 4<=len(ids)<=MAX_RING and len(ids)%2==0 and
         all(type(i) is int and 0<=i<len(edges) for i in ids) and len(set(ids))==len(ids),
         "网格填充需要4–128条不重复偶数闭合边")
    n=len(ids);s=data["span"];o=data["offset"];anchor=data["anchorVertex"]
    need(type(s) is int and 1<=s<n//2,"网格填充 Span 必须为 1 至环边数/2−1")
    need(type(o) is int and -1000<=o<=1000 and type(data["simple"]) is bool,
         "网格填充 Offset 或简单混合参数无效")
    need(type(anchor) is int and 0<=anchor<len(coords),"网格填充必须指定原始环顶点")
    link_kind={len(refs[i]) for i in ids}
    need(link_kind in ({0},{1}),"网格填充需要全独立边或全开口边界")
    by={}
    edge_set=set(ids)
    for i in ids:
        a,b=edges[i]
        by.setdefault(a,[]).append((b,i));by.setdefault(b,[]).append((a,i))
    need(anchor in by and len(by)==n and all(len(connected)==2 for connected in by.values()),
         "网格填充需要唯一闭合边环，锚点必须属于该环")
    # Traverse only for validation and planar footprint. Native operator
    # independently chooses its own cycle direction and offset.
    used=set();cycle=[];current=anchor
    while len(used)<n:
        cycle.append(current)
        candidates=[(v,i) for v,i in by[current] if i not in used]
        need(bool(candidates),"网格填充暂不支持多环")
        nxt,i=min(candidates)
        used.add(i);current=nxt
    need(current==anchor and used==edge_set and len(set(cycle))==n,"网格填充暂不支持多环")
    # Native rail path can search all wire/boundary edges. Disallow branches
    # and chords even if their IDs were not selected.
    for i,(a,b) in enumerate(edges):
        if len(refs[i])<=1 and (a in by or b in by):
            need(i in edge_set,"网格填充边界存在额外边或连接轨道")
    t=n//2-s
    dv,de,df=(s-1)*(t-1),2*s*t-s-t,s*t
    v,e,f,l=sizes(mesh)
    # Native Grid Fill can choose a different rail layout for concave or
    # non-planar rings. Use a conservative ring-sized preflight bound and
    # enforce the exact budget after the native operation.
    # For an even ring, Blender's grid has at most roughly (n/2)^2
    # cells; this remains conservative for the generalized native layouts
    # while avoiding a quadratic-in-edge-count false rejection on 128-edge
    # rings.
    upper=max(1,(n*n+3)//4)
    need(max(v+upper,e+2*upper,f+upper)<=limit and
         l+4*upper<=4*limit,"网格填充结果超过编辑上限")
    plan=PlanarRim(coords,cycle)
    plan.check_region(mesh,edges)
    return plan,edge_set,s,o%n,anchor,data["simple"],(dv,de,df)


def _native_fill(obj,ids,span,offset,anchor,simple,old_counts,delta,limit):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active
    old_selected=tuple(context.selected_objects)
    old_mode=tuple(tools.mesh_select_mode)
    completed=False;mesh=obj.data
    try:
        for other in context.selected_objects:other.select_set(False)
        obj.select_set(True);layer.objects.active=obj
        tools.mesh_select_mode=(False,True,False)
        need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),"Blender 无法进入网格编辑模式")
        need(tuple(context.objects_in_mode)==(obj,),"网格填充未能隔离目标对象")
        bm=bmesh.from_edit_mesh(mesh)
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.ensure_lookup_table();seq.index_update()
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:bm.edges[i].select_set(True)
        bm.select_flush_mode()
        need(bm.verts[anchor].select,"网格填充锚点无效")
        bm.select_history.add(bm.verts[anchor])
        bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.fill_grid.poll(),"Blender 无法执行原生网格填充")
        result=bpy.ops.mesh.fill_grid('EXEC_DEFAULT',span=span,offset=offset,use_interp_simple=simple)
        need('FINISHED' in result,"Blender 未完成网格填充")
        bm=bmesh.from_edit_mesh(mesh)
        actual=(len(bm.verts),len(bm.edges),len(bm.faces))
        need(all(actual[i]>=old_counts[i] for i in range(3)) and
             max(actual)<=limit and len(mesh.loops)<=limit*4,
             "网格填充原生结果超过编辑上限，未保存")
        need(actual[2]>old_counts[2],"网格填充未生成新面，未保存")
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.ensure_lookup_table();seq.index_update()
        # The native operator selected its output; enforce the existing
        # browser face-mode receipt without guessing a selected old face.
        added={f.index for f in bm.faces if f.select}
        need(added and min(added)>=old_counts[2] and
             added==set(range(old_counts[2],actual[2])),
             "网格填充原生新面选区不匹配")
        tools.mesh_select_mode=(False,False,True)
        bm=bmesh.from_edit_mesh(mesh);bm.faces.ensure_lookup_table()
        bm.select_mode={"FACE"}
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in sorted(added):bm.faces[i].select_set(True)
        bm.select_flush_mode()
        bm.faces.active=bm.faces[max(added)]
        bmesh.update_edit_mesh(mesh,loop_triangles=True,destructive=False)
        completed=True
    finally:
        if obj.mode=='EDIT':
            need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),"Blender 未退出网格填充编辑模式")
        if not completed:tools.mesh_select_mode=old_mode
        for other in context.selected_objects:other.select_set(False)
        for other in old_selected:other.select_set(True)
        layer.objects.active=old_active
    return tuple(actual[i]-old_counts[i] for i in range(3))


def apply_grid_fill(obj,data, *, editable, selectable, limit):
    block=grid_fill_block(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    mesh=obj.data
    # user_map catches even an external native weak pointer whose users
    # counter still says one. It is only scanned on an explicit write.
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"网格填充需要独立原始网格且没有外部引用")
    need(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"项目材质超过网格填充核查上限")
    material_users={m:m.users for m in bpy.data.materials}
    need(all(not obj.user_of_id(m) for m in material_users),
         "网格填充暂不支持原对象的潜在材质直接引用或覆盖")
    topo=read_topology(mesh)
    plan,rim,span,offset,anchor,simple,delta=request_ring(mesh,data,limit,topo)
    attrs=capture_attrs(mesh);oldroles=roles(mesh);old_material=material_state(obj)
    old_meta=read_metadata(mesh);old_counts=sizes(mesh)[:3]
    original_object_selection=tuple(bpy.context.selected_objects)
    original_active=bpy.context.view_layer.objects.active
    delta=_native_fill(obj,sorted(rim),span,offset,anchor,simple,old_counts,delta,limit)
    need(obj.data==mesh and bpy.context.mode=="OBJECT" and
         tuple(bpy.context.selected_objects)==original_object_selection and
         bpy.context.view_layer.objects.active==original_active,"网格填充改变了原始对象范围")
    new_topo=read_topology(mesh)
    coords,edges,faces,loop_edges,refs=new_topo
    nv,ne,nf=old_counts
    need((len(coords)-nv,len(edges)-ne,len(faces)-nf)==delta,"网格填充原生拓扑数量不符")
    need(coords[:nv]==topo[0] and edges[:ne]==topo[1] and faces[:nf]==topo[2] and
         loop_edges[:nf]==topo[3],"网格填充改变了原始网格索引或几何，未保存")
    meta=read_metadata(mesh)
    need(all(a==b[:len(a)] for a,b in zip(old_meta,meta)) and not mesh.has_custom_normals and not has_hidden(mesh),
         "网格填充改变了原始网格标记，未保存")
    need(material_state(obj)==old_material and
         {m:m.users for m in bpy.data.materials}==material_users,
         "网格填充改变了原始材质槽或材质引用")
    need(all(p.material_index==old_material[0] and not p.hide for p in mesh.polygons[nf:]),
         "网格填充新面材质或可见性与原生设置不符")
    # Every old edge retains its exact original incidences. Every selected
    # boundary receives one new face, all interior new edges receive two.
    for i,rr in enumerate(refs):
        old=[r for r in rr if r[0]<nf]
        added=[r for r in rr if r[0]>=nf]
        need((i>=ne and not old and len(added)==2) or
             (i<ne and old==topo[4][i] and len(added)==int(i in rim)),
             "网格填充新面连接关系不符")
    used={i for ids0 in loop_edges[nf:] for i in ids0}
    need(used==rim|set(range(ne,len(edges))),"网格填充新边界与原环不符")
    need({i for face in faces[nf:] for i in face}==set(plan.cycle)|set(range(nv,len(coords))),
         "网格填充包含未连接到原边界的顶点")
    neighbors={i:set() for i in range(nf,len(faces))}
    for i in range(ne,len(edges)):
        a,b=(r[0] for r in refs[i])
        neighbors[a].add(b);neighbors[b].add(a)
    remaining=set(neighbors)
    todo=[nf];remaining.remove(nf)
    while todo:
        for i in neighbors[todo.pop()]:
            if i in remaining:remaining.remove(i);todo.append(i)
    need(not remaining,"网格填充结果不是单一连通网格")
    plan.check_patch(coords,faces[nf:],[edges[i] for i in sorted(used)])
    verify_attrs(mesh,attrs)
    restore_roles(mesh,oldroles)
    expected_vertices=set(plan.cycle)|set(range(nv,len(coords)))
    need([p.index for p in mesh.polygons if p.select]==list(range(nf,len(faces))) and
         {e.index for e in mesh.edges if e.select}==used and
         {v.index for v in mesh.vertices if v.select}==expected_vertices and
         tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True),
         "网格填充新面选区不符")
    return {"faces":list(range(nf,len(faces))),"vertices":list(range(nv,len(coords))),
            "edges":list(range(ne,len(edges))),"span":span,"offset":offset,
            "anchorVertex":anchor,"simple":simple}
