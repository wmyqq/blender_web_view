"""Native Blender Degenerate Dissolve, with protected original identities."""
import bpy,bmesh,math
from math import isfinite
from individual_extrude import (capture_attrs,roles,restore_roles,read_metadata,
                                material_state,local_id,has_hidden,attribute_schema,sizes)


def need(x,msg):
    if not x:raise ValueError(msg)


def threshold_range():
    prop=bpy.ops.mesh.dissolve_degenerate.get_rna_type().properties['threshold']
    return {'min':float(prop.hard_min),'max':float(prop.hard_max),'default':float(prop.default)}


def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,"预览帧不能进行退化溶解")
    need(obj is not None and obj.type=='MESH' and obj.data is not None and obj.mode=='OBJECT'
         and bpy.context.mode=='OBJECT' and not obj.data.is_editmode,"退化溶解需要原始网格")
    mesh=obj.data
    need(local_id(obj) and local_id(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select,
         "退化溶解要求可见可选、独占的本地网格")
    need(not (obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or obj.modifiers or
              mesh.shape_keys or mesh.has_custom_normals or obj.vertex_groups or mesh.skin_vertices),
         "退化溶解不支持父级、动画、约束、修改器、形态键、自定义角法线或顶点组/蒙皮")
    need(not any(getattr(mesh,'use_mirror_'+k,False) for k in ('x','y','z','topology')),"请关闭原生网格编辑对称")
    tools=bpy.context.scene.tool_settings
    need(not (tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or tools.use_transform_correct_face_attributes),
         "请关闭自动合并与属性纠正")
    need(not has_hidden(mesh),"退化溶解不支持隐藏元素")
    v,e,f,l=sizes(mesh)
    need(e>0 and max(v,e,f)<=limit and l<=limit*4,"退化溶解没有边或超出网格编辑上限")
    attribute_schema(mesh);material_state(obj)
    return mesh


def degenerate_dissolve_state(obj,*,editable,selectable,limit,preview=False):
    try:
        source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
        return None,threshold_range()
    except (ValueError,RuntimeError,TypeError,IndexError,ReferenceError,OverflowError) as e:
        return str(e).replace("独立面挤出","退化溶解") if isinstance(e,ValueError) else "无法核验退化溶解原始网格",None


def _cycle(items):
    # Valid face rings have unique source IDs, so their canonical oriented
    # cycle starts at the minimum ID; no rotations of a large n-gon needed.
    row=tuple(items)
    j=row.index(min(row))
    return row[j:]+row[:j]


def read_topology(mesh):
    coords=[tuple(v.co) for v in mesh.vertices]
    need(all(isfinite(c) for p in coords for c in p),'退化溶解原始坐标无效')
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(e)==2 and all(0<=i<len(coords) for i in e) for e in ordered)
         and len(set(ordered))==len(edges),'退化溶解原始边拓扑异常')
    faces=[];cycles=set();refs=[[] for _ in edges];face_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices);start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coords) for i in vs),'退化溶解原始面环异常')
        key=frozenset(vs)
        need(key not in cycles,'退化溶解不支持重复面')
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),'退化溶解原始面边索引异常')
            refs[e].append(p.index);es.append(e)
        faces.append(vs);face_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),'退化溶解原始面循环异常')
    return coords,edges,faces,face_edges,refs


def scope(topo,mode,ids):
    coords,edges,faces,face_edges,_=topo
    raw=set(ids)
    if mode=='v':
        sv=raw
        se={i for i,edge in enumerate(edges) if set(edge)<=sv}
        sf={i for i,f in enumerate(faces) if set(f)<=sv}
    else:
        se=raw
        sv={v for i in se for v in edges[i]}
        sf={i for i,ee in enumerate(face_edges) if set(ee)<=se}
    need(bool(se),"退化溶解请选择至少一条边或它的端点")
    protect=(set(range(len(coords)))-sv,
             {i for i,edge in enumerate(edges) if not sv.intersection(edge)},
             {i for i,face in enumerate(faces) if not sv.intersection(face)})
    return (sv,se,sf),protect


def native(obj,topo,mode,ids,threshold,selected,protected):
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    prev=layer.objects.active;old_selected=tuple(ctx.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    completed=False;names=[];mesh=obj.data;result=None
    try:
        # Negative tags identify protected original elements. Affected positive
        # tags may be merged/interpolated by native Blender and are NOT used to
        # assert one-to-one identity (notably degenerate neighboring faces).
        for domain,original,keep in zip(('POINT','EDGE','FACE'),topo[:3],protected):
            a=mesh.attributes.new('Web Degenerate '+domain,'INT',domain);names.append(a.name)
            if original:a.data.foreach_set('value',[-(i+1) if i in keep else (i+1) for i in range(len(original))])
        for o in old_selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=tuple(k==mode for k in 'vef')
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入退化溶解原生编辑模式")
        need(tuple(ctx.objects_in_mode)==(obj,),"退化溶解无法隔离单个编辑对象")
        bm=bmesh.from_edit_mesh(mesh);seqs=(bm.verts,bm.edges,bm.faces)
        tags=tuple(seq.layers.int.get(name) for seq,name in zip(seqs,names))
        need(all(tag is not None or not len(seq) for seq,tag in zip(seqs,tags)),"退化溶解原生标识缺失")
        maps=tuple({abs(el[tag])-1:el for el in seq} for seq,tag in zip(seqs,tags))
        need(all(len(mapping)==len(seq)==len(old) and set(mapping)==set(range(len(old)))
                 for mapping,seq,old in zip(maps,seqs,topo[:3])),"退化溶解初始标识异常")
        vm,em,fm=maps;vt=tags[0]
        need(all(tuple(vm[i].co)==co for i,co in enumerate(topo[0]))
             and all(frozenset(abs(v[vt])-1 for v in em[i].verts)==frozenset(e) for i,e in enumerate(topo[1]))
             and all(_cycle(abs(v[vt])-1 for v in fm[i].verts)==_cycle(f) for i,f in enumerate(topo[2])),
             "退化溶解原生初始拓扑不符")
        for seq in reversed(seqs):
            for el in seq:el.select=False
        bm.select_history.clear();bm.faces.active=None
        for i in ids:maps['ve'.index(mode)][i].select_set(True)
        bm.select_flush_mode()
        need(tuple({abs(el[tag])-1 for el in seq if el.select} for seq,tag in zip(seqs,tags))==selected,
             "退化溶解原生选择不符")
        bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.dissolve_degenerate.poll(),"Blender 无法执行退化溶解")
        need(bpy.ops.mesh.dissolve_degenerate('EXEC_DEFAULT',threshold=threshold)=={'FINISHED'},
             "Blender 未完成原生退化溶解")
        need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出退化溶解原生编辑模式")
        result=[]
        for domain,name,count in zip(('POINT','EDGE','FACE'),names,sizes(mesh)[:3]):
            a=mesh.attributes.get(name)
            need((a is None and not count) or (a is not None and a.domain==domain and a.data_type=='INT'
                 and len(a.data)==count),"退化溶解结果标识异常")
            result.append([row.value for row in a.data] if a is not None else [])
        completed=True
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出退化溶解原生编辑模式")
        for name in names:
            a=mesh.attributes.get(name)
            if a is not None:mesh.attributes.remove(a)
        if not completed:tools.mesh_select_mode=old_mode
        for o in ctx.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=prev
    return result


def verify_native_uv_selection_additions(before,after,uvnames,corner_count,face_count,version):
    """Only the complete native Blender 5.3.1 default trio may materialize."""
    need(set(before)<=set(after),"退化溶解原生属性丢失，未保存")
    added=set(after)-set(before)
    if not added:return
    expected={'.uv_select_vert':('CORNER',corner_count),'.uv_select_edge':('CORNER',corner_count),
              '.uv_select_face':('FACE',face_count)}
    need(tuple(version)==(5,3,1)and bool(uvnames)and added==set(expected)and not(set(before)&set(expected)),
         "退化溶解新增了意外或部分原生属性，未保存")
    for name,(domain,size)in expected.items():
        d,kind,values=after[name]
        need(d==domain and kind=='BOOLEAN'and len(values)==size and all(v is False for v in values),
             "退化溶解新增原生 UV 选区标志异常，未保存")


def protected_maps(topo,new,protected,tags):
    maps=[]
    for old,after,keep,raw in zip(topo[:3],new[:3],protected,tags):
        need(len(raw)==len(after),"退化溶解结果标识数量不符")
        mapped={-tag-1:i for i,tag in enumerate(raw) if tag<0}
        need(len(mapped)==sum(tag<0 for tag in raw) and set(mapped)==keep,
             "退化溶解改变了受保护的原始身份")
        maps.append(mapped)
    vm,em,fm=maps
    need(all(topo[0][i]==new[0][j] for i,j in vm.items()),"退化溶解移动了无关原始点")
    need(all(frozenset(vm[v] for v in topo[1][i])==frozenset(new[1][j]) for i,j in em.items()),
         "退化溶解改变了无关原始边")
    need(all(_cycle(vm[v] for v in topo[2][i])==_cycle(new[2][j]) for i,j in fm.items()),
         "退化溶解改变了无关原始面")
    return maps


def unchanged(topo,new,tags):
    # A native FINISHED result may be a no-op or reorder raw element indices.
    if tuple(map(len,topo[:3]))!=tuple(map(len,new[:3])):return False
    v=[abs(tag)-1 for tag in tags[0]]
    if set(v)!=set(range(len(topo[0]))):return False
    return (all(topo[0][i]==new[0][j] for j,i in enumerate(v)) and
            {frozenset(e) for e in topo[1]}=={frozenset(v[i] for i in e) for e in new[1]} and
            {_cycle(f) for f in topo[2]}=={_cycle(v[i] for i in f) for f in new[2]})


def apply_degenerate_dissolve(obj,data,*,editable,selectable,limit):
    need(type(data)is dict and set(data)=={'mode','ids','threshold'} and type(data['mode']) is str
         and data['mode'] in ('v','e'),"退化溶解参数无效")
    mode,ids,t=data['mode'],data['ids'],data['threshold']
    mesh=source(obj,editable=editable,selectable=selectable,limit=limit)
    topo=read_topology(mesh);coord,edges,faces,_,_=topo
    count=len(coord) if mode=='v' else len(edges)
    limits=threshold_range()
    need(type(ids)is list and 1<=len(ids)<=count and all(type(i)is int and 0<=i<count for i in ids)
         and len(set(ids))==len(ids) and type(t) in (float,int) and math.isfinite(t)
         and limits['min']<=t<=limits['max'],"退化溶解需有效原始选择及原生阈值范围")
    selected,protected=scope(topo,mode,ids)
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},"退化溶解需要独占网格且无外部引用")
    old_attrs=capture_attrs(mesh);old_mat=material_state(obj);old_roles=roles(mesh)
    old_meta=read_metadata(mesh);old_starts=[f.loop_start for f in mesh.polygons]
    uvnames={u.name for u in mesh.uv_layers};before_selection=tuple(bpy.context.selected_objects)
    active=bpy.context.view_layer.objects.active
    users={mat:mat.users for mat in bpy.data.materials}
    tags=native(obj,topo,mode,ids,t,selected,protected)
    need(obj.data==mesh and bpy.context.mode=='OBJECT' and tuple(bpy.context.selected_objects)==before_selection
         and bpy.context.view_layer.objects.active==active,"退化溶解改变对象选择范围")
    new=read_topology(mesh)
    need(max(sizes(mesh)[:3])<=limit and sizes(mesh)[3]<=limit*4,"退化溶解超出编辑上限")
    vm,em,fm=protected_maps(topo,new,protected,tags)
    need(not unchanged(topo,new,tags),"退化溶解没有有效原生几何变化，未写入")
    new_meta=read_metadata(mesh)
    for i,mp in enumerate((vm,em,fm)):
        need(all(old_meta[i][a]==new_meta[i][b] for a,b in mp.items()),"退化溶解改变了保护网格标记")
    lm={}
    for i,j in fm.items():
        for k,v in enumerate(faces[i]):
            lm[old_starts[i]+k]=mesh.polygons[j].loop_start+new[2][j].index(vm[v])
    mappings={'POINT':vm,'EDGE':em,'FACE':fm,'CORNER':lm}
    domain_counts=dict(zip(('POINT','EDGE','FACE','CORNER'),sizes(mesh)))
    defaults={'material_index':('FACE','INT',0),'sharp_face':('FACE','BOOLEAN',False),
              'sharp_edge':('EDGE','BOOLEAN',False),'.uv_seam':('EDGE','BOOLEAN',False)}
    for uv in uvnames:
        for prefix in ('.pn.','.vs.','.es.'):defaults[prefix+uv]=('CORNER','BOOLEAN',False)
    # Native BMesh can omit an optional default layer, e.g. after all flat
    # faces or sharp edges were dissolved. Preserve the original schema on
    # nonempty domains, materializing ONLY the native implicit default. The
    # protected values below must still be exact; no authored layer is guessed.
    after=capture_attrs(mesh)
    for name,(domain,kind,value) in defaults.items():
        if name in old_attrs and name not in after and domain_counts[domain]:
            need(old_attrs[name][:2]==(domain,kind),"退化溶解原始内建属性异常")
            a=mesh.attributes.new(name,kind,domain)
            need(a.name==name and a.domain==domain and a.data_type==kind and len(a.data)==domain_counts[domain],
                 "退化溶解无法恢复原生默认属性")
            a.data.foreach_set('value',[value]*len(a.data))
    after=capture_attrs(mesh)
    structural={'.edge_verts','.corner_vert','.corner_edge'}
    def empty_optional(name,record):
        return domain_counts[record[0]]==0 and (name in defaults or name in structural)
    comparable_before={n:r for n,r in old_attrs.items() if n in after or not empty_optional(n,r)}
    # The native edit path may initialize empty structural arrays or
    # optional built-in layers consisting entirely of default values.
    def native_default(name,record):
        default=defaults.get(name)
        return default is not None and record[:2]==default[:2] and all(v==default[2] for v in record[2])
    comparable_after={n:r for n,r in after.items() if n in old_attrs or not
                      ((n in structural and domain_counts[r[0]]==0) or native_default(n,r))}
    verify_native_uv_selection_additions(comparable_before,comparable_after,uvnames,len(mesh.loops),len(mesh.polygons),bpy.app.version)
    for name,(domain,kind,vals) in comparable_before.items():
        nd,nk,newvals=after[name]
        need((nd,nk)==(domain,kind),"退化溶解原生属性域改变")
        if name in ('.edge_verts','.corner_vert','.corner_edge','position'):continue
        need(all(vals[i]==newvals[j] for i,j in mappings[domain].items()),"退化溶解改变了保护属性: "+name)
    need(not has_hidden(mesh) and material_state(obj)==old_mat and
         {mat:mat.users for mat in bpy.data.materials}==users,"退化溶解改变了原始材质或隐藏状态")
    restore_roles(mesh,old_roles)
    selection=[p.index for p in (mesh.vertices if mode=='v' else mesh.edges) if p.select]
    return {'mode':mode,'sourceIds':sorted(ids),'threshold':t,'before':list(map(len,topo[:3])),
            'after':list(sizes(mesh)[:3]),'selected':selection,
            'protected':{k:[[i,mp[i]] for i in sorted(mp)] for k,mp in zip(('vertices','edges','faces'),(vm,em,fm))}}
