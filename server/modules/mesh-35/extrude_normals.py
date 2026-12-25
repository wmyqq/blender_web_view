"""Actual Blender native Extrude Region + Shrink/Fatten macro (face mode)."""
import bpy,bmesh,math
from math import isfinite
from individual_extrude import (capture_attrs,roles,restore_roles,read_metadata,
                                material_state,local_id,has_hidden,attribute_schema,sizes)
LABEL='沿法线挤出'

def need(ok,msg):
    if not ok:raise ValueError(msg if msg.startswith(LABEL) else LABEL+'：'+msg)

def translate_error(e):
    return str(e).replace('独立面挤出',LABEL)

def distance_range():
    p=bpy.ops.transform.shrink_fatten.get_rna_type().properties['value']
    return {'min':float(p.hard_min),'max':float(p.hard_max),'default':float(p.default)}

def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,'预览帧不能挤出原始网格')
    need(obj is not None and obj.type=='MESH' and obj.data is not None and obj.mode=='OBJECT'
         and bpy.context.mode=='OBJECT' and not obj.data.is_editmode,'需要原始网格')
    mesh=obj.data
    need(local_id(obj) and local_id(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select,
         '要求可见可选、独占本地网格')
    need(not (obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or obj.modifiers or
              mesh.shape_keys or mesh.has_custom_normals or obj.vertex_groups or mesh.skin_vertices),
         '不支持父级、动画、约束、修改器、形态键、自定义角法线或顶点组/蒙皮')
    need(not any(getattr(mesh,'use_mirror_'+k,False) for k in ('x','y','z','topology')),'请关闭原生网格编辑对称')
    matrix=obj.matrix_world;det=matrix.to_3x3().determinant()
    need(all(isfinite(x) for row in matrix for x in row) and isfinite(det) and abs(det)>1e-10,'需要有限可逆物体矩阵')
    tools=bpy.context.scene.tool_settings
    need(not (tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or tools.use_transform_correct_face_attributes),
         '要求关闭自动合并与属性纠正')
    need(not has_hidden(mesh),'不支持隐藏元素')
    v,e,f,l=sizes(mesh)
    need(f>=1 and max(v,e,f)<=limit and l<=limit*4,'需要可用原始面且不超过网格编辑上限')
    attribute_schema(mesh);material_state(obj)
    if bpy.app.version==(5,3,1):
        shared={'.uv_select_vert','.uv_select_edge','.uv_select_face'}
        present=set(a.name for a in mesh.attributes)&shared
        need(present in (set(),shared) and (not present or bool(mesh.uv_layers)),'不支持部分共享 UV 选择层')
    return mesh

def extrude_normals_state(obj,*,editable,selectable,limit,preview=False):
    try:
        source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
        return None,distance_range()
    except (ValueError,RuntimeError,TypeError,IndexError,ReferenceError,OverflowError,AttributeError) as e:
        return translate_error(e) if isinstance(e,ValueError) else LABEL+'：无法核验原始网格',None

def _cycle(items):
    # Valid face rings have unique source IDs, so their canonical oriented
    # cycle starts at the minimum ID; no rotations of a large n-gon needed.
    row=tuple(items)
    j=row.index(min(row))
    return row[j:]+row[:j]


def read_topology(mesh):
    coords=[tuple(v.co) for v in mesh.vertices]
    need(all(isfinite(c) for p in coords for c in p),'沿法线挤出原始坐标无效')
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(e)==2 and all(0<=i<len(coords) for i in e) for e in ordered)
         and len(set(ordered))==len(edges),'沿法线挤出原始边拓扑异常')
    faces=[];cycles=set();refs=[[] for _ in edges];face_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices);start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coords) for i in vs),'沿法线挤出原始面环异常')
        key=frozenset(vs)
        need(key not in cycles,'沿法线挤出不支持重复面')
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),'沿法线挤出原始面边索引异常')
            refs[e].append(p.index);es.append(e)
        faces.append(vs);face_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),'沿法线挤出原始面循环异常')
    return coords,edges,faces,face_edges,refs




def scope(topo,ids):
    coords,edges,faces,face_edges,refs=topo
    chosen=set(ids)
    sv={v for i in chosen for v in faces[i]}
    keep_f=set(range(len(faces)))-chosen
    # Surviving edges include unselected faces' perimeter and bare wire edges.
    keep_e={i for i,ref in enumerate(refs) if not ref or any(f not in chosen for f in ref)}
    keep_v=(set(range(len(coords)))-sv)|{v for i in keep_e for v in edges[i]}|{v for i in keep_f for v in faces[i]}
    return sv,(keep_v,keep_e,keep_f)

def native(obj,topo,ids,distance,even):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    selected=tuple(context.selected_objects);active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode)
    completed=False;mesh=obj.data;names=[];result=[]
    try:
        # Region extrusion copies source data, so cap and retained/neighbour
        # records may share a tag. Resolve identity from actual native selected
        # cap and the unaffected original topology, NOT output index guesses.
        for domain,items in zip(('POINT','EDGE','FACE'),topo[:3]):
            attr=mesh.attributes.new('Web Extrude Normals '+domain,'INT',domain);names.append(attr.name)
            attr.data.foreach_set('value',list(range(1,len(items)+1)))
        for o in selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and tuple(context.objects_in_mode)==(obj,),
             '无法隔离原生编辑网格')
        bm=bmesh.from_edit_mesh(mesh);seqs=(bm.verts,bm.edges,bm.faces)
        tags=tuple(seq.layers.int.get(name) for seq,name in zip(seqs,names))
        need(all(tag is not None for tag in tags),'原生源标识缺失')
        maps=[{el[tag]-1:el for el in seq}for seq,tag in zip(seqs,tags)]
        need(all(len(mp)==len(seq)==len(topo[k]) and set(mp)==set(range(len(topo[k])))
                 for k,(mp,seq) in enumerate(zip(maps,seqs))),'原生源标识异常')
        vm,em,fm=maps
        need(all(tuple(vm[i].co)==p for i,p in enumerate(topo[0])) and
             all(frozenset(v[tags[0]]-1 for v in em[i].verts)==frozenset(e) for i,e in enumerate(topo[1])) and
             all(_cycle(v[tags[0]]-1 for v in fm[i].verts)==_cycle(f) for i,f in enumerate(topo[2])),
             '初始原生拓扑异常')
        for seq in reversed(seqs):
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:fm[i].select_set(True)
        bm.faces.active=fm[ids[-1]];bm.select_history.add(fm[ids[-1]])
        bm.select_flush_mode()
        need({el[tags[2]]-1 for el in bm.faces if el.select}==set(ids),'初始选择异常')
        bm.normal_update();bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
        # Use Blender's real macro in the normal background context. Creating
        # a synthetic VIEW_3D region override crashes Blender 4.3.2.
        need(bpy.ops.mesh.extrude_region_shrink_fatten.poll(),'Blender 无法执行原生沿法线挤出')
        need(bpy.ops.mesh.extrude_region_shrink_fatten('EXEC_DEFAULT',
             MESH_OT_extrude_region={'use_normal_flip':False,'use_dissolve_ortho_edges':False,'mirror':False},
             TRANSFORM_OT_shrink_fatten={'value':distance,'use_even_offset':even,'mirror':False,
                                          'use_proportional_edit':False,'snap':False})=={'FINISHED'},
             'Blender 未完成原生沿法线挤出')
        need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'无法退出原生编辑模式')
        for k,(name,domain) in enumerate(zip(names,('POINT','EDGE','FACE'))):
            a=mesh.attributes.get(name)
            need(a is not None and a.domain==domain and a.data_type=='INT' and len(a.data)==sizes(mesh)[k],
                 '原生结果标识异常')
            result.append([r.value-1 for r in a.data])
        completed=True
    finally:
        if obj.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
        for name in names:
            a=mesh.attributes.get(name)
            if a is not None:mesh.attributes.remove(a)
        if not completed:tools.mesh_select_mode=oldmode
        for o in context.selected_objects:o.select_set(False)
        for o in selected:o.select_set(True)
        layer.objects.active=active
    return result

def verify_native_uv_selection_additions(before,after,uvnames,corner_count,face_count,version):
    """Only the complete native Blender 5.3.1 default trio may materialize."""
    need(set(before)<=set(after),"沿法线挤出原生属性丢失，未保存")
    added=set(after)-set(before)
    if not added:return
    expected={'.uv_select_vert':('CORNER',corner_count),'.uv_select_edge':('CORNER',corner_count),
              '.uv_select_face':('FACE',face_count)}
    need(tuple(version)==(5,3,1)and bool(uvnames)and added==set(expected)and not(set(before)&set(expected)),
         "沿法线挤出新增了意外或部分原生属性，未保存")
    for name,(domain,size)in expected.items():
        d,kind,values=after[name]
        need(d==domain and kind=='BOOLEAN'and len(values)==size and all(v is False for v in values),
             "沿法线挤出新增原生 UV 选区标志异常，未保存")




def native_maps(topo,new,ids,sv,keep,tags,selection):
    vsel,esel,fsel=selection;kv,ke,kf=keep
    coords,edges,faces,face_edges,refs=topo
    vtags,etags,ftags=tags
    capv={vtags[j]:j for j in vsel}
    need(set(capv)==sv and len(capv)==len(vsel),'原生挤出帽点来源异常')
    # A closed all-face selection creates a second shell; a partial region
    # may remove its old internal point. Protect the surviving unselected
    # points, not a fabricated fixed count of all original vertices.
    original_candidates={}
    for j,i in enumerate(vtags):
        if j not in vsel and 0<=i<len(coords) and new[0][j]==coords[i]:
            original_candidates.setdefault(i,[]).append(j)
    need(all(len(original_candidates.get(i,()))==1 for i in kv),'受保护原始点未保留')
    orig={i:js[0] for i,js in original_candidates.items() if len(js)==1}
    need(any(new[0][j]!=coords[i] for i,j in capv.items()),'原生宏未移动任何帽点，未写入')
    capf={ftags[j]:j for j in fsel}
    need(set(capf)==set(ids) and len(capf)==len(fsel) and
         all(_cycle(capv[v]for v in faces[i])==_cycle(new[2][j])for i,j in capf.items()),
         '原生挤出帽面拓扑异常')
    need({v for i in fsel for v in new[2][i]}==vsel and {e for i in fsel for e in new[3][i]}==esel,
         '原生挤出点边面选择异常')
    el={(etags[j],frozenset(e)):j for j,e in enumerate(new[1]) if j not in esel}
    fl={(ftags[j],_cycle(f)):j for j,f in enumerate(new[2]) if j not in fsel}
    em={};fm={}
    for i in ke:
        j=el.get((i,frozenset(orig[v]for v in edges[i])))
        need(j is not None,'原生挤出改变了未选原始边');em[i]=j
    for i in kf:
        j=fl.get((i,_cycle(orig[v]for v in faces[i])))
        need(j is not None,'原生挤出改变了未选原始面');fm[i]=j
    return orig,em,fm,capv,capf

def apply_extrude_normals(obj,data,*,editable,selectable,limit):
    try:return _apply(obj,data,editable=editable,selectable=selectable,limit=limit)
    except ValueError as e:raise ValueError(translate_error(e)) from e

def _apply(obj,data,*,editable,selectable,limit):
    mesh=source(obj,editable=editable,selectable=selectable,limit=limit)
    topo=read_topology(mesh);coords,edges,faces,_,_=topo
    need(type(data)is dict and set(data) in ({'mode','ids','distance'},{'mode','ids','distance','even'}) and data['mode']=='f',
         '面选择参数无效')
    ids,distance,even=data['ids'],data['distance'],data.get('even',False)
    limits=distance_range()
    need(type(ids)is list and 1<=len(ids)<=len(faces) and all(type(i)is int and 0<=i<len(faces)for i in ids) and
         len(set(ids))==len(ids) and type(distance) in (int,float) and isfinite(distance) and distance!=0 and
         limits['min']<=distance<=limits['max'] and type(even)is bool,'需要有效选面、有限非零原生距离与布尔参数')
    sv,keep=scope(topo,ids)
    need(bpy.data.user_map(subset={mesh}).get(mesh)=={obj},'需要独占网格且无外部引用')
    old_attrs=capture_attrs(mesh);old_roles=roles(mesh);old_mat=material_state(obj);old_meta=read_metadata(mesh)
    starts=[f.loop_start for f in mesh.polygons];uvnames={u.name for u in mesh.uv_layers}
    old_selection=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    users={mat:mat.users for mat in bpy.data.materials}
    tags=native(obj,topo,ids,distance,even)
    need(obj.data==mesh and bpy.context.mode=='OBJECT' and tuple(bpy.context.selected_objects)==old_selection and
         bpy.context.view_layer.objects.active==active,'改变对象选择范围')
    new=read_topology(mesh);counts=sizes(mesh)
    need(max(counts[:3])<=limit and counts[3]<=limit*4,'超出网格编辑上限')
    need(all(counts[k]>len(topo[k]) for k in range(3)),'没有有效原生挤出拓扑，未写入')
    selection=tuple({el.index for el in seq if el.select}for seq in (mesh.vertices,mesh.edges,mesh.polygons))
    orig,em,fm,cv,cf=native_maps(topo,new,ids,sv,keep,tags,selection)
    need(tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True),'原生选择模式改变')
    new_meta=read_metadata(mesh)
    for k,mp in ((0,orig),(0,cv),(1,em),(2,fm),(2,cf)):
        need(all(old_meta[k][a]==new_meta[k][b]for a,b in mp.items()),'原生挤出改变了保护网格标记')
    def loopmap(fmap,vmap):
        rows={}
        for i,j in fmap.items():
            loops={v:k for k,v in enumerate(new[2][j])}
            for k,v in enumerate(faces[i]):rows[starts[i]+k]=mesh.polygons[j].loop_start+loops[vmap[v]]
        return rows
    protected={'POINT':orig,'EDGE':em,'FACE':fm,'CORNER':loopmap(fm,orig)}
    cap={'POINT':cv,'EDGE':{},'FACE':cf,'CORNER':loopmap(cf,cv)}
    defaults={'material_index':('FACE','INT',0),'sharp_face':('FACE','BOOLEAN',False),
              'sharp_edge':('EDGE','BOOLEAN',False),'.uv_seam':('EDGE','BOOLEAN',False)}
    if bpy.app.version==(5,3,1):defaults['uv_seam']=('EDGE','BOOLEAN',False)
    for uv in uvnames:
        for prefix in ('.pn.','.vs.','.es.'):defaults[prefix+uv]=('CORNER','BOOLEAN',False)
    dc=dict(zip(('POINT','EDGE','FACE','CORNER'),counts))
    after=capture_attrs(mesh)
    for name,(domain,kind,value) in defaults.items():
        if name in old_attrs and name not in after:
            need(old_attrs[name][:2]==(domain,kind),'原始内建属性异常')
            a=mesh.attributes.new(name,kind,domain)
            need(a.name==name and a.domain==domain and a.data_type==kind and len(a.data)==dc[domain],'无法恢复原生默认属性')
            a.data.foreach_set('value',[value]*len(a.data))
    after=capture_attrs(mesh)
    def native_default(name,record):
        d=defaults.get(name)
        return d is not None and record[:2]==d[:2] and all(v==d[2] for v in record[2])
    comparable_after={n:r for n,r in after.items() if n in old_attrs or not native_default(n,r)}
    verify_native_uv_selection_additions(old_attrs,comparable_after,uvnames,len(mesh.loops),len(mesh.polygons),bpy.app.version)
    uv_selection={'.uv_select_vert','.uv_select_edge','.uv_select_face'}|{p+u for u in uvnames for p in ('.vs.','.es.')}
    for name,(domain,kind,vals) in old_attrs.items():
        nd,nk,rows=after[name]
        need((nd,nk)==(domain,kind),'原生属性域改变')
        if name in ('.edge_verts','.corner_vert','.corner_edge','position'):continue
        need(all(vals[i]==rows[j]for i,j in protected[domain].items()),'改变了未选原始属性：'+name)
        # Native UV selection bits can change on the selected region; do not
        # reset them or falsely require authored UV selections to stay active.
        if name not in uv_selection:
            need(all(vals[i]==rows[j]for i,j in cap[domain].items()),'帽面未保留原始属性：'+name)
    need(not has_hidden(mesh) and material_state(obj)==old_mat and {m:m.users for m in bpy.data.materials}==users,
         '改变了材质或隐藏状态')
    restore_roles(mesh,old_roles)
    vsel,esel,fsel=selection
    side=[i for i,f in enumerate(new[2]) if vsel.intersection(f) and not set(f)<=vsel]
    pairs=lambda mp:[[i,mp[i]]for i in sorted(mp)]
    return {'sourceFaces':sorted(ids),'distance':distance,'even':even,'before':list(map(len,topo[:3])),
            'after':list(counts[:3]),'faces':sorted(fsel),'vertices':sorted(vsel),'edges':sorted(esel),'sideFaces':side,
            'capVertices':pairs(cv),'capFaces':pairs(cf),'originalVertices':pairs(orig),
            'protectedEdges':pairs(em),'protectedFaces':pairs(fm)}
