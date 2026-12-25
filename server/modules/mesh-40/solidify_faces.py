"""Native Edit Mode Solidify; selected-region topology and copied data proof."""
from collections import Counter
import math
import bpy,bmesh
from mathutils import Vector
from individual_extrude import (local_id, attribute_schema, has_hidden, material_state,
    capture_attrs, roles, restore_roles, read_metadata, _check_attrs, SHARED_UV_SELECTION_53)

LABEL="面实体化"
def need(ok,why):
    if not ok:raise ValueError(LABEL+"："+str(why))

def cycle(items):
    seq=tuple(items);i=seq.index(min(seq));return seq[i:]+seq[:i]

def topology(mesh):
    # Unlike individual_extrude.read_topology, native Solidify of a partial
    # region can keep an original edge with three incident faces.
    co=[tuple(v.co) for v in mesh.vertices]
    need(all(math.isfinite(c) and abs(c)<=10000 for p in co for c in p),"坐标无效或超限")
    ed=[tuple(e.vertices) for e in mesh.edges];keys=[frozenset(e) for e in ed]
    need(len(set(keys))==len(ed) and all(len(k)==2 and all(0<=i<len(co) for i in k) for k in keys),"边连接异常")
    fa=[];refs=[[] for _ in ed];face_edges=[];seen=set();cursor=0
    for p in mesh.polygons:
        f=tuple(p.vertices);k=frozenset(f)
        need(len(f)>=3 and len(k)==len(f) and k not in seen and p.loop_start==cursor and p.loop_total==len(f),"面连接异常")
        seen.add(k);fe=[]
        for j,l in enumerate(p.loop_indices):
            a,b=f[j],f[(j+1)%len(f)]
            need(0<=l<len(mesh.loops) and 0<=a<len(co),"角索引异常")
            row=mesh.loops[l];e=row.edge_index
            need(row.vertex_index==a and 0<=e<len(ed) and keys[e]==frozenset((a,b)),"面边索引不符")
            fe.append(e);refs[e].append((p.index,a,b))
        cursor+=len(f);fa.append(f);face_edges.append(fe)
    need(cursor==len(mesh.loops),"角索引不完整")
    return co,ed,fa,face_edges,refs

def scope(obj,editable,selectable,limit,preview):
    need(not preview and obj and obj.type=="MESH" and obj.mode=="OBJECT" and bpy.context.mode=="OBJECT" and not obj.data.is_editmode,"需要原始网格")
    mesh=obj.data
    need(local_id(obj) and local_id(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select and mesh.users==1,
         "需要可见可选、独占本地原始网格")
    need(not obj.animation_data and not mesh.animation_data and not mesh.shape_keys and not obj.modifiers and not obj.parent
         and not obj.constraints and not obj.vertex_groups and not mesh.skin_vertices and not mesh.has_custom_normals,
         "不支持修改器、约束、父级、动画、形态键、蒙皮、顶点组或自定义角法线")
    need(not has_hidden(mesh),"不支持隐藏元素")
    tools=bpy.context.scene.tool_settings
    need(not tools.use_mesh_automerge and not tools.use_mesh_automerge_and_split and not any(getattr(mesh,"use_mirror_"+a,False) for a in ("x","y","z","topology")),"关闭编辑对称及自动合并")
    need(1<=len(mesh.polygons)<=limit and max(len(mesh.vertices),len(mesh.edges))<=limit and len(mesh.loops)<=limit*4,"源网格没有面或超限")
    det=obj.matrix_world.to_3x3().determinant()
    need(all(math.isfinite(c) for row in obj.matrix_world for c in row) and math.isfinite(det) and det>1e-10,"物体变换无效或反射")
    attribute_schema(mesh);material_state(obj)

def solidify_block(obj,*,editable,selectable,limit,preview=False):
    try:
        scope(obj,editable,selectable,limit,preview);topology(obj.data)
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error).replace("独立面挤出",LABEL) if isinstance(error,ValueError) else "无法核查面实体化"
    return None

def selected_region(mesh,t,ids,limit):
    co,ed,fa,fe,refs=t;chosen=set(ids)
    vs={v for i in ids for v in fa[i]};es={e for i in ids for e in fe[i]}
    points=[Vector(co[v]) for v in sorted(vs)];origin=points[0]
    eps=max(1e-7,max((p-origin).length for p in points)*2e-6,max(abs(x) for p in points for x in p)*3e-7)
    need(all(mesh.polygons[i].area>eps*eps for i in ids) and all((Vector(co[a])-Vector(co[b])).length>eps for e in es for a,b in [ed[e]]),"选面或边退化")
    boundary={};degree=Counter()
    for e in es:
        r=refs[e];selected=[row for row in r if row[0] in chosen]
        need(len(r)<=2 and (len(r)<2 or r[0][1:]==tuple(reversed(r[1][1:]))) and 1<=len(selected)<=2,
             "选区边存在非流形扇或绕向不连续")
        if len(selected)==1:
            _,a,b=selected[0];boundary[e]=(a,b);degree[a]+=1;degree[b]+=1
    need(all(n==2 for n in degree.values()),"选区边界分叉或自接触")
    expected=(len(co)+len(vs),len(ed)+len(es)+len(degree),len(fa)+len(ids)+len(boundary))
    need(max(expected)<=limit and len(mesh.loops)+sum(len(fa[i]) for i in ids)+4*len(boundary)<=limit*4,"实体化结果超过编辑上限")
    return vs,es,boundary,degree,expected,eps

def invoke(obj,ids,thickness,original):
    c=bpy.context;layer=c.view_layer;tools=c.scene.tool_settings;old_active=layer.objects.active
    old_selected=tuple(c.selected_objects);old_mode=tuple(tools.mesh_select_mode);m=obj.data;names=[]
    domains=("POINT","EDGE","FACE","CORNER")
    counts=(len(original[0]),len(original[1]),len(original[2]),len(m.loops))
    try:
        for domain,count in zip(domains,counts):
            attr=m.attributes.new("Web Solidify "+domain,"INT",domain);names.append(attr.name)
            attr.data.foreach_set("value",range(1,count+1))
        for o in c.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"} and tuple(c.objects_in_mode)==(obj,),"未能隔离原生编辑对象")
        bm=bmesh.from_edit_mesh(m);ft=bm.faces.layers.int.get(names[2])
        need(ft is not None,"缺少原生面源标签")
        byid={f[ft]-1:f for f in bm.faces}
        need(len(byid)==len(bm.faces)==counts[2] and set(byid)==set(range(counts[2])),"原生编辑源面不符")
        for seq in (bm.faces,bm.edges,bm.verts):
            for element in seq:element.select=False
        bm.select_history.clear()
        for i in ids:byid[i].select_set(True)
        bm.faces.active=byid[ids[-1]];bm.select_history.add(byid[ids[-1]])
        bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.solidify.poll() and bpy.ops.mesh.solidify(thickness=thickness)=={"FINISHED"},"Blender 未完成原生面实体化")
        need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"未退出原生编辑模式")
        result=[]
        for name,domain,count in zip(names,domains,(len(m.vertices),len(m.edges),len(m.polygons),len(m.loops))):
            attr=m.attributes.get(name)
            need(attr is not None and attr.domain==domain and attr.data_type=="INT" and len(attr.data)==count,"原生结果源标签缺失")
            result.append([x.value-1 for x in attr.data])
        return result
    finally:
        if obj.mode=="EDIT":need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"未退出原生编辑模式")
        for name in names:
            attr=m.attributes.get(name)
            if attr is not None:m.attributes.remove(attr)
        tools.mesh_select_mode=old_mode
        for o in c.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active

def apply_solidify(obj,data,*,editable,selectable,limit):
    scope(obj,editable,selectable,limit,False);m=obj.data
    need(type(data)is dict and set(data)=={"mode","ids","thickness"} and data["mode"]=="f","参数无效")
    ids=data["ids"];thickness=data["thickness"]
    need(type(ids)is list and ids and all(type(i)is int and 0<=i<len(m.polygons) for i in ids) and len(set(ids))==len(ids),"须明确选择不同原始面")
    t=topology(m);co,ed,fa,fe,refs=t
    vs,es,boundary,degree,expected,eps=selected_region(m,t,ids,limit)
    need(type(thickness) in (int,float) and math.isfinite(thickness) and eps*16<abs(thickness)<=10000,"厚度须为有限非零局部值，绝对值大于精度限制且不超过10000")
    need(bpy.data.user_map(subset={m}).get(m)=={obj},"网格用户无效")
    attrs=capture_attrs(m);oldroles=roles(m);oldmat=material_state(obj);meta=read_metadata(m)
    starts=[p.loop_start for p in m.polygons];obj_sel=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    vsrc,esrc,fsrc,csrc=invoke(obj,ids,thickness,t)
    need(obj.data==m and tuple(bpy.context.selected_objects)==obj_sel and bpy.context.view_layer.objects.active==active,"原生对象范围变化")
    nc,ne,nf,nfe,nrefs=topology(m);newmeta=read_metadata(m)
    need((len(nc),len(ne),len(nf))==expected and max(expected)<=limit and len(m.loops)<=limit*4,"原生选区拓扑数量异常")
    corner_count=sum(map(len,fa));chosen=set(ids)
    need(all(0<=s<len(co) for s in vsrc) and all(-1<=s<len(ed) for s in esrc) and all(0<=s<len(fa) for s in fsrc)
         and all(0<=s<corner_count for s in csrc),"原生源映射越界")
    # Native selects just the new caps. Original identity is independent of coordinates,
    # including authored coincident vertices; each selected source is duplicated exactly once.
    v0={};v1={}
    for j,s in enumerate(vsrc):
        dst=v1 if m.vertices[j].select else v0
        need(s not in dst,"原生重复点源");dst[s]=j
    need(set(v0)==set(range(len(co))) and set(v1)==vs and all(nc[j]==co[i] for i,j in v0.items()),"原始点变化或新帽点丢失")
    need(all((Vector(nc[j])-Vector(co[i])).length>eps for i,j in v1.items()),"新帽没有实际移动")
    el={frozenset(e):i for i,e in enumerate(ne)};fl={cycle(f):i for i,f in enumerate(nf)}
    def eid(a,b,source):
        j=el.get(frozenset((a,b)));need(j is not None and esrc[j]==source,"实际边连接或源不符");return j
    def fid(f,source=None):
        j=fl.get(cycle(f));need(j is not None and (source is None or fsrc[j]==source),"实际面绕向或源不符");return j
    em={};fm={};lm={};caps=[];sides=[];bridges=set();copies={"POINT":list(v1.items()),"EDGE":[],"FACE":[],"CORNER":[]}
    for i,(a,b) in enumerate(ed):
        j=eid(v0[a],v0[b],i);em[i]=j;need(meta[1][i]==newmeta[1][j],"原始边标记变化")
        if i in es:
            k=eid(v1[a],v1[b],i);copies["EDGE"].append((i,k));need(meta[1][i]==newmeta[1][k],"新帽边标记变化")
    for v in degree:bridges.add(eid(v0[v],v1[v],-1))
    need(len(set(em.values())|{j for _,j in copies["EDGE"]}|bridges)==len(ne),"实际边映射不完整")
    def corner(old_face,old_vertex,new_face,new_vertex):
        a=starts[old_face]+fa[old_face].index(old_vertex);b=m.polygons[new_face].loop_start+nf[new_face].index(new_vertex)
        need(csrc[b]==a,"角属性来源与实际面、点不符");return a,b
    for i,f in enumerate(fa):
        j=fid([v0[v] for v in f],i);fm[i]=j
        need(meta[2][i]==newmeta[2][j],"原面材质着色变化")
        for v in f:
            a,b=corner(i,v,j,v0[v]);lm[a]=b
        if i in chosen:
            k=fid([v1[v] for v in reversed(f)],i);caps.append(k);copies["FACE"].append((i,k))
            need(meta[2][i]==newmeta[2][k],"新帽材质着色变化")
            for v in f:copies["CORNER"].append(corner(i,v,k,v1[v]))
    # A side wall may inherit the *unselected* adjacent face's exact data.
    # Observe the native donor and verify it is incident on this old boundary edge.
    for e,(a,b) in boundary.items():
        j=fid([v0[b],v0[a],v1[a],v1[b]]);donor=fsrc[j]
        need(any(row[0]==donor for row in refs[e]),"原生侧壁来源非原始相邻面")
        sides.append(j);copies["FACE"].append((donor,j))
        need(meta[2][donor]==newmeta[2][j],"侧壁材质着色未按原生供体复制")
        for v in (a,b):
            copies["CORNER"].append(corner(donor,v,j,v0[v]));copies["CORNER"].append(corner(donor,v,j,v1[v]))
    need(len(set(fm.values())|set(caps)|set(sides))==len(nf),"面映射不完整")
    if "material_index" in attrs and m.attributes.get("material_index") is None:
        domain,kind,values=attrs.pop("material_index")
        need(domain=="FACE" and kind=="INT" and all(v==0 for v in values) and all(p.material_index==0 for p in m.polygons),"材质索引属性丢失")
    if bpy.app.version==(5,3,1):
        current=capture_attrs(m);synthesized=(set(current)&set(SHARED_UV_SELECTION_53))-set(attrs)
        if synthesized:
            need(not (set(attrs)&set(SHARED_UV_SELECTION_53)) and len(m.uv_layers)>0 and
                 all(key in current and current[key][:2]==shape and not any(current[key][2]) for key,shape in SHARED_UV_SELECTION_53.items()),"新增了非预期共享 UV 选择属性")
    try:_check_attrs(m,attrs,{"POINT":v0,"EDGE":em,"FACE":fm,"CORNER":lm},copies)
    except ValueError as error:need(False,str(error).replace("独立面挤出",""))
    restore_roles(m,oldroles);need(material_state(obj)==oldmat,"材质槽角色变化")
    need({p.index for p in m.polygons if p.select}==set(caps) and {v.index for v in m.vertices if v.select}==set(v1.values())
         and {e.index for e in m.edges if e.select}=={j for _,j in copies["EDGE"]},"新帽选择与原生回执不符")
    return {"before":[len(co),len(ed),len(fa)],"after":list(expected),"thickness":thickness,
            "faces":sorted(caps),"originalFaces":sorted(fm.values()),"sideFaces":sorted(sides),
            "vertexSources":vsrc,"edgeSources":[None if i==-1 else i for i in esrc],"faceSources":fsrc,"cornerSources":csrc,
            "originalVertices":[v0[i] for i in range(len(co))],"capVertices":[v1.get(i) for i in range(len(co))],
            "sideUvCollapsed":bool(m.uv_layers and sides)}
