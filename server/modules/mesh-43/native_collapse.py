"""Draft: true Blender COLLAPSE restricted to complete independent wire paths.

No synthetic topology edits. Preview runs the identical native operator on a
temporary mesh in a private scene. Commit requires an exact preview coordinate
certificate; the server's standard archive journal rolls back any failed check.
"""
import math
import hashlib
from collections import Counter
import bpy
import bmesh
from individual_extrude import local_id, capture_attrs, roles

LABEL="塌陷"
MAX_VERTS=64
SCHEMA={'position':('POINT','FLOAT_VECTOR'),'.edge_verts':('EDGE','INT32_2D'),
        '.corner_vert':('CORNER','INT'),'.corner_edge':('CORNER','INT'),
        '.select_vert':('POINT','BOOLEAN'),'.select_edge':('EDGE','BOOLEAN'),'.select_poly':('FACE','BOOLEAN'),
        '.hide_vert':('POINT','BOOLEAN'),'.hide_edge':('EDGE','BOOLEAN'),'.hide_poly':('FACE','BOOLEAN'),
        '.uv_seam':('EDGE','BOOLEAN'),'sharp_edge':('EDGE','BOOLEAN'),'sharp_face':('FACE','BOOLEAN'),
        'material_index':('FACE','INT')}
FLAGS={'.hide_vert','.hide_edge','.hide_poly','.uv_seam','sharp_edge','sharp_face','material_index'}

def need(ok,msg):
    if not ok:raise ValueError(LABEL+"："+msg)

def topology(mesh):
    pts=[tuple(v.co) for v in mesh.vertices]
    edges=[tuple(sorted(e.vertices)) for e in mesh.edges]
    return pts,edges

def selection(mesh):
    return ([v.index for v in mesh.vertices if v.select],
            [e.index for e in mesh.edges if e.select],
            [p.index for p in mesh.polygons if p.select])

def signature(mesh):
    return (topology(mesh),selection(mesh),tuple(sorted((a.name,a.domain,a.data_type) for a in mesh.attributes)),
            tuple(v.hide for v in mesh.vertices),tuple((e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges))

def key(value):
    return None if value is None else (value.as_pointer(),value.name_full)

def project_signature(*,exclude_mesh=None,changing_mode_scene=None):
    # Read-only independent certificate for the scratch scene and all surviving
    # raw mesh cages, native roles, global IDs/owners and visible layer selection.
    # Budgeted: a complex unrelated project may be refused rather than skipped.
    ids=bpy.data.user_map()
    need(len(ids)<=4096 and len(bpy.data.objects)<=128 and len(bpy.data.meshes)<=128 and len(bpy.data.scenes)<=16,
         "项目超出全局原生预览核验预算")
    graph=tuple(sorted((key(i),i.users,tuple(sorted(key(j) for j in owners))) for i,owners in ids.items()))
    meshes=[];cells=0
    for mesh in bpy.data.meshes:
        if mesh==exclude_mesh:continue
        cells+=3*len(mesh.vertices)+2*len(mesh.edges)+3*len(mesh.loops)+4*sum(len(a.data) for a in mesh.attributes)
        need(cells<=1_000_000 and not mesh.shape_keys,"其他原始网格超出全局核验预算或含形态键")
        data=(tuple((tuple(v.co),v.select,v.hide) for v in mesh.vertices),
              tuple((tuple(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges),
              tuple((tuple(p.vertices),p.material_index,p.use_smooth,p.select,p.hide) for p in mesh.polygons),
              tuple((l.vertex_index,l.edge_index) for l in mesh.loops),tuple(key(m) for m in mesh.materials),
              capture_attrs(mesh),roles(mesh))
        meshes.append((key(mesh),hashlib.sha256(repr(data).encode()).hexdigest()))
    objects=[]
    for ob in bpy.data.objects:
        matrix=tuple(tuple(r) for r in ob.matrix_world)
        need(all(math.isfinite(v) for row in matrix for v in row),"其他对象变换无效")
        objects.append((key(ob),ob.type,key(ob.data),matrix,key(ob.parent),tuple(sorted(key(c) for c in ob.users_collection)),
                        ob.hide_select,ob.hide_viewport,ob.hide_render,tuple((m.name,m.type) for m in ob.modifiers),
                        tuple((c.name,c.type) for c in ob.constraints)))
    scenes=[]
    for scene in bpy.data.scenes:
        layers=[]
        for layer in scene.view_layers:
            layers.append((layer.name,key(layer.objects.active),
                          tuple(sorted((key(o),o.select_get(view_layer=layer),o.hide_get(view_layer=layer)) for o in layer.objects))))
        need(len(layers)<=16,"项目视图层超出核验预算")
        scenes.append((key(scene),scene.frame_current,scene.frame_subframe,tuple(scene.cursor.location),tuple(scene.cursor.rotation_euler),
                       key(scene.camera),scene.tool_settings.transform_pivot_point,
                       None if scene==changing_mode_scene else tuple(scene.tool_settings.mesh_select_mode),tuple(sorted(layers))))
    return graph,tuple(sorted(meshes)),tuple(sorted(objects)),tuple(sorted(scenes))

def ordinary(mesh):
    need(len(mesh.polygons)==0 and len(mesh.loops)==0 and len(mesh.uv_layers)==0 and len(mesh.materials)==0 and
         not mesh.shape_keys and len(mesh.skin_vertices)==0 and not mesh.has_custom_normals,
         "首版仅支持无面、UV、材质、形态键、蒙皮及自定义法线的裸线")
    counts={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    need(all(SCHEMA.get(a.name)==(a.domain,a.data_type) and len(a.data)==counts[a.domain]
             for a in mesh.attributes),"不支持异常原生属性、自定义属性、折痕、权重或颜色")
    for a in mesh.attributes:
        if a.name in FLAGS:
            need(a.data_type in ('BOOLEAN','INT') and all(not v.value for v in a.data),
                 "不支持隐藏、缝合线、锐边及其他非零原生标记")
    need(not any(v.hide for v in mesh.vertices) and
         not any(e.hide or e.use_seam or e.use_edge_sharp for e in mesh.edges),
         "不支持隐藏元素或边标记")

def components(points,edges):
    adj=[set() for _ in points]
    for a,b in edges:
        need(0<=a<b<len(adj) and b not in adj[a],"原始边重复或退化")
        adj[a].add(b);adj[b].add(a)
    need(all(len(neighbors)<=2 for neighbors in adj),"首版不支持分支")
    remain=set(range(len(points)));result=[]
    while remain:
        seed=min(remain);stack=[seed];seen={seed}
        while stack:
            for v in adj[stack.pop()]:
                if v not in seen:seen.add(v);stack.append(v)
        remain-=seen
        need(len(seen)==1 or sum(len(adj[i])==1 for i in seen)==2 and sum(map(lambda i:len(adj[i]),seen))==2*(len(seen)-1),
             "首版仅支持完整开放线链，不支持闭环")
        result.append(tuple(sorted(seen)))
    return result

def box(points,part):
    return tuple((min(points[i][a] for i in part),max(points[i][a] for i in part)) for a in range(3))

def separate(a,b,eps):
    return any(upper+eps*8<otherlo or otherhi+eps*8<lower
               for (lower,upper),(otherlo,otherhi) in zip(a,b))

def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,"预览帧只读")
    need(obj is not None and obj.type=='MESH' and obj.mode=='OBJECT' and bpy.context.mode=='OBJECT' and
         obj.data is not None and not obj.data.is_editmode,"需要原始网格")
    m=obj.data
    need(len(m.polygons)==0 and len(m.loops)==0 and 2<=len(m.vertices)<=min(MAX_VERTS,limit) and 1<=len(m.edges)<=min(MAX_VERTS-1,limit),
         "原始线网格超出2–64点首版范围，或包含面")
    need(local_id(obj) and local_id(m) and editable(obj) and selectable and obj.visible_get() and
         not obj.hide_select and bpy.data.user_map(subset={m}).get(m)=={obj},
         "需要可见、可写、独占本地网格")
    need(not(len(obj.modifiers) or obj.parent or len(obj.constraints) or obj.animation_data or m.animation_data or len(obj.vertex_groups)),
         "不支持修改器、父级、约束、动画或顶点组")
    need(not any(getattr(m,'use_mirror_'+a,False) for a in ('x','y','z','topology')),
         "请关闭网格镜像编辑")
    tools=bpy.context.scene.tool_settings
    need(not tools.use_mesh_automerge and not tools.use_mesh_automerge_and_split,"请关闭自动合并及拆分")
    mat=obj.matrix_world
    det=mat.to_3x3().determinant()
    need(all(math.isfinite(x) and abs(x)<=1e6 for row in mat for x in row) and math.isfinite(det) and det>1e-10,
         "要求有限、非镜像、可逆物体变换")
    ordinary(m)
    pts,edges=topology(m)
    need(all(math.isfinite(x) and abs(x)<=10000 for p in pts for x in p),"原始坐标无效")
    eps=max(1e-7,max(abs(x) for p in pts for x in p)*3e-7,
            max(math.dist(pts[0],p) for p in pts)*2e-6)
    need(all(math.dist(p,q)>eps*32 for i,p in enumerate(pts) for q in pts[i+1:]),"原始顶点重合或过近")
    parts=components(pts,edges)
    need(any(len(c)>=2 for c in parts),"没有可塌陷的线链")
    return pts,edges,parts,eps

def collapse_block(obj,*,editable,selectable,limit,preview=False):
    try:source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,AttributeError,IndexError) as e:
        return str(e) if isinstance(e,ValueError) else LABEL+"：无法核验原始线网格"
    return None

def chosen_paths(scope,data,write=False):
    pts,edges,parts,eps=scope
    keys={'mode','ids','confirm','preview'} if write else {'mode','ids'}
    need(type(data)is dict and set(data)==keys and data['mode']=='v' and type(data['ids'])is list and
         2<=len(data['ids'])<=len(pts) and all(type(i)is int and 0<=i<len(pts) for i in data['ids']) and
         len(set(data['ids']))==len(data['ids']),"参数无效：需要至少2个不同原始顶点")
    selected=set(data['ids'])
    chosen=[p for p in parts if selected.intersection(p)]
    need(1<=len(chosen)<=16 and all(len(p)>1 and selected.issuperset(p) for p in chosen),
         "须仅选择完整连通开放线链，不含孤立点或部分路径")
    bounds=[box(pts,c) for c in chosen]
    for c,b in zip(chosen,bounds):
        need(all(c==other or separate(b,box(pts,other),eps) for other in parts),
             "所选分量包围盒须与其他分量明确分离")
    if write:
        preview=data['preview']
        need(data['confirm'] is True and type(preview)is list and len(preview)==len(chosen),
             "须显式确认并提供当前原生预览")
        for row,c,b in zip(preview,chosen,bounds):
            need(type(row)is dict and set(row)=={'source','co'} and type(row['source'])is list and
                 all(type(i)is int for i in row['source']) and row['source']==list(c) and
                 type(row['co'])is list and len(row['co'])==3 and
                 all(type(x)in(int,float) and math.isfinite(x) and lo-eps<=x<=hi+eps
                     for x,(lo,hi) in zip(row['co'],b)),"原生预览回执不匹配")
    return chosen

def native(obj,ids):
    """Native Edit Mode selection flush, not a coordinate or topology algorithm."""
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    selected=tuple(o for o in layer.objects if o.select_get(view_layer=layer));active=layer.objects.active;oldmode=tuple(tools.mesh_select_mode)
    original_edges=[tuple(sorted(e.vertices)) for e in obj.data.edges]
    picked=set(ids);want_edges={e for e in original_edges if all(i in picked for i in e)}
    ok=False
    try:
        for o in selected:o.select_set(False,view_layer=layer)
        obj.select_set(True,view_layer=layer);layer.objects.active=obj
        tools.mesh_select_mode=(True,False,False)
        mode_result=bpy.ops.object.mode_set(mode='EDIT')
        # Blender's context.objects_in_mode may come from the original window
        # even under a scratch-scene override. Inspect actual object RNA instead;
        # absolutely no other mesh may have entered Edit Mode.
        need(mode_result=={'FINISHED'} and obj.mode=='EDIT' and obj.data.is_editmode and
             all(o==obj or o.mode=='OBJECT' for o in bpy.data.objects),
             "无法隔离原生编辑模式: "+repr((mode_result,obj.mode,obj.data.is_editmode,
                [(o.name,o.mode) for o in bpy.data.objects if o.mode!='OBJECT'])))
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:bm.verts[i].select_set(True)
        bm.select_flush_mode()
        need(sorted(v.index for v in bm.verts if v.select)==sorted(ids) and
             {tuple(sorted(v.index for v in e.verts)) for e in bm.edges if e.select}==want_edges and
             not any(f.select for f in bm.faces) and tuple(tools.mesh_select_mode)==(True,False,False),
             "原生点／边选区或选择模式不匹配")
        bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        with ctx.temp_override(edit_object=obj,active_object=obj,object=obj):
            need(bpy.ops.mesh.merge('EXEC_DEFAULT',type='COLLAPSE',uvs=False)=={'FINISHED'},
                 "Blender 未完成原生塌陷")
        ok=True
    finally:
        try:
            if obj.mode=='EDIT':
                need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出原生编辑模式")
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in layer.objects:
                if o.select_get(view_layer=layer):o.select_set(False,view_layer=layer)
            for o in selected:o.select_set(True,view_layer=layer)
            layer.objects.active=active

def certificate(mesh,scope,chosen):
    """Validate the native product. Never generate replacement geometry."""
    pts,edges,parts,eps=scope
    ordinary(mesh)
    newpts,newedges=topology(mesh)
    consumed={i for c in chosen for i in c}
    protected=[i for i in range(len(pts)) if i not in consumed]
    need(len(newpts)==len(protected)+len(chosen) and len(set(newpts))==len(newpts) and
         len(newedges)==sum(a not in consumed and b not in consumed for a,b in edges),
         "原生塌陷拓扑数量不符")
    need(all(math.isfinite(x) for p in newpts for x in p),"原生塌陷坐标无效")
    mapping={}
    for i in protected:
        need(pts[i] in newpts,"未选顶点坐标改变")
        mapping[i]=newpts.index(pts[i])
    need(Counter(newedges)==Counter(tuple(sorted((mapping[a],mapping[b]))) for a,b in edges if a in mapping and b in mapping),
         "未选边改变或出现额外连接")
    remain=set(range(len(newpts)))-set(mapping.values())
    rows=[];moves=[]
    for comp in chosen:
        bounds=box(pts,comp)
        hits=[i for i in remain if all(lo-eps<=x<=hi+eps for x,(lo,hi) in zip(newpts[i],bounds))]
        need(len(hits)==1,"原生结果不能一一对应独立塌陷分量")
        i=hits[0];remain.remove(i);co=list(newpts[i])
        rows.append({'source':list(comp),'vertex':i,'co':co})
        moves.extend([[list(pts[j]),co] for j in comp])
    selected=sorted(r['vertex'] for r in rows)
    need(not remain and selection(mesh)==(selected,[],[]),"原生选区不是且仅是每个分量的独立塌陷点")
    return {'kind':'COLLAPSE','sourceIds':sorted(consumed),'components':rows,'selected':selected,
            'moves':moves,'before':[len(pts),len(edges),0],'after':[len(newpts),len(newedges),0]}

def apply_collapse(obj,data,*,editable,selectable,limit):
    scope=source(obj,editable=editable,selectable=selectable,limit=limit);chosen=chosen_paths(scope,data,write=True)
    mesh=obj.data;ctx=bpy.context
    selected=tuple(ctx.selected_objects);active=ctx.view_layer.objects.active
    matrix=obj.matrix_world.copy();cursor=ctx.scene.cursor.location.copy()
    project=project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)
    native(obj,data['ids'])
    result=certificate(mesh,scope,chosen)
    need(obj.data==mesh and tuple(ctx.selected_objects)==selected and ctx.view_layer.objects.active==active and
         obj.matrix_world==matrix and ctx.scene.cursor.location==cursor,"原生塌陷改变对象范围或变换/游标")
    need(project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)==project,"其他原生 ID 或场景状态发生变化")
    need(data['preview']==[{'source':r['source'],'co':r['co']} for r in result['components']],
         "原生结果与确认的预览不一致")
    return result

def preview_collapse(obj,data,*,editable,selectable,limit):
    scope=source(obj,editable=editable,selectable=selectable,limit=limit);chosen=chosen_paths(scope,data)
    original=obj.data;old=signature(original);ctx=bpy.context;scene=ctx.scene;layer=ctx.view_layer
    active=layer.objects.active;selected=tuple(ctx.selected_objects);oldmode=tuple(scene.tool_settings.mesh_select_mode)
    cursor=scene.cursor.location.copy();matrix=obj.matrix_world.copy()
    scratch=mesh=probe=None
    original_ids=(set(bpy.data.scenes),set(bpy.data.meshes),set(bpy.data.objects))
    project=project_signature()
    try:
        scratch=bpy.data.scenes.new("Web Collapse Scratch")
        mesh=original.copy()
        probe=bpy.data.objects.new("Web Collapse Scratch",mesh)
        scratch.collection.objects.link(probe);probe.matrix_world=matrix
        s_layer=scratch.view_layers[0];s_layer.update();s_layer.objects.active=probe;probe.select_set(True,view_layer=s_layer)
        scratch.tool_settings.use_mesh_automerge=False;scratch.tool_settings.use_mesh_automerge_and_split=False
        with ctx.temp_override(scene=scratch,view_layer=s_layer,active_object=probe,object=probe,
                               selected_objects=[probe],selected_editable_objects=[probe]):
            native(probe,data['ids'])
            result=certificate(mesh,scope,chosen)
        return {'object':obj.name,**result}
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(obj.data==original and signature(original)==old and ctx.scene==scene and ctx.view_layer==layer and
             layer.objects.active==active and tuple(ctx.selected_objects)==selected and
             tuple(scene.tool_settings.mesh_select_mode)==oldmode and scene.cursor.location==cursor and
             obj.matrix_world==matrix and obj.mode=='OBJECT' and original_ids==(set(bpy.data.scenes),set(bpy.data.meshes),set(bpy.data.objects)) and
             project_signature()==project,
             "原生预览改变了原始场景或遗留临时数据")
