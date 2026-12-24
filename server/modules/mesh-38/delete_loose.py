"""Blender-native Delete Loose with exact removal and survivor witnesses."""
import bpy
import bmesh
from individual_extrude import (need, local_id, material_state, attribute_schema,
    has_hidden, capture_attrs, sizes, read_topology, read_metadata, roles,
    restore_roles, _value, TYPES, SELECTION, SHARED_UV_SELECTION_53, _cycle)

MAX_VERTICES=4096
MAX_EDGES=8192
MAX_FACES=4096
MAX_LOOPS=16384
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
    if not 1<=v<=min(limit,MAX_VERTICES) or e>min(limit,MAX_EDGES) or f>min(limit,MAX_FACES) or l>min(limit*4,MAX_LOOPS):
        return '网格超出删除松散的安全核验上限'
    try:
        _shared_uv_schema(m,attribute_schema(m));material_state(obj)
        need(not has_hidden(m),'显示全部隐藏元素后再删除松散')
        need(m.users==1,'删除松散需要独占网格')
        need(len(bpy.data.materials)<=4096,'场景材质超出核验上限')
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error) if isinstance(error,ValueError) else '无法核查删除松散原始属性'
    return None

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
                need(all(incident[v]<=ee for v in faces[f]),'孤立面仅支持完全分离的面；共享顶点或连接线时未删除')
                rf.add(f);re.update(ee)
    rv.update(v for e in re for v in edges[e] if incident[v]<=re)
    need(rv<=sv and re<=se and rf<=sf,'删除松散预计超出所选原始范围')
    need(rv or re or rf,'所选范围没有符合条件的松散元素，未写入')
    need(len(rv)<len(coords),'首版不将网格清空；请使用普通删除')
    need(all(not set(f)&rv for i,f in enumerate(faces)if i not in rf),'删除松散预计影响保留面')
    need(all(not set(e)&rv for i,e in enumerate(edges)if i not in re),'删除松散预计影响保留边')
    return (sv,se,sf),(rv,re,rf)

def _native(obj,mode,ids,selected,flags):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_selected=tuple(context.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    completed=False;m=obj.data
    try:
        for o in context.selected_objects:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=tuple(c==mode for c in 'vef')
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},'Blender 无法进入删除松散编辑模式')
        need(tuple(context.objects_in_mode)==(obj,),'无法隔离单个删除松散对象')
        bm=bmesh.from_edit_mesh(m)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear()
        seq={'v':bm.verts,'e':bm.edges,'f':bm.faces}[mode]
        for i in ids:seq[i].select_set(True)
        bm.select_flush_mode();bm.faces.active=None
        need(tuple({el.index for el in seq if el.select} for seq in (bm.verts,bm.edges,bm.faces))==selected,'原生显式删除松散选区不符')
        bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.delete_loose.poll(),'Blender 无法执行原生删除松散')
        need(bpy.ops.mesh.delete_loose(use_verts=flags[0],use_edges=flags[1],use_faces=flags[2])=={'FINISHED'},'Blender 未完成删除松散')
        bm=bmesh.from_edit_mesh(m)
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:el.select=False
        bm.select_history.clear();bm.faces.active=None
        bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        completed=True
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'Blender 无法退出删除松散编辑模式')
        if not completed:tools.mesh_select_mode=old_mode
        for o in context.selected_objects:o.select_set(False)
        for o in old_selected:o.select_set(True)
        layer.objects.active=old_active

def _verify(obj,topo,old_meta,old_attrs,old_roles,mat_state,removed,old_starts):
    m=obj.data;coords,edges,faces,fe,refs=topo
    nc,ne,nf,nfe,nrefs=read_topology(m);rv,re,rf=removed
    need((len(nc),len(ne),len(nf))==(len(coords)-len(rv),len(edges)-len(re),len(faces)-len(rf)),'删除松散原生数量异常，未写入')
    vc={p:i for i,p in enumerate(nc)}
    need(len(vc)==len(nc) and set(vc)=={c for j,c in enumerate(coords)if j not in rv},'删除松散改变了保留顶点，未写入')
    vm={j:vc[c]for j,c in enumerate(coords)if j not in rv}
    el={frozenset(e):i for i,e in enumerate(ne)};em={}
    for j,e in enumerate(edges):
        if j not in re:
            key=frozenset(vm[v]for v in e);need(key in el,'删除松散改变了保留边')
            em[j]=el[key]
    need(len(em)==len(ne)==len(set(em.values())),'删除松散保留边映射不符')
    fl={_cycle(f):i for i,f in enumerate(nf)};fm={};lm={}
    for j,f in enumerate(faces):
        if j in rf:continue
        key=_cycle([vm[v]for v in f]);need(key in fl,'删除松散改变了保留面或绕序')
        i=fl[key];fm[j]=i
        for k,v in enumerate(f):lm[old_starts[j]+k]=m.polygons[i].loop_start+nf[i].index(vm[v])
    need(len(fm)==len(nf)==len(set(fm.values())) and len(lm)==len(m.loops)==len(set(lm.values())),'删除松散保留面角映射不符')
    meta=read_metadata(m)
    for idx,mapping in enumerate((vm,em,fm)):
        need(all(old_meta[idx][i]==meta[idx][j]for i,j in mapping.items()),'删除松散改变了原始保留标记或材质')
    schema=attribute_schema(m);mappings={'POINT':vm,'EDGE':em,'FACE':fm,'CORNER':lm}
    for name,(domain,kind,values) in old_attrs.items():
        need(schema.get(name)==(domain,kind),'删除松散删除或改变了原始属性')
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
    topo=read_topology(m);need(len(set(topo[0]))==len(topo[0]),'删除松散暂不支持坐标重合顶点')
    ids=sorted(ids);selected,removed=_plan(topo,mode,ids,*flags)
    old_meta=read_metadata(m);old_attrs=capture_attrs(m);old_roles=roles(m);mat_state=material_state(obj)
    old_starts=[p.loop_start for p in m.polygons]
    users={mat:mat.users for mat in bpy.data.materials}
    selection=tuple(bpy.context.selected_objects);active=bpy.context.view_layer.objects.active
    _native(obj,mode,ids,selected,flags)
    need(obj.data==m and bpy.context.mode=='OBJECT' and tuple(bpy.context.selected_objects)==selection and bpy.context.view_layer.objects.active==active,'删除松散改变对象选择范围')
    _verify(obj,topo,old_meta,old_attrs,old_roles,mat_state,removed,old_starts)
    need({mat:mat.users for mat in bpy.data.materials}==users,'删除松散改变项目材质引用')
    return {'sourceIds':ids,'mode':mode,'removed':{k:sorted(seq)for k,seq in zip(('vertices','edges','faces'),removed)},'before':list(map(len,topo[:3])),'after':list(sizes(m)[:3])}
