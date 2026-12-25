"""Blender-native Delete Loose with exact removal and survivor witnesses."""
from math import isfinite
import bpy
import bmesh
from individual_extrude import (need, local_id, material_state, attribute_schema,
    has_hidden, capture_attrs, sizes, read_metadata, roles,
    restore_roles, _value, TYPES, SELECTION, SHARED_UV_SELECTION_53)

MODES={'v':'VERT','e':'EDGE','f':'FACE'}

def _shared_uv_schema(mesh,schema):
    """Reject partial/non-UV groups; exact legacy behaviour outside 5.3.1."""
    if bpy.app.version!=(5,3,1):return
    present=set(schema)&set(SHARED_UV_SELECTION_53)
    need(present in (set(),set(SHARED_UV_SELECTION_53)) and
         (not present or bool(mesh.uv_layers)),
         '删除松散不支持部分或无 UV 的原生共享选择属性')
    need(all(schema[name]==SHARED_UV_SELECTION_53[name] for name in present),
         '删除松散原生共享 UV 选择属性异常')


def _verify_new_attrs(mesh,old_attrs,schema):
    _shared_uv_schema(mesh,schema)
    added=set(schema)-set(old_attrs)-set(SELECTION)
    # Edit-mode conversion initializes empty native structural arrays on wire/point meshes.
    # No authored values exist there, but all nonempty additions retain the old guard.
    added-= {name for name in ('.edge_verts','.corner_vert','.corner_edge')
             if name in schema and not len(mesh.attributes[name].data)}
    if not added:return
    # A native edit-mode conversion may create the complete empty shared
    # selection trio on a UV mesh. This is the sole new-schema exception;
    # existing authored bits still take the exact survivor path below.
    need(bpy.app.version==(5,3,1) and bool(mesh.uv_layers) and
         added==set(SHARED_UV_SELECTION_53) and
         not (set(old_attrs)&set(SHARED_UV_SELECTION_53)),
         '删除松散新增了意外属性')
    need(all(schema[name]==shape and
         all(row.value is False for row in mesh.attributes[name].data)
         for name,shape in SHARED_UV_SELECTION_53.items()),
         '删除松散新增原生共享 UV 选择属性异常')

def delete_loose_block(obj, *, editable, selectable, limit, preview=False):
    if preview:return '预览帧不能删除松散元素'
    if (obj is None or obj.type!='MESH' or obj.mode!='OBJECT' or bpy.context.mode!='OBJECT'
        or not obj.data or obj.data.is_editmode):return '删除松散仅支持原始网格'
    m=obj.data
    if (not local_id(obj) or not local_id(m) or not editable(obj) or not selectable
            or obj.hide_select or not obj.visible_get()):
        return '删除松散要求可见可选的独占本地网格'
    if (obj.animation_data or m.animation_data or m.shape_keys or obj.modifiers or obj.constraints or
        obj.parent or obj.vertex_groups or m.skin_vertices or m.has_custom_normals):
        return '删除松散首版不支持修改器、动画、父级、约束、形态键、顶点组或自定义法线'
    if any(getattr(m,'use_mirror_'+a,False) for a in ('x','y','z','topology')):
        return '关闭网格对称后删除松散元素'
    tools=bpy.context.scene.tool_settings
    if tools.use_mesh_automerge or tools.use_mesh_automerge_and_split:return '关闭自动合并后删除松散元素'
    v,e,f,l=sizes(m)
    if max(v,e,f)>limit or l>limit*4:
        return '网格超出删除松散的安全核验上限'
    try:
        _shared_uv_schema(m,attribute_schema(m));material_state(obj)
        need(not has_hidden(m),'显示全部隐藏元素后再删除松散')
        need(m.users==1,'删除松散需要独占网格')
        need(len(bpy.data.materials)<=4096,'场景材质超出核验上限')
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else '无法核查删除松散原始属性'
    return None

def _cycle(items):
    # Valid face rings have unique source IDs, so their canonical oriented
    # cycle starts at the minimum ID; no rotations of a large n-gon needed.
    row=tuple(items)
    j=row.index(min(row))
    return row[j:]+row[:j]


def read_topology(mesh):
    coords=[tuple(v.co) for v in mesh.vertices]
    need(all(isfinite(c) for p in coords for c in p),'删除松散原始坐标无效')
    edges=[tuple(e.vertices) for e in mesh.edges]
    ordered=[frozenset(e) for e in edges]
    need(all(len(e)==2 and all(0<=i<len(coords) for i in e) for e in ordered)
         and len(set(ordered))==len(edges),'删除松散原始边拓扑异常')
    faces=[];cycles=set();refs=[[] for _ in edges];face_edges=[];cursor=0
    for p in mesh.polygons:
        vs=tuple(p.vertices);start=p.loop_start;end=start+p.loop_total
        need(start==cursor and p.loop_total==len(vs)>=3 and end<=len(mesh.loops)
             and len(set(vs))==len(vs) and all(0<=i<len(coords) for i in vs),'删除松散原始面环异常')
        key=frozenset(vs)
        need(key not in cycles,'删除松散不支持重复面')
        cycles.add(key)
        es=[]
        for j,k in enumerate(range(start,end)):
            loop=mesh.loops[k];a=vs[j];b=vs[(j+1)%len(vs)];e=loop.edge_index
            need(loop.vertex_index==a and 0<=e<len(edges) and ordered[e]==frozenset((a,b)),'删除松散原始面边索引异常')
            refs[e].append(p.index);es.append(e)
        faces.append(vs);face_edges.append(tuple(es));cursor=end
    need(cursor==len(mesh.loops),'删除松散原始面循环异常')
    return coords,edges,faces,face_edges,refs


def _plan(topo,mode,ids,use_v,use_e,use_f):
    coords,edges,faces,face_edges,refs=topo
    incident=[set() for _ in coords]
    for j,e in enumerate(edges):
        for v in e:incident[v].add(j)
    ids=set(ids)
    if mode=='v':
        sv=ids;se={i for i,e in enumerate(edges) if set(e)<=sv}
        sf={i for i,f in enumerate(faces)if set(f)<=sv}
    elif mode=='e':
        se=ids;sv={v for i in se for v in edges[i]}
        sf={i for i,ee in enumerate(face_edges)if set(ee)<=se}
    else:
        sf=ids;sv={v for i in sf for v in faces[i]};se={e for i in sf for e in face_edges[i]}
    rv={i for i in sv if not incident[i]} if use_v else set()
    re={e for e in se if not refs[e]} if use_e else set()
    rf=set()
    if use_f:
        for f in sf:
            ee=set(face_edges[f])
            if all(len(refs[e])==1 for e in ee):
                rf.add(f);re.update(ee)
    rv.update(v for e in re for v in edges[e] if incident[v]<=re)
    need(rv<=sv and re<=se and rf<=sf,'删除松散预计超出所选原始范围')
    need(rv or re or rf,'所选范围没有符合条件的松散元素，未写入')
    need(all(not set(f)&rv for i,f in enumerate(faces)if i not in rf),'删除松散预计影响保留面')
    need(all(not set(e)&rv for i,e in enumerate(edges)if i not in re),'删除松散预计影响保留边')
    return (sv,se,sf),(rv,re,rf)

def _native(obj,topo,mode,ids,selected,flags):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_selected=tuple(context.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    completed=False;m=obj.data;names=[];survivors=None
    try:
        # Temporary native integer attributes identify elements through the
        # real topology operation, even when several vertices share a position.
        for domain,count in zip(('POINT','EDGE','FACE'),map(len,topo[:3])):
            attr=m.attributes.new('Web Delete Loose '+domain,'INT',domain);names.append(attr.name)
            if count:attr.data.foreach_set('value',range(count))
        for o in context.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=tuple(c==mode for c in 'vef')
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},'Blender 无法进入删除松散编辑模式')
        need(tuple(context.objects_in_mode)==(obj,),'无法隔离单个删除松散对象')
        bm=bmesh.from_edit_mesh(m)
        seqs=(bm.verts,bm.edges,bm.faces)
        tags=tuple(seq.layers.int.get(name) for seq,name in zip(seqs,names))
        need(all(tag is not None or len(seq)==0 for tag,seq in zip(tags,seqs)),'删除松散原始标识异常')
        maps=tuple({el[tag]:el for el in seq} for seq,tag in zip(seqs,tags))
        need(all(len(mapping)==len(seq)==len(original) and set(mapping)==set(range(len(original)))
                 for mapping,seq,original in zip(maps,seqs,topo[:3])),'删除松散原始标识不符')
        coords,edges,faces,_,_=topo;vm,em,fm=maps;vert_tag=tags[0]
        need(all(tuple(vm[i].co)==co for i,co in enumerate(coords))
             and all(frozenset(v[vert_tag] for v in em[i].verts)==frozenset(e) for i,e in enumerate(edges))
             and all(_cycle(v[vert_tag] for v in fm[i].verts)==_cycle(f) for i,f in enumerate(faces)),
             '删除松散进入原生编辑后的拓扑不符')
        for seq in reversed(seqs):
            for el in seq:el.select=False
        bm.select_history.clear()
        chosen=maps['vef'.index(mode)]
        for i in ids:chosen[i].select_set(True)
        bm.select_flush_mode();bm.faces.active=None
        need(tuple({el[tag] for el in seq if el.select} for seq,tag in zip(seqs,tags))==selected,'原生显式删除松散选区不符')
        bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.delete_loose.poll(),'Blender 无法执行原生删除松散')
        need(bpy.ops.mesh.delete_loose(use_verts=flags[0],use_edges=flags[1],use_faces=flags[2])=={'FINISHED'},'Blender 未完成删除松散')
        bm=bmesh.from_edit_mesh(m)
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:el.select=False
        bm.select_history.clear();bm.faces.active=None
        bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'Blender 无法退出删除松散编辑模式')
        survivors=[]
        for domain,name,count in zip(('POINT','EDGE','FACE'),names,sizes(m)[:3]):
            attr=m.attributes.get(name)
            need((attr is None and not count) or (attr is not None and attr.domain==domain and
                 attr.data_type=='INT' and len(attr.data)==count),'删除松散保留标识异常')
            survivors.append([row.value for row in attr.data] if attr is not None else [])
        completed=True
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'Blender 无法退出删除松散编辑模式')
        for name in names:
            attr=m.attributes.get(name)
            if attr is not None:m.attributes.remove(attr)
        if not completed:tools.mesh_select_mode=old_mode
        for o in context.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active
    return survivors


def _verify(obj,topo,old_meta,old_attrs,old_roles,mat_state,removed,old_starts,survivors):
    m=obj.data;coords,edges,faces,fe,refs=topo
    nc,ne,nf,nfe,nrefs=read_topology(m)
    need((len(nc),len(ne),len(nf))==tuple(len(seq)-len(gone) for seq,gone in zip(topo[:3],removed)),
         '删除松散原生数量异常，未写入')
    maps=[]
    for old,new,gone,ids in zip(topo[:3],(nc,ne,nf),removed,survivors):
        need(len(ids)==len(new) and len(set(ids))==len(ids) and
             set(ids)==set(range(len(old)))-gone,'删除松散保留标识不符')
        maps.append({old_id:new_id for new_id,old_id in enumerate(ids)})
    vm,em,fm=maps;lm={}
    need(all(coords[i]==nc[j] for i,j in vm.items()),'删除松散改变了保留顶点，未写入')
    need(all(frozenset(vm[v] for v in edges[i])==frozenset(ne[j]) for i,j in em.items()),'删除松散改变了保留边')
    for i,j in fm.items():
        face=faces[i]
        need(_cycle(vm[v] for v in face)==_cycle(nf[j]),'删除松散改变了保留面或绕序')
        for k,v in enumerate(face):
            lm[old_starts[i]+k]=m.polygons[j].loop_start+nf[j].index(vm[v])
    need(len(lm)==len(m.loops)==len(set(lm.values())),'删除松散保留面角映射不符')
    meta=read_metadata(m)
    for idx,mapping in enumerate((vm,em,fm)):
        need(all(old_meta[idx][i]==meta[idx][j]for i,j in mapping.items()),'删除松散改变了原始保留标记或材质')
    schema=attribute_schema(m);mappings={'POINT':vm,'EDGE':em,'FACE':fm,'CORNER':lm}
    for name,(domain,kind,values) in old_attrs.items():
        if name not in schema and not mappings[domain] and name in ('material_index','sharp_face','sharp_edge','.uv_seam','.edge_verts','.corner_vert','.corner_edge'):
            # Blender discards some optional built-in layers on an empty domain.
            # No surviving element or value relies on those empty defaults.
            continue
        need(schema.get(name)==(domain,kind),'删除松散删除或改变了原始属性: '+name)
        field,n=TYPES[kind];d=m.attributes[name].data
        if name not in ('.edge_verts','.corner_vert','.corner_edge'):
            need(all(_value(d[j],field,n)==values[i]for i,j in mappings[domain].items()),'删除松散改变了原始保留属性: '+name)
    _verify_new_attrs(m,old_attrs,schema)
    need(not has_hidden(m) and not m.has_custom_normals and material_state(obj)==mat_state,'删除松散改变了材质或可见性')
    restore_roles(m,old_roles)
    need(not any(x.select for seq in (m.vertices,m.edges,m.polygons) for x in seq),'删除松散原生选择未清空')

def apply_delete_loose(obj,data,*,editable,selectable,limit):
    block=delete_loose_block(obj,editable=editable,selectable=selectable,limit=limit)
    need(block is None,block)
    m=obj.data
    # Expensive project-wide native ID ownership proof belongs to commit, not snapshot eligibility.
    need(bpy.data.user_map(subset={m}).get(m)=={obj},'删除松散需要独占网格且无外部引用')
    need(type(data)is dict and set(data)=={'mode','ids','vertices','edges','faces'} and type(data['mode']) is str and data['mode'] in MODES and all(type(data[k])is bool for k in ('vertices','edges','faces')),'删除松散参数无效')
    mode=data['mode'];flags=tuple(data[k]for k in ('vertices','edges','faces'))
    need(any(flags),'请选择至少一种松散元素类型')
    ids=data['ids'];bound=sizes(m)['vef'.index(mode)]
    need(type(ids)is list and 1<=len(ids)<=bound and all(type(i)is int and 0<=i<bound for i in ids)and len(set(ids))==len(ids),'删除松散要求有效的不重复原始选区')
    topo=read_topology(m)
    ids=sorted(ids);selected,removed=_plan(topo,mode,ids,*flags)
    old_meta=read_metadata(m);old_attrs=capture_attrs(m);old_roles=roles(m);mat_state=material_state(obj)
    old_starts=[p.loop_start for p in m.polygons]
    users={mat:mat.users for mat in bpy.data.materials}
    selection=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    survivors=_native(obj,topo,mode,ids,selected,flags)
    need(obj.data==m and bpy.context.mode=='OBJECT' and tuple(bpy.context.selected_objects)==selection and bpy.context.view_layer.objects.active==active,'删除松散改变对象选择范围')
    _verify(obj,topo,old_meta,old_attrs,old_roles,mat_state,removed,old_starts,survivors)
    need({mat:mat.users for mat in bpy.data.materials}==users,'删除松散改变项目材质引用')
    return {'sourceIds':ids,'mode':mode,'removed':{k:sorted(seq)for k,seq in zip(('vertices','edges','faces'),removed)},'before':list(map(len,topo[:3])),'after':list(sizes(m)[:3]),'survivors':dict(zip(('vertices','edges','faces'),survivors))}
