"""Native Individual Faces Extrude; initial isolated-quad scope, archive rollback by worker."""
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
# Native 5.3.1 stores one shared UV selection across all maps. Entering
# ordinary mesh Edit Mode may create these absent layers with all bits false.
SHARED_UV_SELECTION_53={".uv_select_vert":("CORNER","BOOLEAN"),
                        ".uv_select_edge":("CORNER","BOOLEAN"),
                        ".uv_select_face":("FACE","BOOLEAN")}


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
             "独立面挤出暂不支持异常或其他类型的网格属性")
        if a.name in SELECTION or a.name in HIDDEN:
            domain=(SELECTION|HIDDEN)[a.name]
            need(a.domain==domain and a.data_type=="BOOLEAN","独立面挤出原始隐藏或选择属性异常")
        if bpy.app.version==(5,3,1) and a.name in SHARED_UV_SELECTION_53:
            need((a.domain,a.data_type)==SHARED_UV_SELECTION_53[a.name],
                 "独立面挤出原生共享 UV 选择属性异常")
        if a.name=="material_index":
            need(a.domain=="FACE" and a.data_type=="INT","独立面挤出原始材质索引属性异常")
        count+=len(a.data)*TYPES[a.data_type][1]
        need(count<=MAX_ATTR_CELLS,"独立面挤出原始属性核验超过上限")
        schema[a.name]=(a.domain,a.data_type)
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
    need(count<=128 and len(obj.material_slots)==count,"独立面挤出原始材质槽异常")
    active=obj.active_material_index
    need((active==0 if count==0 else 0<=active<count),"独立面挤出原生活动材质槽无效")
    rows=[]
    for m,slot in zip(mesh.materials,obj.material_slots):
        # First card preserves only DATA-linked original slot semantics.
        need(slot.link=="DATA" and slot.material==m,"独立面挤出暂不支持对象材质覆盖")
        need(m is None or local_id(m),"独立面挤出暂不支持链接或库覆写材质")
        rows.append((slot.link,m,slot.material))
    raw=mesh.attributes.get("material_index")
    if raw is not None:
        need(raw.domain=="FACE" and raw.data_type=="INT" and len(raw.data)==len(mesh.polygons),
             "独立面挤出原始材质索引属性异常")
        buf=array('i',[0])*len(raw.data)
        if buf:raw.data.foreach_get("value",buf)
        need(all(0<=v<max(1,count) for v in buf),"独立面挤出原始材质索引超出原槽范围")
    return active,tuple(rows)


def individual_scope(obj, *, editable, selectable, limit, preview=False, minimum=(8,8)):
    if preview:return "预览帧不能进行独立面挤出"
    if (obj is None or obj.type!="MESH" or obj.mode!="OBJECT" or bpy.context.mode!="OBJECT"
            or obj.data is None or obj.data.is_editmode):
        return "独立面挤出仅支持原始网格对象"
    mesh=obj.data
    if (not local_id(obj) or not local_id(mesh) or not editable(obj) or not selectable
            or obj.hide_select or not obj.visible_get()):
        return "独立面挤出仅支持可见可选、独占本地网格，不支持链接或库覆写"
    if (obj.animation_data or mesh.animation_data or mesh.shape_keys or len(obj.modifiers)
            or obj.parent or len(obj.constraints)):
        return "独立面挤出暂不支持有修改器、父级、约束、动画或形态键的网格"
    if len(obj.vertex_groups) or len(mesh.skin_vertices):
        return "独立面挤出首版暂不支持顶点组或蒙皮属性"
    if bpy.context.scene.tool_settings.use_mesh_automerge or bpy.context.scene.tool_settings.use_mesh_automerge_and_split:
        return "请关闭自动合并与自动拆分后进行独立面挤出"
    if mesh.has_custom_normals:
        return "独立面挤出暂不支持自定义角法线"
    if any(getattr(mesh,"use_mirror_"+a,False) for a in ("x","y","z","topology")):
        return "请关闭网格编辑对称后进行独立面挤出"
    m=obj.matrix_world
    determinant=m.to_3x3().determinant()
    if not all(math.isfinite(c) for row in m for c in row) or not math.isfinite(determinant) or determinant<=1e-10:
        return "独立面挤出要求有限、可逆且无镜像翻转的物体变换"
    v,e,f,l=sizes(mesh)
    if not (minimum[0]<=v<=min(128,limit) and minimum[1]<=e<=min(256,limit) and 2<=f<=min(128,limit)) or l>min(1024,limit*4):
        return "独立面挤出需要满足编辑上限的小型网格"
    try:
        attribute_schema(mesh)
        need(not has_hidden(mesh),"独立面挤出首版不支持含隐藏元素的网格")
        material_state(obj)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else "无法核查独立面挤出原始属性"
    return None


def _value(item,field,n):
    x=getattr(item,field)
    value=tuple(x) if n!=1 else x
    vs=value if n!=1 else (value,)
    need(len(vs)==n and all(type(a) in (int,float,bool) and math.isfinite(a) for a in vs),
         "独立面挤出原生属性存在非有限数据")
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
    need(roles(mesh)==wanted,"独立面挤出改变了原始属性或UV角色，未保存")


def read_topology(mesh):
    coordinates=[tuple(v.co) for v in mesh.vertices]
    need(all(math.isfinite(c) and abs(c)<=10000 for p in coordinates for c in p),"独立面挤出原始坐标无效")
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(s)==2 and all(0<=x<len(coordinates) for x in s) for s in ordered)
         and len(set(ordered))==len(edges),"独立面挤出原始边拓扑异常")
    faces=[];cycles=set();refs=[[] for _ in edges];loop_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices)
        start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coordinates) for i in vs),
             "独立面挤出原始面循环异常")
        key=frozenset(vs);need(key not in cycles,"独立面挤出暂不支持重复面")
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),
                 "独立面挤出原始面边索引异常")
            refs[e].append((p.index,a,b));es.append(e)
        faces.append(vs);loop_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),"独立面挤出原始面循环异常")
    for rr in refs:
        need(len(rr)<=2 and (len(rr)<2 or rr[0][1:]==tuple(reversed(rr[1][1:]))),
             "独立面挤出暂不支持非流形边或不连续的原始绕向")
    return coordinates,edges,faces,loop_edges,refs


def read_metadata(mesh):
    return ([v.hide for v in mesh.vertices],
            [(e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges],
            [(p.hide,p.material_index,p.use_smooth) for p in mesh.polygons])



def _cycle(items):
    z=tuple(items)
    return min(z[i:]+z[:i] for i in range(len(z)))


def _scale(coords):
    points=[Vector(v) for v in coords]
    span=max((v-points[0]).length for v in points)
    eps=max(1e-7,span*2e-6,max(abs(x) for v in coords for x in v)*3e-7)
    need(math.isfinite(span) and span>eps*16,"独立面挤出原始坐标精度不足")
    return points,eps


def _quad(points,face,eps):
    if len(face)!=4:return None
    a,b,c,d=[points[i] for i in face]
    n=(b-a).cross(c-a)+(c-a).cross(d-a)
    if n.length<=eps*eps:return None
    n.normalize()
    if any(abs((points[i]-a).dot(n))>eps for i in face):return None
    for j,v in enumerate(face):
        w=face[(j+1)%4];edge=points[w]-points[v]
        if edge.length<=eps or any((points[k]-points[v]).dot(n.cross(edge.normalized()))<=eps for k in face if k not in (v,w)):return None
    return n


def _isolated(topo,points,eps):
    coords,edges,faces,loops,refs=topo
    incidences=[set()for _ in coords]
    for i,e in enumerate(edges):
        for v in e:incidences[v].add(i)
    candidates={}
    for i,f in enumerate(faces):
        if len(f)!=4 or any(len(refs[e])!=1 for e in loops[i]):continue
        if any(incidences[v]!={loops[i][j-1],loops[i][j]}for j,v in enumerate(f)):continue
        n=_quad(points,f,eps)
        if n is not None:candidates[i]=n
    return candidates


def _source(mesh):
    topo=read_topology(mesh)
    need(len(set(topo[0]))==len(topo[0]),"独立面挤出原始网格含重合点")
    points,eps=_scale(topo[0])
    candidates=_isolated(topo,points,eps)
    need(len(candidates)>=2,"独立面挤出需要至少两个完全独立的凸平面四边面（暂不支持闭壳或相邻面）")
    return topo,points,eps,candidates


def individual_extrude_block(obj,*,editable,selectable,limit,preview=False):
    block=individual_scope(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    if block:return block
    try:_source(obj.data)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error)if isinstance(error,ValueError)else "无法核查独立面挤出原始网格"
    return None


def _bounds(points):
    return tuple(min(p[i]for p in points)for i in range(3)),tuple(max(p[i]for p in points)for i in range(3))


def _separate(a,b,eps):
    # Strictly separated AABBs are a sufficient proof, never claim overlap
    # means geometric collision; fail closed instead. Expand each by eps.
    return any(a[1][i]+2*eps<b[0][i]or b[1][i]+2*eps<a[0][i]for i in range(3))


def _sweeps(topo,points,ids,moved,eps):
    coords,edges,faces,loops,_=topo
    used_v={v for i in ids for v in faces[i]}
    used_e={e for i in ids for e in loops[i]}
    boxes=[_bounds([points[i]])for i in range(len(coords))if i not in used_v]
    boxes.extend(_bounds([points[i]for i in e])for j,e in enumerate(edges)if j not in used_e)
    boxes.extend(_bounds([points[i]for i in f])for j,f in enumerate(faces)if j not in ids)
    selected=[]
    for i in ids:
        box=_bounds([points[v]for v in faces[i]]+[moved[i][v]for v in faces[i]])
        need(all(_separate(box,b,eps)for b in boxes+selected),
             "独立面挤出扫掠范围不能与其他原始几何或选面扫掠严格分离，未保存")
        selected.append(box)


def _native(obj,ids,distance):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_selected=tuple(context.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    completed=False;mesh=obj.data
    try:
        for o in context.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入原生独立面挤出编辑模式")
        need(tuple(context.objects_in_mode)==(obj,),"无法隔离单一独立面挤出对象")
        bm=bmesh.from_edit_mesh(mesh)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:bm.faces[i].select_set(True)
        bm.faces.active=bm.faces[ids[-1]];bm.select_history.add(bm.faces[ids[-1]])
        bm.select_flush_mode();bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.extrude_faces_move.poll(),"Blender 无法执行原生独立面挤出")
        result=bpy.ops.mesh.extrude_faces_move('EXEC_DEFAULT',MESH_OT_extrude_faces_indiv={'mirror':False},
            TRANSFORM_OT_shrink_fatten={'value':distance,'use_even_offset':False,'mirror':False,
                                     'use_proportional_edit':False,'snap':False})
        need(result=={'FINISHED'},"Blender 未完成原生独立面挤出")
        completed=True
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出原生独立面挤出编辑模式")
        if not completed:tools.mesh_select_mode=old_mode
        for o in context.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active


def _check_attrs(mesh,old,mappings,copy_maps):
    schema=attribute_schema(mesh)
    for name,(domain,kind,values) in old.items():
        need(schema.get(name)==(domain,kind),"独立面挤出改变或删除了原始属性")
        field,n=TYPES[kind];d=mesh.attributes[name].data
        if name not in (".edge_verts",".corner_vert",".corner_edge"):
            need(all(_value(d[j],field,n)==values[i]for i,j in mappings[domain].items()),
                 "独立面挤出改变了原始保留属性: "+name)
            # Position is not copied to translated new POINT coordinates; exact
            # native position mapping is checked geometrically instead.
            if name!="position":
                need(all(_value(d[j],field,n)==values[i]for i,j in copy_maps[domain]),
                     "独立面挤出原生新帽或侧壁属性未按源复制: "+name)
        for row in d:_value(row,field,n)
    for name,(domain,kind) in schema.items():
        if name in old or name in SELECTION:continue
        if bpy.app.version==(5,3,1) and name in SHARED_UV_SELECTION_53:
            # Only accept Blender's exact native, previously absent, all-false
            # UV selection flags. Source flags stay under the original strict
            # per-element/copy comparison above; never erase or rewrite any.
            need(len(mesh.uv_layers)>0 and all(schema.get(k)==shape
                 for k,shape in SHARED_UV_SELECTION_53.items()) and
                 not any(item.value for item in mesh.attributes[name].data),
                 "独立面挤出新增了非预期共享 UV 选择属性")
            continue
        need(BUILTIN_NEW.get(name)==(domain,kind),"独立面挤出新增了意外网格属性")
        field,n=TYPES[kind]
        for row in mesh.attributes[name].data:_value(row,field,n)


def apply_individual_extrude(obj,data,*,editable,selectable,limit):
    block=individual_scope(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    mesh=obj.data
    need(type(data) is dict and set(data)=={"mode","ids","distance"}and data["mode"]=="f",
         "独立面挤出参数无效")
    ids=data["ids"];distance=data["distance"]
    need(type(ids)is list and 2<=len(ids)<=16 and all(type(i)is int and 0<=i<len(mesh.polygons)for i in ids)
         and len(set(ids))==len(ids)and type(distance)in (int,float)and math.isfinite(distance),
         "独立面挤出需要2–16个不重复原始面和有限距离")
    ids=sorted(ids);idset=set(ids)
    topo,points,eps,candidates=_source(mesh)
    coords,edges,faces,loops,refs=topo
    need(idset<=set(candidates),"独立面挤出仅支持完全独立的凸平面四边面，暂不支持闭壳或相邻面")
    minedge=min((points[a]-points[b]).length for i in ids for e in loops[i]for a,b in [edges[e]])
    need(eps*16<abs(distance)<=min(1000,minedge),"独立面挤出绝对距离必须大于精度下限且不超过所选最短边")
    # Use native polygon normals (verified planar/outward winding in _quad).
    normals={i:mesh.polygons[i].normal.copy()for i in ids}
    need(all((normals[i]-candidates[i]).length<=1e-5 for i in ids),"独立面挤出原面法线异常")
    moved={i:{v:points[v]+normals[i]*distance for v in faces[i]}for i in ids}
    need(all(math.isfinite(c) and abs(c)<=10000 for mp in moved.values()for p in mp.values()for c in p),"独立面挤出新坐标超限")
    _sweeps(topo,points,ids,moved,eps)
    total=len(ids)
    need(max(len(coords)+4*total,len(edges)+8*total,len(faces)+4*total)<=limit and len(mesh.loops)+16*total<=limit*4,
         "独立面挤出将超过编辑预算")
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"独立面挤出需要独占原始网格且无外部引用")
    need(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"项目材质超过核查上限")
    users={m:m.users for m in bpy.data.materials}
    need(all(not obj.user_of_id(m)for m in users),"独立面挤出暂不支持对象潜在材质引用")
    attrs=capture_attrs(mesh);oldroles=roles(mesh);oldmat=material_state(obj);meta=read_metadata(mesh)
    selection=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    old_starts=[p.loop_start for p in mesh.polygons]
    _native(obj,ids,distance)
    need(obj.data==mesh and bpy.context.mode=="OBJECT"and tuple(bpy.context.selected_objects)==selection
         and bpy.context.view_layer.objects.active==active,"独立面挤出改变了对象范围")
    nt=read_topology(mesh);nc,ne,nf,nle,nrefs=nt
    need((len(nc)-len(coords),len(ne)-len(edges),len(nf)-len(faces))==(4*total,8*total,4*total)
         and len(set(nc))==len(nc),"独立面挤出原生拓扑数量或点重合异常")
    lookup={c:i for i,c in enumerate(nc)}
    need(all(c in lookup for c in coords),"独立面挤出改变了原始顶点")
    vm={i:lookup[c]for i,c in enumerate(coords)}
    newverts=set(range(len(nc)))-set(vm.values());np=[Vector(v)for v in nc]
    vp={};actual={}
    for i in ids:
        vp[i]={};actual[i]={}
        for v,want in moved[i].items():
            hits=[j for j in newverts if (np[j]-want).length<=eps]
            need(len(hits)==1,"独立面挤出实际新帽坐标不符")
            vp[i][v]=hits[0];actual[i][v]=np[hits[0]]
    used=[j for mp in vp.values()for j in mp.values()]
    need(len(set(used))==len(used)==4*total and set(used)==newverts,
         "独立面挤出新帽点映射异常")
    need(all((np[i]-np[j]).length>eps for i in newverts for j in range(len(np))if j!=i),
         "独立面挤出新点过近或退化")
    _sweeps(topo,points,ids,actual,eps)
    edge_lookup={frozenset(e):i for i,e in enumerate(ne)}
    face_lookup={_cycle(f):i for i,f in enumerate(nf)}
    em={};fm={};lm={};cap=set();sides=set();capedges=set();rails=set()
    copies={"POINT":[],"EDGE":[],"FACE":[],"CORNER":[]}
    newmeta=read_metadata(mesh)
    def edge_id(a,b):
        edge=edge_lookup.get(frozenset((a,b)))
        need(edge is not None,"独立面挤出实际边连接不符")
        return edge
    def face_id(seq):
        idx=face_lookup.get(_cycle(seq))
        need(idx is not None,"独立面挤出实际面绕向或连接不符")
        return idx
    for j,(a,b)in enumerate(edges):
        em[j]=edge_id(vm[a],vm[b])
        need(meta[1][j]==newmeta[1][em[j]],"独立面挤出改变了原始边标记")
    need(all(meta[0][i]==newmeta[0][j]for i,j in vm.items()),"独立面挤出改变了原始顶点可见性")
    for i,f in enumerate(faces):
        if i not in idset:
            j=face_id([vm[v]for v in f]);fm[i]=j
            need(meta[2][i]==newmeta[2][j],"独立面挤出改变了无关面材质或着色")
            for k,v in enumerate(f):lm[old_starts[i]+k]=mesh.polygons[j].loop_start+nf[j].index(vm[v])
            continue
        mp=vp[i];j=face_id([mp[v]for v in f]);fm[i]=j;cap.add(j)
        need(meta[2][i]==newmeta[2][j],"独立面挤出改变了新帽原材质或着色")
        for k,v in enumerate(f):
            w=f[(k+1)%4];old_edge=loops[i][k];e=edge_id(mp[v],mp[w]);r=edge_id(vm[v],mp[v])
            capedges.add(e);rails.add(r)
            copies["POINT"].append((v,mp[v]));copies["EDGE"].append((old_edge,e))
            need(meta[1][old_edge]==newmeta[1][e],"独立面挤出新帽边未复制原生标记")
            lm[old_starts[i]+k]=mesh.polygons[j].loop_start+nf[j].index(mp[v])
            s=face_id([vm[w],mp[w],mp[v],vm[v]])
            sides.add(s);copies["FACE"].append((i,s))
            need(meta[2][i]==newmeta[2][s],"独立面挤出侧壁材质或着色未按源复制")
            for oldid,newid in ((v,vm[v]),(v,mp[v]),(w,vm[w]),(w,mp[w])):
                copies["CORNER"].append((old_starts[i]+f.index(oldid),mesh.polygons[s].loop_start+nf[s].index(newid)))
    need(len(set(fm.values()))==len(faces)and len(cap)==total and len(sides)==4*total
         and not sides&set(fm.values()) and set(fm.values())|sides==set(range(len(nf))),
         "独立面挤出原始面和新侧壁映射不符")
    need(len(set(em.values()))==len(edges)and len(capedges)==len(rails)==4*total
         and not capedges&rails and not (capedges|rails)&set(em.values())
         and capedges|rails|set(em.values())==set(range(len(ne))),"独立面挤出边映射不符")
    # Native exact quad/rail topology proves boundary incidence. New side/rail
    # are checked from original/cap orientation; no phantom geometry.
    need(all(len(nrefs[e])==1 for e in [em[k]for i in ids for k in loops[i]]) and
         all(len(nrefs[e])==2 for e in capedges|rails),"独立面挤出新边界连接异常")
    need(all(len(nrefs[em[i]])==len(refs[i])for i in range(len(edges))),"独立面挤出改变了其他原始边连接")
    mesh.calc_loop_triangles();seen=Counter()
    for t in mesh.loop_triangles:
        if t.polygon_index not in cap|sides:continue
        f=nf[t.polygon_index];vs=tuple(t.vertices)
        need(len(set(vs))==3 and set(vs)<=set(f),"独立面挤出新面三角化异常")
        a,b,c=(np[v]for v in vs)
        need((b-a).cross(c-a).length>eps*eps,"独立面挤出新面退化")
        seen[t.polygon_index]+=1
    need(all(seen[j]==2 and len(nf[j])==4 for j in cap|sides),"独立面挤出原生新面不符")
    need(not has_hidden(mesh)and not mesh.has_custom_normals and material_state(obj)==oldmat
         and {m:m.users for m in bpy.data.materials}==users,"独立面挤出改变了原始材质引用或隐藏状态")
    _check_attrs(mesh,attrs,{"POINT":vm,"EDGE":em,"FACE":fm,"CORNER":lm},copies)
    restore_roles(mesh,oldroles)
    need({v.index for v in mesh.vertices if v.select}==newverts and {e.index for e in mesh.edges if e.select}==capedges
         and {f.index for f in mesh.polygons if f.select}==cap and tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True),
         "独立面挤出原生选区异常")
    return {"sourceFaces":ids,"distance":distance,"faces":sorted(cap),"vertices":sorted(newverts),
            "edges":sorted(capedges),"sideFaces":sorted(sides)}
