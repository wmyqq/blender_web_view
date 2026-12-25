"""Native Blender Spin for selected point/edge profiles, including axis and full turns."""
from collections import defaultdict
import math
import bpy,bmesh
from mathutils import Vector,Quaternion
from individual_extrude import (local_id,attribute_schema,material_state,has_hidden,
    capture_attrs,roles,restore_roles,_check_attrs,read_metadata,SHARED_UV_SELECTION_53,MAX_PROJECT_MATERIALS)
LABEL="旋绕"
def need(ok,msg):
    if not ok:raise ValueError(LABEL+"："+str(msg))
def clean(e):return str(e).replace("独立面挤出",LABEL)
def cycle(seq):
    s=tuple(seq);i=s.index(min(s));return s[i:]+s[:i]
def topology(m):
    co=[tuple(v.co)for v in m.vertices];ed=[tuple(e.vertices)for e in m.edges]
    need(all(math.isfinite(x)and abs(x)<=10000 for p in co for x in p),"坐标无效或超限")
    keys=[frozenset(e)for e in ed];need(len(set(keys))==len(ed) and all(len(k)==2 and all(0<=v<len(co) for v in k) for k in keys),"边拓扑异常")
    fa=[];refs=[[]for _ in ed];seen=set();starts=[];cursor=0
    for p in m.polygons:
        f=tuple(p.vertices);k=frozenset(f)
        need(len(f)>=3 and len(k)==len(f) and k not in seen and p.loop_start==cursor and p.loop_total==len(f),"面拓扑异常")
        seen.add(k);starts.append(cursor)
        for j,l in enumerate(p.loop_indices):
            a,b=f[j],f[(j+1)%len(f)]
            need(0<=a<len(co) and 0<=l<len(m.loops),"角索引异常")
            row=m.loops[l];e=row.edge_index
            need(row.vertex_index==a and 0<=e<len(ed) and keys[e]==frozenset((a,b)),"面边索引异常")
            refs[e].append(p.index)
        fa.append(f);cursor+=len(f)
    need(cursor==len(m.loops),"角连接不完整")
    return co,ed,fa,refs,starts

def source(obj,editable,selectable,limit,preview=False):
    need(not preview,"预览帧只读")
    need(obj is not None and obj.type=="MESH" and obj.data is not None and obj.mode=="OBJECT" and bpy.context.mode=="OBJECT" and not obj.data.is_editmode,"需要原始网格")
    m=obj.data
    need(local_id(obj) and local_id(m) and editable(obj) and selectable and not obj.hide_select and obj.visible_get() and m.users==1,"需要可见可写独占本地网格")
    need(not(obj.animation_data or m.animation_data or m.shape_keys or obj.modifiers or obj.parent or obj.constraints
             or obj.vertex_groups or m.skin_vertices or m.has_custom_normals),"不支持修改器、动画、父级、约束、蒙皮或自定义法线")
    need(not any(getattr(m,"use_mirror_"+a,False) for a in ("x","y","z","topology")) and not bpy.context.scene.tool_settings.use_mesh_automerge and not bpy.context.scene.tool_settings.use_mesh_automerge_and_split,"请关闭网格镜像编辑、自动合并与拆分")
    matrix=obj.matrix_world.copy();det=matrix.to_3x3().determinant()
    lengths=[matrix.to_3x3().col[i].length for i in range(3)]
    need(all(math.isfinite(c)for row in matrix for c in row) and math.isfinite(det) and abs(det)>1e-10 and min(lengths)>1e-5 and max(lengths)<1e5,"要求有限可逆物体变换")
    need(1<=len(m.vertices)<=limit and max(len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,"源网格没有点或超限")
    attribute_schema(m);need(not has_hidden(m),"不支持隐藏元素");material_state(obj)
    return topology(m),matrix

def spin_wire_block(obj,*,editable,selectable,limit,preview=False):
    try:source(obj,editable,selectable,limit,preview)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,IndexError) as e:
        return clean(e)if isinstance(e,ValueError)else LABEL+"：无法核验原始轮廓"
    return None

def invoke(obj,mode,ids,steps,angle,center,axis,flip,auto,t):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    selected=tuple(context.selected_objects);active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode);ok=False
    m=obj.data;names=[];domains=("POINT","EDGE","FACE","CORNER");counts=(len(t[0]),len(t[1]),len(t[2]),len(m.loops))
    try:
        for domain,count in zip(domains,counts):
            a=m.attributes.new("Web Spin "+domain,"INT",domain);names.append(a.name)
            if count:a.data.foreach_set("value",range(1,count+1))
        for o in selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(mode=="v",mode=="e",False)
        need(bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"} and tuple(context.objects_in_mode)==(obj,),"无法隔离编辑模式")
        bm=bmesh.from_edit_mesh(m)
        seq=bm.verts if mode=="v" else bm.edges;tag=seq.layers.int.get(names[0 if mode=="v" else 1])
        need(tag is not None,"原生选择缺少源标识")
        byid={e[tag]-1:e for e in seq};need(len(byid)==len(seq) and set(byid)==set(range(counts[0 if mode=="v" else 1])),"原生选择源标识异常")
        for group in (bm.faces,bm.edges,bm.verts):
            for e in group:e.select=False
        bm.select_history.clear()
        for i in ids:byid[i].select_set(True)
        bm.select_flush_mode()
        # This endpoint is a point/edge profile operation, not a region-face
        # extrusion. Do not include face elements implicitly flushed by v/e mode.
        for f in bm.faces:f.select=False
        bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.spin.poll() and bpy.ops.mesh.spin('EXEC_DEFAULT',steps=steps,dupli=False,angle=math.radians(angle),
          use_auto_merge=auto,use_normal_flip=flip,center=center,axis=axis)=={"FINISHED"},"Blender 未完成原生旋绕")
        need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"无法退出原生编辑模式")
        result=[]
        for name,domain,count in zip(names,domains,(len(m.vertices),len(m.edges),len(m.polygons),len(m.loops))):
            a=m.attributes.get(name)
            # Empty domains may be canonicalized away by native mesh conversion.
            if not count and a is None:result.append([]);continue
            need(a is not None and a.domain==domain and a.data_type=="INT" and len(a.data)==count,"原生结果源标识缺失")
            result.append([x.value-1 for x in a.data])
        ok=True;return result
    finally:
        try:
            if obj.mode=="EDIT":need(bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"},"无法退出原生编辑模式")
            for name in names:
                a=m.attributes.get(name)
                if a is not None:m.attributes.remove(a)
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in context.selected_objects:o.select_set(False)
            for o in selected:o.select_set(True)
            layer.objects.active=active

def apply_spin_wire(obj,data,*,editable,selectable,limit):
    try:return _apply(obj,data,editable,selectable,limit)
    except ValueError as e:raise ValueError(clean(e)) from e
def _apply(obj,data,editable,selectable,limit):
    t,matrix=source(obj,editable,selectable,limit);co,ed,fa,refs,starts=t;m=obj.data
    required={"mode","ids","axis","center","angle","steps","flipNormals"}
    need(type(data)is dict and set(data) in (required,required|{"autoMerge"}),"参数无效")
    mode,ids,axis,center,angle,steps,flip=(data[k]for k in ("mode","ids","axis","center","angle","steps","flipNormals"));auto=data.get("autoMerge",False)
    need(mode in ("v","e") and type(ids)is list and ids and all(type(i)is int and 0<=i<(len(co)if mode=="v"else len(ed))for i in ids) and len(ids)==len(set(ids)),"须明确选择原始点或边")
    need(axis in ("X","Y","Z") and type(center)is list and len(center)==3 and all(type(c)in(int,float)and -10000<=c<=10000 and math.isfinite(c)for c in center)
         and type(angle)in(int,float)and math.isfinite(angle)and 0<abs(angle)<=360 and type(steps)is int and 1<=steps<=limit
         and type(flip)is bool and type(auto)is bool,"轴、局部中心、角度或步数无效")
    chosen=set(ids)
    vs=sorted(chosen if mode=="v" else {v for i in chosen for v in ed[i]})
    sv=set(vs);es=sorted(chosen if mode=="e"else {i for i,(a,b)in enumerate(ed)if a in sv and b in sv});se=set(es)
    # Conservatively budget the unmerged native result; if merge succeeds it
    # uses fewer records. No all-pairs proximity test: poles/seams can coincide.
    V,E,F=len(co),len(ed),len(fa);n,q=len(vs),len(es);oldloops=len(m.loops)
    bound=(V+n*steps,E+(q+n)*steps,F+q*steps)
    need(max(bound)<=limit and oldloops+4*q*steps<=limit*4,"结果超出编辑预算")
    c=matrix@Vector(center);a=(matrix.to_3x3()@Vector(tuple(float(i=="XYZ".index(axis))for i in range(3))))
    need(all(math.isfinite(x) for x in (*c,*a)) and a.length>1e-8,"无效旋绕轴")
    a.normalize();inv=matrix.inverted()
    need(bpy.data.user_map(subset={m}).get(m)=={obj} and len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,"需要原始网格独占")
    users={mat:mat.users for mat in bpy.data.materials}
    attrs,oldroles,oldmat=capture_attrs(m),roles(m),material_state(obj);meta=read_metadata(m)
    selected=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active;cursor=bpy.context.scene.cursor.location.copy()
    vsrc,esrc,fsrc,csrc=invoke(obj,mode,ids,steps,angle,c,a,flip,auto,t)
    need(obj.data==m and tuple(bpy.context.selected_objects)==selected and bpy.context.view_layer.objects.active==active and bpy.context.scene.cursor.location==cursor,"原生旋绕改变了对象范围或3D游标")
    nc,ne,nf,nrefs,nstarts=topology(m);newmeta=read_metadata(m)
    after=(len(nc),len(ne),len(nf))
    merged=after==(bound[0]-n,bound[1]-q,bound[2])
    need((after==bound or (auto and merged)) and max(after)<=limit and len(m.loops)<=limit*4,"原生旋绕拓扑数量异常")
    need(all(0<=i<V for i in vsrc) and all(-1<=i<E for i in esrc) and all(-1<=i<F for i in fsrc) and all(-1<=i<oldloops for i in csrc),"原生源标识越界")
    # Native appends rings, retaining the original prefix. Verify identity,
    # coordinates, original edges/faces and copied tags, rather than inferring
    # identity from nearest coordinates (axis points can coincide).
    need(vsrc[:V]==list(range(V)) and nc[:V]==co,"原始点标识或坐标改变")
    grouped=defaultdict(list)
    for j,i in enumerate(vsrc):grouped[i].append(j)
    need(all(len(grouped[i])==(steps+1-int(merged) if i in sv else 1)for i in range(V)),"原生环点源数量不符")
    ringmap=[[grouped[i][k] for i in vs]for k in range(steps+1-int(merged))]
    if merged:ringmap.append(ringmap[0][:])
    nmap={i:j for j,i in enumerate(vs)}
    # World-space native rotation under a nonuniform object scale isn't a
    # local circular sweep. Verify with inverse matrix and allow numerical
    # float error, not coordinate uniqueness.
    world={i:matrix@Vector(co[i]) for i in vs}
    eps=max(1e-6,max(abs(x)for i in vs for x in co[i])*3e-7,max((world[i]-c).length for i in vs)*max(inv.to_3x3().col[k].length for k in range(3))*5e-6)
    for k,row in enumerate(ringmap):
        if k==0 or merged and k==steps:continue
        rotation=Quaternion(a,-math.radians(angle)*k/steps)
        for i,j in zip(vs,row):
            predicted=inv@(c+rotation@(world[i]-c))
            need((Vector(nc[j])-predicted).length<=eps,"原生旋绕点与世界轴结果不符")
    edge_lookup={frozenset(v):i for i,v in enumerate(ne)};face_lookup={cycle(v):i for i,v in enumerate(nf)}
    def eid(a,b,src):
        j=edge_lookup.get(frozenset((a,b)));need(j is not None and esrc[j]==src,"缺少原生环边或纵向边");return j
    def fid(f):
        j=face_lookup.get(cycle(f));need(j is not None,"原生面绕向或连接不符");return j
    oldv={i:i for i in range(V)};olde={};oldf={};oldc={}
    copies={d:[]for d in ("POINT","EDGE","FACE","CORNER")}
    all_edges=set();all_faces=set();rings=[]
    for i,(u,v) in enumerate(ed):
        j=eid(u,v,i);olde[i]=j;all_edges.add(j);need(meta[1][i]==newmeta[1][j],"原边标记变化")
    for i,f in enumerate(fa):
        j=fid(f);oldf[i]=j;all_faces.add(j);need(fsrc[j]==i and meta[2][i]==newmeta[2][j],"原始面属性或源变化")
        for v in f:
            a0=starts[i]+f.index(v);b0=nstarts[j]+nf[j].index(v);need(csrc[b0]==a0,"原始角源变化");oldc[a0]=b0
    newfaces=[]
    for k,row in enumerate(ringmap):
        eids=[]
        for e in es:
            u,v=ed[e];j=eid(row[nmap[u]],row[nmap[v]],e);eids.append(j);all_edges.add(j)
            if k and (not merged or k!=steps):
                copies["EDGE"].append((e,j));need(meta[1][e]==newmeta[1][j],"环边标记未复制")
        rings.append(sorted(eids))
        if k==0:continue
        prev=ringmap[k-1]
        for i,j,p in zip(vs,row,prev):
            if not merged or k!=steps:copies["POINT"].append((i,j))
            all_edges.add(eid(p,j,-1))
        for e in es:
            u,v=ed[e];u,v=nmap[u],nmap[v]
            f=(prev[u],prev[v],row[v],row[u])
            if flip:f=tuple(reversed(f))
            j=face_lookup.get(cycle(f))
            # Face-adjacent edges may follow the original incident face's
            # winding rather than its raw edge order. Use actual native donor.
            if j is None and refs[e]:j=face_lookup.get(cycle(tuple(reversed(f))))
            need(j is not None and j not in all_faces,"原生旋绕面连接或绕向不符")
            all_faces.add(j);newfaces.append(j);donor=fsrc[j]
            if donor<0:
                need(not refs[e] and all(csrc[l]==-1 for l in m.polygons[j].loop_indices),"裸线新面的原生默认角来源异常")
            else:
                need(donor in refs[e] and meta[2][donor]==newmeta[2][j],"侧面属性供体不是原边相邻面")
                copies["FACE"].append((donor,j))
                for l in m.polygons[j].loop_indices:
                    srcv=vsrc[m.loops[l].vertex_index];need(srcv in fa[donor],"原生角供体点不符")
                    oldloop=starts[donor]+fa[donor].index(srcv)
                    need(csrc[l]==oldloop,"原生角源不符");copies["CORNER"].append((oldloop,l))
    need(len(all_edges)==len(ne) and len(all_faces)==len(nf) and len(newfaces)==q*steps,"原生旋绕环拓扑不完整")
    # A point-only arc has no source or output faces. Blender may
    # canonicalize the empty built-in sharp_face layer away; no authored
    # face value exists. Do not exempt any nonempty or custom layer.
    if "sharp_face" in attrs and m.attributes.get("sharp_face") is None:
        domain,kind,values=attrs["sharp_face"]
        if domain=="FACE" and kind=="BOOLEAN" and not values and not m.polygons:
            attrs.pop("sharp_face")
    # Spinning a lone point creates the first edges; Blender now
    # materializes its internal endpoint array. Verify it matches the
    # parsed native edges, then admit only this exact built-in schema.
    if E==0 and ".edge_verts" not in attrs and m.attributes.get(".edge_verts") is not None:
        a0=m.attributes[".edge_verts"]
        need(a0.domain=="EDGE" and a0.data_type=="INT32_2D" and len(a0.data)==len(ne)
             and all(tuple(row.value)==pair for row,pair in zip(a0.data,ne)),"原生新增内部边索引异常")
        attrs[".edge_verts"]=("EDGE","INT32_2D",[])
    if "material_index" in attrs and m.attributes.get("material_index") is None:
        domain,kind,values=attrs.pop("material_index")
        need(domain=="FACE"and kind=="INT"and all(v==0 for v in values)and all(p.material_index==0 for p in m.polygons),"材质索引属性丢失")
    if bpy.app.version==(5,3,1):
        current=capture_attrs(m);synthesized=(set(current)&set(SHARED_UV_SELECTION_53))-set(attrs)
        if synthesized:need(not(set(attrs)&set(SHARED_UV_SELECTION_53)) and len(m.uv_layers)>0 and
                          all(key in current and current[key][:2]==shape and not any(current[key][2]) for key,shape in SHARED_UV_SELECTION_53.items()),"新增了非预期共享UV选择属性")
    _check_attrs(m,attrs,{"POINT":oldv,"EDGE":olde,"FACE":oldf,"CORNER":oldc},copies);restore_roles(m,oldroles)
    need(not has_hidden(m) and not m.has_custom_normals and material_state(obj)==oldmat and {mat:mat.users for mat in bpy.data.materials}==users,"原始属性或材质引用改变")
    need({v.index for v in m.vertices if v.select}==set(ringmap[-1]) and {e.index for e in m.edges if e.select}==set(rings[-1]) and not any(p.select for p in m.polygons)
         and tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(mode=="v",mode=="e",False),"原生选择不是仅最后一环")
    source_or_none=lambda arr:[None if i==-1 else i for i in arr]
    return {"sourceIds":sorted(ids),"mode":mode,"axis":axis,"center":center,"angle":angle,"steps":steps,"flipNormals":flip,
        "autoMerge":auto,"mergedSeam":merged,"sourceVertices":vs,"sourceEdges":es,"before":[V,E,F],"after":list(after),
        "ringVertices":ringmap,"ringEdges":rings,"faces":sorted(newfaces),"selected":sorted(ringmap[-1]if mode=="v"else rings[-1]),
        "vertexSources":vsrc,"edgeSources":source_or_none(esrc),"faceSources":source_or_none(fsrc),"cornerSources":source_or_none(csrc),
        "originalVertices":list(range(V)),"originalEdges":[olde[i] for i in range(E)],"originalFaces":[oldf[i] for i in range(F)]}
