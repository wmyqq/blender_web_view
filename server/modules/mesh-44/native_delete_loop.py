"""Source-only draft. Native Delete Edge Loop, one inverse rectangular box ringcut."""
import math
import bpy
import bmesh
from mathutils import Vector
from individual_extrude import local_id, roles
from native_collapse import project_signature

LABEL='删除边循环'
SCHEMA={'position':('POINT','FLOAT_VECTOR'),'.edge_verts':('EDGE','INT32_2D'),
        '.corner_vert':('CORNER','INT'),'.corner_edge':('CORNER','INT'),
        '.select_vert':('POINT','BOOLEAN'),'.select_edge':('EDGE','BOOLEAN'),'.select_poly':('FACE','BOOLEAN'),
        '.hide_vert':('POINT','BOOLEAN'),'.hide_edge':('EDGE','BOOLEAN'),'.hide_poly':('FACE','BOOLEAN'),
        '.uv_seam':('EDGE','BOOLEAN'),'sharp_edge':('EDGE','BOOLEAN'),'sharp_face':('FACE','BOOLEAN'),
        'material_index':('FACE','INT')}
# Native 5.3.1 exact source/result schema witnessed on Rich X Box.
# Seam changed name, and face-domain UV selection is shared across layers.
SHARED_53={'.uv_select_vert':('CORNER','BOOLEAN'),'.uv_select_edge':('CORNER','BOOLEAN'),
           '.uv_select_face':('FACE','BOOLEAN')}
FLOAT_UV_EPS=2e-6

def need(ok,msg):
    if not ok:raise ValueError(LABEL+'：'+msg)

def edge(a,b):return tuple(sorted((a,b)))
def cycle(f):
    t=tuple(f);r=t[::-1]
    return min(*(t[i:]+t[:i] for i in range(len(t))),*(r[i:]+r[:i] for i in range(len(r))))

def topology(m):
    return [tuple(v.co) for v in m.vertices],[edge(*e.vertices) for e in m.edges],[tuple(f.vertices) for f in m.polygons]

def outward(points,f,center):
    p=[Vector(points[i]) for i in f]
    n=(p[1]-p[0]).cross(p[2]-p[0])
    return n.dot(sum(p,Vector())/len(p)-Vector(center))>0

def volume(m):
    bm=bmesh.new()
    try:
        bm.from_mesh(m)
        return bm.calc_volume(signed=True)
    finally:bm.free()

def ordinary(obj,mesh,*,after=False):
    need(not mesh.has_custom_normals and not len(mesh.skin_vertices) and not mesh.shape_keys and len(mesh.uv_layers)<=1,
         '不支持自定义法线、蒙皮、形态键或多UV图层')
    names={u.name for u in mesh.uv_layers}
    allowed=dict(SCHEMA)
    if bpy.app.version==(5,3,1):
        allowed.pop('.uv_seam')
        allowed['uv_seam']=('EDGE','BOOLEAN')
        present={a.name for a in mesh.attributes}
        shared=present&set(SHARED_53)
        need(not names&(set(allowed)|set(SHARED_53)|{'.uv_seam'}) and names<=present,
             '原生UV图层名称或数据异常')
        need(shared in (set(),set(SHARED_53)) and (not shared or bool(names)),
             '不支持部分或无UV的原生共享选择属性')
        if after:
            need(shared==(set(SHARED_53)if names else set()),'原生共享UV选择属性结构变化')
        allowed.update(SHARED_53)
    for name in names:
        allowed[name]=('CORNER','FLOAT2')
        if bpy.app.version!=(5,3,1):
            for key in ('.vs.','.es.','.pn.'):allowed[key+name]=('CORNER','BOOLEAN')
    counts={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    for a in mesh.attributes:
        need(allowed.get(a.name)==(a.domain,a.data_type) and len(a.data)==counts[a.domain],'原生属性异常或不支持自定义网格属性')
        if a.name=='uv_seam':
            need(all(row.value==e.use_seam for row,e in zip(a.data,mesh.edges)),'原生UV接缝与边标记不符')
        if a.name.startswith(('.hide_','.vs.','.es.','.pn.','.uv_select_')):
            need(not any(v.value for v in a.data),'不支持隐藏元素、UV固定点或非零UV选区')
    need(all(math.isfinite(x) and abs(x)<=1e6 for layer in mesh.uv_layers for loop in layer.data for x in loop.uv),
         '原生UV存在非有限或过大坐标')
    need(not any(v.hide for v in mesh.vertices) and not any(e.hide for e in mesh.edges) and not any(f.hide for f in mesh.polygons),
         '不支持隐藏元素')
    need(len(obj.material_slots)==len(mesh.materials)<=8 and
         all(slot.link=='DATA' and slot.material==material and (material is None or local_id(material))
             for slot,material in zip(obj.material_slots,mesh.materials)) and
         all(0<=p.material_index<max(1,len(mesh.materials)) for p in mesh.polygons),
         '材质槽须为原生DATA关联且索引有效')

def schema(m):
    # Selection and absent/zero UV selection layers may differ across native
    # Edit Mode. ordinary independently requires all UV selection/pin flags zero.
    return {a.name:(a.domain,a.data_type) for a in m.attributes
            if not a.name.startswith(('.select_','.hide_','.vs.','.es.','.pn.','.uv_select_'))}

def face_uv(m,p):
    return {layer.name:{int(v):tuple(layer.data[p.loop_start+i].uv) for i,v in enumerate(p.vertices)}
            for layer in m.uv_layers}

def near_uv(a,b):
    return len(a)==len(b)==2 and all(math.isfinite(x) and math.isfinite(y) and abs(x-y)<=FLOAT_UV_EPS for x,y in zip(a,b))

def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview and obj is not None and obj.type=='MESH' and obj.mode=='OBJECT' and bpy.context.mode=='OBJECT' and not obj.data.is_editmode,
         '需要存档帧原始物体模式网格')
    m=obj.data
    need((len(m.vertices),len(m.edges),len(m.polygons),len(m.loops))==(12,20,10,40) and limit>=20,
         '首版只支持完整三层矩形盒、12点20边10个四边面')
    need(local_id(obj) and local_id(m) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select and
         bpy.data.user_map(subset={m}).get(m)=={obj},'需要可见、可选、可写独占原始网格')
    need(not (len(obj.modifiers) or obj.parent or len(obj.constraints) or obj.animation_data or m.animation_data or
              len(obj.vertex_groups) or any(getattr(m,'use_mirror_'+a,False) for a in ('x','y','z','topology'))),
         '不支持修改器、层级、约束、顶点组、动画或镜像编辑')
    tools=bpy.context.scene.tool_settings
    need(not tools.use_mesh_automerge and not tools.use_mesh_automerge_and_split,'请关闭自动合并及拆分')
    matrix=obj.matrix_world
    det=matrix.to_3x3().determinant()
    need(all(math.isfinite(x) for row in matrix for x in row) and math.isfinite(det) and det>1e-10,'要求有限正向可逆物体变换')
    ordinary(obj,m)
    pts,edges,faces=topology(m)
    need(len(set(pts))==12 and all(math.isfinite(x) and abs(x)<=10000 for p in pts for x in p),'原始点重合或坐标异常')
    values=[sorted({p[a] for p in pts}) for a in range(3)]
    axes=[a for a in range(3) if len(values[a])==3]
    need(len(axes)==1 and all(len(values[a])==2 for a in range(3) if a!=axes[0]),'要求局部轴向矩形三层规则点阵')
    axis=axes[0];u,v=[a for a in range(3) if a!=axis]
    eps=max(1e-7,max(abs(x) for p in pts for x in p)*3e-7,max(math.dist(pts[0],p) for p in pts)*2e-6)
    need(all(hi-lo>eps*64 for z in values for lo,hi in zip(z,z[1:])),'尺寸或中部边循环间距过近')
    # Analytic reference: matches exact source coordinates, never constructs mesh.
    rings=[]
    for z in values[axis]:
        r=[]
        for x,y in ((values[u][0],values[v][0]),(values[u][1],values[v][0]),
                    (values[u][1],values[v][1]),(values[u][0],values[v][1])):
            p=[0.,0.,0.];p[axis]=z;p[u]=x;p[v]=y
            need(tuple(p) in pts,'缺少矩形层顶点');r.append(pts.index(tuple(p)))
        rings.append(r)
    lo,mid,hi=rings
    center=tuple((a[0]+a[-1])/2 for a in values)
    caps={cycle(lo),cycle(hi)}
    side_pairs=[]
    for i in range(4):
        j=(i+1)%4
        side_pairs.append((cycle((lo[i],lo[j],mid[j],mid[i])),cycle((mid[i],mid[j],hi[j],hi[i])),
                           cycle((lo[i],lo[j],hi[j],hi[i]))))
    want_faces=caps|{f for a,b,_ in side_pairs for f in (a,b)}
    need(len(set(map(cycle,faces)))==10 and all(len(f)==4 and len(set(f))==4 and outward(pts,f,center) for f in faces) and
         set(map(cycle,faces))==want_faces,'面布线或绕向不符矩形闭壳')
    ring_edges={edge(r[i],r[(i+1)%4]) for r in rings for i in range(4)}
    rails={edge(rings[k][i],rings[k+1][i]) for i in range(4) for k in range(2)}
    need(len(set(edges))==20 and set(edges)==ring_edges|rails,'边布线不符矩形闭壳')
    middle={edge(mid[i],mid[(i+1)%4]) for i in range(4)}
    old_marks={pair:(m.edges[i].use_seam,m.edges[i].use_edge_sharp) for i,pair in enumerate(edges)}
    need(all(old_marks[e]==(False,False) for e in middle),'中部边循环包含接缝或锐边')
    expected_marks={e:old_marks[e] for e in ring_edges-middle}
    for i in range(4):
        a,b=edge(lo[i],mid[i]),edge(mid[i],hi[i])
        need(old_marks[a]==old_marks[b],'同一直轨的两段边标记不一致')
        expected_marks[edge(lo[i],hi[i])]=old_marks[a]
    fm={cycle(f):i for i,f in enumerate(faces)}
    meta={cycle(f):(m.polygons[i].material_index,m.polygons[i].use_smooth)for i,f in enumerate(faces)}
    uvs={cycle(f):face_uv(m,m.polygons[i])for i,f in enumerate(faces)}
    expected_meta={c:meta[c]for c in caps};expected_uv={c:uvs[c]for c in caps}
    for i,(a,b,new) in enumerate(side_pairs):
        need(meta[a]==meta[b],'中部边两侧材质或着色不一致')
        expected_meta[new]=meta[a];expected_uv[new]={}
        j=(i+1)%4
        lam=(values[axis][1]-values[axis][0])/(values[axis][2]-values[axis][0])
        for layer in m.uv_layers:
            x,y=uvs[a][layer.name],uvs[b][layer.name]
            need(all(near_uv(x[k],y[k])for k in (mid[i],mid[j])),'中部边两侧UV不连续')
            outer={lo[i]:x[lo[i]],lo[j]:x[lo[j]],hi[i]:y[hi[i]],hi[j]:y[hi[j]]}
            # Shared loop must be a single affine interpolation over both planar quads.
            need(all(near_uv(x[mid[k]],tuple((1-lam)*outer[lo[k]][d]+lam*outer[hi[k]][d] for d in range(2)))
                     for k in (i,j)) and
                 near_uv(tuple(outer[lo[j]][d]-outer[lo[i]][d] for d in range(2)),
                         tuple(outer[hi[j]][d]-outer[hi[i]][d] for d in range(2))),
                 '中部UV未形成同一仿射面域')
            expected_uv[new][layer.name]=outer
    target_volume=math.prod(z[-1]-z[0] for z in values)
    need(abs(volume(m)-target_volume)<=max(eps**3,target_volume*2e-6),'原始闭壳体积异常')
    return {'pts':pts,'edges':edges,'middleIds':sorted(edges.index(e) for e in middle),'mid':mid,
            'expectedMarks':expected_marks,'expectedMeta':expected_meta,'expectedUV':expected_uv,
            'center':center,'volume':target_volume,'eps':eps,'schema':schema(m),'roles':roles(m),
            'materials':tuple(m.materials),'materialActive':obj.active_material_index}

def loop_state(obj,*,editable,selectable,limit,preview=False):
    try:scope=source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    except (ValueError,RuntimeError,AttributeError,TypeError,IndexError,ReferenceError,OverflowError) as e:
        return (str(e) if isinstance(e,ValueError) else LABEL+'：无法核验原始矩形闭壳'),[]
    return None,scope['middleIds']

def request(scope,data,write=False):
    keys={'mode','ids','faceSplit','confirm','expected'} if write else {'mode','ids','faceSplit'}
    need(type(data)is dict and set(data)==keys and data['mode']=='e' and data['faceSplit'] is True and
         type(data['ids'])is list and all(type(i)is int for i in data['ids']) and sorted(data['ids'])==scope['middleIds'],
         '须仅选择完整中部四边循环，首版使用原生默认Face Split')
    if write:need(data['confirm'] is True and type(data['expected'])is dict,'须明确确认当前原生预览')

def native(obj,scope):
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    selected=tuple(o for o in layer.objects if o.select_get(view_layer=layer));active=layer.objects.active
    oldmode=tuple(tools.mesh_select_mode);ok=False
    try:
        for o in selected:o.select_set(False,view_layer=layer)
        obj.select_set(True,view_layer=layer);layer.objects.active=obj
        tools.mesh_select_mode=(False,True,False)
        result=bpy.ops.object.mode_set(mode='EDIT')
        need(result=={'FINISHED'} and obj.mode=='EDIT' and obj.data.is_editmode and
             all(o==obj or o.mode=='OBJECT' for o in bpy.data.objects),'无法隔离原生编辑模式')
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in scope['middleIds']:bm.edges[i].select_set(True)
        bm.select_flush_mode()
        need(sorted(e.index for e in bm.edges if e.select)==scope['middleIds'] and
             sorted(v.index for v in bm.verts if v.select)==sorted(scope['mid']) and not any(f.select for f in bm.faces),
             '原生边和顶点选区不匹配')
        bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        with ctx.temp_override(edit_object=obj,active_object=obj,object=obj):
            need(bpy.ops.mesh.delete_edgeloop('EXEC_DEFAULT',use_face_split=True)=={'FINISHED'},'Blender未完成原生删除边循环')
        ok=True
    finally:
        try:
            if obj.mode=='EDIT':
                need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'} and obj.mode=='OBJECT','无法退出编辑模式')
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in layer.objects:
                if o.select_get(view_layer=layer):o.select_set(False,view_layer=layer)
            for o in selected:o.select_set(True,view_layer=layer)
            layer.objects.active=active

def certificate(obj,scope):
    m=obj.data;ordinary(obj,m,after=True)
    pts,edges,faces=topology(m);old=scope['pts'];mid=set(scope['mid'])
    need((len(pts),len(edges),len(faces),len(m.loops))==(8,12,6,24) and len(set(pts))==8 and
         set(pts)=={p for i,p in enumerate(old) if i not in mid},'原生结果未保留全部八个外围点')
    mapped={i:old.index(p) for i,p in enumerate(pts)}
    em={edge(*(mapped[i]for i in e)):(m.edges[j].use_seam,m.edges[j].use_edge_sharp)for j,e in enumerate(edges)}
    need(len(em)==12 and em==scope['expectedMarks'],'原生外围边或轨道边标记发生变化')
    seen=set()
    for i,f in enumerate(faces):
        source=cycle(tuple(mapped[k]for k in f))
        need(len(f)==4 and source in scope['expectedMeta'] and source not in seen and outward(pts,f,scope['center']),
             '原生面布线或绕向不符合已核验外壳')
        seen.add(source);p=m.polygons[i]
        need((p.material_index,p.use_smooth)==scope['expectedMeta'][source],'原生材质或着色变化')
        for layer in m.uv_layers:
            for j,k in enumerate(f):
                need(near_uv(tuple(layer.data[p.loop_start+j].uv),scope['expectedUV'][source][layer.name][mapped[k]]),
                     '原生保留角UV变化')
    actual_volume=volume(m)
    need(seen==set(scope['expectedMeta']) and abs(actual_volume-scope['volume'])<=max(scope['eps']**3,scope['volume']*2e-6),
         '原生闭壳体积或面数量异常')
    need(tuple(m.materials)==scope['materials'] and obj.active_material_index==scope['materialActive'] and
         roles(m)==scope['roles'] and schema(m)==scope['schema'],'原生材质槽或属性角色变化')
    selected={key:[e.index for e in seq if e.select] for key,seq in (('v',m.vertices),('e',m.edges),('f',m.polygons))}
    need(tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,True,False),'原生边选择模式改变')
    return {'kind':'DELETE_EDGE_LOOP','sourceIds':scope['middleIds'],'removedVertices':sorted(mid),'faceSplit':True,
            'before':[12,20,10],'after':[8,12,6],'vertices':[list(p)for p in pts],'edges':[list(e)for e in edges],
            'faces':[list(f)for f in faces],'outerMap':[[mapped[i],i]for i in range(len(pts))],
            'selected':selected['e'],'selectedDomains':selected,'volume':actual_volume}

def apply_delete_loop(obj,data,*,editable,selectable,limit):
    scope=source(obj,editable=editable,selectable=selectable,limit=limit);request(scope,data,True)
    ctx=bpy.context;mesh=obj.data;matrix=obj.matrix_world.copy();cursor=ctx.scene.cursor.location.copy()
    selected=tuple(ctx.selected_objects);active=ctx.view_layer.objects.active
    project=project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)
    native(obj,scope);result=certificate(obj,scope)
    need(obj.data==mesh and tuple(ctx.selected_objects)==selected and ctx.view_layer.objects.active==active and
         obj.matrix_world==matrix and ctx.scene.cursor.location==cursor and
         project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)==project,'原生操作改变了其他对象或场景')
    need(result==data['expected'],'原生结果与一次性预览不一致')
    return result

def preview_delete_loop(obj,data,*,editable,selectable,limit):
    scope=source(obj,editable=editable,selectable=selectable,limit=limit);request(scope,data)
    ctx=bpy.context;scene=ctx.scene;layer=ctx.view_layer;original=obj.data
    project=project_signature();scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new('Web Delete Loop Scratch')
        mesh=original.copy()
        probe=bpy.data.objects.new('Web Delete Loop Scratch',mesh)
        scratch.collection.objects.link(probe);probe.matrix_world=obj.matrix_world.copy()
        probe.active_material_index=obj.active_material_index
        s_layer=scratch.view_layers[0];s_layer.update();s_layer.objects.active=probe;probe.select_set(True,view_layer=s_layer)
        scratch.tool_settings.use_mesh_automerge=False;scratch.tool_settings.use_mesh_automerge_and_split=False
        with ctx.temp_override(scene=scratch,view_layer=s_layer,active_object=probe,object=probe,
                               selected_objects=[probe],selected_editable_objects=[probe]):
            native(probe,scope);result=certificate(probe,scope)
        return {'object':obj.name,**result}
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(ctx.scene==scene and ctx.view_layer==layer and obj.data==original and project_signature()==project,
             '原生预览改变原始场景或遗留临时数据')
