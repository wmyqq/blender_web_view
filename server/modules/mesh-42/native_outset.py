"""Native Blender Outset on selected face regions; original geometry is preserved."""
import bpy,bmesh,math
from math import isfinite
from individual_extrude import (capture_attrs,roles,restore_roles,read_metadata,
                                material_state,local_id,has_hidden,attribute_schema,sizes)

def need(ok,msg):
    if not ok:raise ValueError(msg)

def thickness_range():
    prop=bpy.ops.mesh.inset.get_rna_type().properties['thickness']
    return {'min':float(prop.hard_min),'max':float(prop.hard_max),'default':float(prop.default)}

def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,'预览帧不能外插原始网格')
    need(obj is not None and obj.type=='MESH' and obj.data is not None and obj.mode=='OBJECT'
         and bpy.context.mode=='OBJECT' and not obj.data.is_editmode,'外插需要原始网格')
    mesh=obj.data
    need(local_id(obj) and local_id(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select,
         '外插要求可见可选、独占本地网格')
    need(not (obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or obj.modifiers or
              mesh.shape_keys or mesh.has_custom_normals or obj.vertex_groups or mesh.skin_vertices),
         '外插不支持父级、动画、约束、修改器、形态键、自定义角法线或顶点组/蒙皮')
    need(not any(getattr(mesh,'use_mirror_'+k,False) for k in ('x','y','z','topology')),'请关闭原生网格编辑对称')
    matrix=obj.matrix_world;det=matrix.to_3x3().determinant()
    need(all(isfinite(x) for row in matrix for x in row) and isfinite(det) and abs(det)>1e-10,
         '外插需要有限可逆物体矩阵')
    tool=bpy.context.scene.tool_settings
    need(not (tool.use_mesh_automerge or tool.use_mesh_automerge_and_split or tool.use_transform_correct_face_attributes),
         '外插要求关闭自动合并与属性纠正')
    need(not has_hidden(mesh),'外插不支持隐藏元素')
    v,e,f,l=sizes(mesh)
    need(f>=2 and max(v,e,f)<=limit and l<=limit*4,'外插需要邻面且不超过网格编辑上限')
    attribute_schema(mesh);material_state(obj)
    # Retain the known 5.3.1 shared UV selection contract, independently
    # verified only for the previous compatibility cohort.
    if bpy.app.version==(5,3,1):
        shared={'.uv_select_vert':('CORNER','BOOLEAN'),'.uv_select_edge':('CORNER','BOOLEAN'),
                '.uv_select_face':('FACE','BOOLEAN')}
        present={a.name for a in mesh.attributes}&set(shared)
        need(present in (set(),set(shared)) and (not present or bool(mesh.uv_layers)),
             '外插不支持部分或无 UV 的原生共享选择属性')
        for name in present:
            a=mesh.attributes[name]
            need((a.domain,a.data_type)==shared[name] and not any(row.value for row in a.data),
                 '外插不支持非空共享 UV 选择，未写入')
        a=mesh.attributes.get('uv_seam')
        if a is not None:
            need((a.domain,a.data_type)==('EDGE','BOOLEAN') and
                 all(row.value==e.use_seam for row,e in zip(a.data,mesh.edges)),
                 '外插原生属性异常：UV 接缝')
    return mesh

def outset_state(obj,*,editable,selectable,limit,preview=False):
    try:
        source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
        return None,thickness_range()
    except (ValueError,RuntimeError,TypeError,IndexError,ReferenceError,OverflowError,AttributeError) as e:
        return str(e).replace('独立面挤出','外插') if isinstance(e,ValueError) else '无法核验原始外插网格',None

def _cycle(items):
    # Valid face rings have unique source IDs, so their canonical oriented
    # cycle starts at the minimum ID; no rotations of a large n-gon needed.
    row=tuple(items)
    j=row.index(min(row))
    return row[j:]+row[:j]


def read_topology(mesh):
    coords=[tuple(v.co) for v in mesh.vertices]
    need(all(isfinite(c) for p in coords for c in p),'外插原始坐标无效')
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(e)==2 and all(0<=i<len(coords) for i in e) for e in ordered)
         and len(set(ordered))==len(edges),'外插原始边拓扑异常')
    faces=[];cycles=set();refs=[[] for _ in edges];face_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices);start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coords) for i in vs),'外插原始面环异常')
        key=frozenset(vs)
        need(key not in cycles,'外插不支持重复面')
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),'外插原始面边索引异常')
            refs[e].append(p.index);es.append(e)
        faces.append(vs);face_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),'外插原始面循环异常')
    return coords,edges,faces,face_edges,refs



def witness(i):
    k=i+1
    return (k*7919+k*k*97)%104729+1

def selected_scope(topo,ids):
    co,edges,faces,face_edges,refs=topo
    chosen=set(ids)
    need(any(chosen.intersection(ref) and set(ref)-chosen for ref in refs),
         '外插选区至少需要一个与未选面共享的边')
    sv={v for i in chosen for v in faces[i]}
    return ({i for i,e in enumerate(edges) if not sv.intersection(e)},
            {i for i,f in enumerate(faces) if not sv.intersection(f)})

def native(obj,topo,ids,t,even,outer):
    ctx=bpy.context;lay=ctx.view_layer;tools=ctx.scene.tool_settings
    old=tuple(ctx.selected_objects);active=lay.objects.active;old_mode=tuple(tools.mesh_select_mode)
    success=False;mesh=obj.data;names=[];result=[]
    try:
        # Blender interpolates these temporary integer layers on NEW elements.
        # Only original candidates matching both labels AND original topology
        # are accepted below; never assign lineage to all new elements.
        for domain,items in zip(('POINT','EDGE','FACE'),topo[:3]):
            for suffix,values in (('ID',range(1,len(items)+1)),('Witness',(witness(i) for i in range(len(items))))):
                a=mesh.attributes.new('Web Outset '+domain+' '+suffix,'INT',domain);names.append(a.name)
                a.data.foreach_set('value',list(values))
        for o in old:o.select_set(False)
        obj.select_set(True);lay.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and tuple(ctx.objects_in_mode)==(obj,),
             '无法隔离外插网格')
        bm=bmesh.from_edit_mesh(mesh);seqs=(bm.verts,bm.edges,bm.faces)
        tags=[seq.layers.int.get(name) for seq,name in zip((bm.verts,bm.verts,bm.edges,bm.edges,bm.faces,bm.faces),names)]
        need(all(tag is not None for tag in tags),'外插原生源标识缺失')
        maps=[]
        for k,seq in enumerate(seqs):
            a,b=tags[2*k:2*k+2];oldmap={el[a]-1:el for el in seq}
            need(set(oldmap)==set(range(len(topo[k]))) and len(seq)==len(oldmap) and
                 all(el[b]==witness(i) for i,el in oldmap.items()),'外插原生源标识异常')
            maps.append(oldmap)
        vm,em,fm=maps
        need(all(tuple(vm[i].co)==p for i,p in enumerate(topo[0])) and
             all(frozenset(v[tags[0]]-1 for v in em[i].verts)==frozenset(e) for i,e in enumerate(topo[1])) and
             all(_cycle(v[tags[0]]-1 for v in fm[i].verts)==_cycle(f) for i,f in enumerate(topo[2])),
             '外插初始拓扑异常')
        for seq in reversed(seqs):
            for el in seq:el.select=False
        bm.select_history.clear();bm.faces.active=None
        for i in ids:fm[i].select_set(True)
        bm.select_flush_mode()
        need({el[tags[4]]-1 for el in bm.faces if el.select}==set(ids),'外插原生初始选择异常')
        bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.inset('EXEC_DEFAULT',thickness=t,depth=0,use_outset=True,
             use_even_offset=even,use_relative_offset=False,use_select_inset=outer,use_boundary=False,
             use_edge_rail=False,use_individual=False,use_interpolate=True)=={'FINISHED'},
             '原生 Blender 未完成外插')
        need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'无法退出原生外插编辑模式')
        for k,domain in enumerate(('POINT','EDGE','FACE')):
            aa,bb=(mesh.attributes.get(n) for n in names[2*k:2*k+2])
            need(all(a is not None and a.domain==domain and a.data_type=='INT' and len(a.data)==sizes(mesh)[k]
                     for a in (aa,bb)),'外插原生结果标识异常')
            result.append([(a.value,b.value) for a,b in zip(aa.data,bb.data)])
        success=True
    finally:
        if obj.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
        for name in names:
            a=mesh.attributes.get(name)
            if a is not None:mesh.attributes.remove(a)
        if not success:tools.mesh_select_mode=old_mode
        for o in ctx.selected_objects:o.select_set(False)
        for o in old:o.select_set(True)
        lay.objects.active=active
    return result

def verify_native_uv_selection_additions(before,after,uvnames,corner_count,face_count,version):
    """Only the complete native Blender 5.3.1 default trio may materialize."""
    need(set(before)<=set(after),"外插原生属性丢失，未保存")
    added=set(after)-set(before)
    if not added:return
    expected={'.uv_select_vert':('CORNER',corner_count),'.uv_select_edge':('CORNER',corner_count),
              '.uv_select_face':('FACE',face_count)}
    need(tuple(version)==(5,3,1)and bool(uvnames)and added==set(expected)and not(set(before)&set(expected)),
         "外插新增了意外或部分原生属性，未保存")
    for name,(domain,size)in expected.items():
        d,kind,values=after[name]
        need(d==domain and kind=='BOOLEAN'and len(values)==size and all(v is False for v in values),
             "外插新增原生 UV 选区标志异常，未保存")



def original_maps(topo,new,ids,ke, kf,tags):
    vm={};candidates={}
    for j,((i,w),co) in enumerate(zip(tags[0],new[0])):
        candidates.setdefault((i,w,co),[]).append(j)
    for i,co in enumerate(topo[0]):
        js=candidates.get((i+1,witness(i),co),[])
        need(len(js)==1,'外插未保留可识别的原始点')
        vm[i]=js[0]
    need(len(set(vm.values()))==len(vm),'外插原始点映射异常')
    maps=[]
    for k,keep,key in ((1,ke,frozenset),(2,kf|set(ids),_cycle)):
        lookup={(tag,key(row)):j for j,(tag,row) in enumerate(zip(tags[k],new[k]))}
        mp={}
        for i in keep:
            j=lookup.get(((i+1,witness(i)),key(vm[v] for v in topo[k][i])))
            need(j is not None,'外插改变了受保护的原始边面或选中核心面')
            mp[i]=j
        maps.append(mp)
    em,fm=maps
    return vm,em,fm

def apply_outset(obj,data,*,editable,selectable,limit):
    mesh=source(obj,editable=editable,selectable=selectable,limit=limit)
    topo=read_topology(mesh);coords,edges,faces,_,_=topo
    need(type(data)is dict and set(data)=={'mode','ids','thickness','even','selectOuter'} and data['mode']=='f',
         '外插要求有效的面选择参数')
    ids,t,even,outer=data['ids'],data['thickness'],data['even'],data['selectOuter']
    limits=thickness_range()
    need(type(ids)is list and 1<=len(ids)<=len(faces) and all(type(i)is int and 0<=i<len(faces) for i in ids) and
         len(set(ids))==len(ids) and type(t) in (float,int) and isfinite(t) and 0<t<=limits['max'] and
         type(even)is bool and type(outer)is bool,'外插需要有效面选择、正厚度与布尔选项')
    ke,kf=selected_scope(topo,ids)
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},'外插需要独占网格且无外部引用')
    old_attrs=capture_attrs(mesh);old_mat=material_state(obj);old_roles=roles(mesh);old_meta=read_metadata(mesh)
    starts=[f.loop_start for f in mesh.polygons];uvnames={u.name for u in mesh.uv_layers}
    old_selection=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    users={mat:mat.users for mat in bpy.data.materials}
    tags=native(obj,topo,ids,t,even,outer)
    need(obj.data==mesh and bpy.context.mode=='OBJECT' and tuple(bpy.context.selected_objects)==old_selection and
         bpy.context.view_layer.objects.active==active,'外插改变对象选择范围')
    new=read_topology(mesh);counts=sizes(mesh)
    need(max(counts[:3])<=limit and counts[3]<=limit*4,'外插超出网格编辑上限')
    need(all(len(new[k])>len(topo[k]) for k in range(3)),'外插没有有效原生几何变化，未写入')
    vm,em,fm=original_maps(topo,new,ids,ke,kf,tags)
    new_meta=read_metadata(mesh)
    for i,mp in enumerate((vm,em,fm)):
        need(all(old_meta[i][a]==new_meta[i][b] for a,b in mp.items()),'外插改变了保护网格标记')
    lm={}
    for i,j in fm.items():
        loops={v:k for k,v in enumerate(new[2][j])}
        for k,v in enumerate(faces[i]):lm[starts[i]+k]=mesh.polygons[j].loop_start+loops[vm[v]]
    mappings={'POINT':vm,'EDGE':em,'FACE':fm,'CORNER':lm}
    defaults={'material_index':('FACE','INT',0),'sharp_face':('FACE','BOOLEAN',False),
              'sharp_edge':('EDGE','BOOLEAN',False),'.uv_seam':('EDGE','BOOLEAN',False)}
    if bpy.app.version==(5,3,1):defaults['uv_seam']=('EDGE','BOOLEAN',False)
    for uv in uvnames:
        for prefix in ('.pn.','.vs.','.es.'):defaults[prefix+uv]=('CORNER','BOOLEAN',False)
    dc=dict(zip(('POINT','EDGE','FACE','CORNER'),counts))
    after=capture_attrs(mesh)
    for name,(domain,kind,value) in defaults.items():
        if name in old_attrs and name not in after:
            need(old_attrs[name][:2]==(domain,kind),'外插原始内建属性异常')
            a=mesh.attributes.new(name,kind,domain)
            need(a.name==name and a.domain==domain and a.data_type==kind and len(a.data)==dc[domain],
                 '外插无法恢复原生默认属性')
            a.data.foreach_set('value',[value]*len(a.data))
    after=capture_attrs(mesh)
    def native_default(name,record):
        d=defaults.get(name)
        return d is not None and record[:2]==d[:2] and all(v==d[2] for v in record[2])
    comparable_after={n:r for n,r in after.items() if n in old_attrs or not native_default(n,r)}
    verify_native_uv_selection_additions(old_attrs,comparable_after,uvnames,len(mesh.loops),len(mesh.polygons),bpy.app.version)
    for name,(domain,kind,vals) in old_attrs.items():
        nd,nk,rows=after[name]
        need((nd,nk)==(domain,kind),'外插原生属性域改变')
        if name in ('.edge_verts','.corner_vert','.corner_edge','position'):continue
        need(all(vals[i]==rows[j] for i,j in mappings[domain].items()),'外插改变了保护属性：'+name)
    need(not has_hidden(mesh) and material_state(obj)==old_mat and {m:m.users for m in bpy.data.materials}==users,
         '外插改变了材质或隐藏状态')
    restore_roles(mesh,old_roles)
    selected=[p.index for p in mesh.polygons if p.select]
    cores={fm[i] for i in ids}
    need(bool(selected) and ((set(selected)==cores) if not outer else not set(selected)&set(fm.values())),
         '外插原生面选择异常')
    sv={v for i in selected for v in new[2][i]}
    se={e for i in selected for e in new[3][i]}
    need({v.index for v in mesh.vertices if v.select}==sv and {e.index for e in mesh.edges if e.select}==se and
         tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True),'外插原生点边选区异常')
    return {'sourceFaces':sorted(ids),'thickness':t,'even':even,'selectOuter':outer,'before':list(map(len,topo[:3])),
            'after':list(counts[:3]),'faces':selected,'originalVertices':[vm[i] for i in range(len(coords))],
            'protectedEdges':[[i,em[i]] for i in sorted(em)],'protectedFaces':[[i,fm[i]] for i in sorted(kf)],
            'coreFaces':[[i,fm[i]] for i in sorted(ids)],'newVertices':sorted(set(range(counts[0]))-set(vm.values()))}
