"""Draft: true Blender Extrude Only Vertices and Move, one isolated point/loose endpoint.

Native macro creates and translates geometry. Analytic segment clearance and
coordinate/edge checks certify its output; never construct replacement geometry.
"""
import math
import bpy
import bmesh
from mathutils import Vector
from individual_extrude import local_id
from native_collapse import ordinary, topology, selection, components, separate, project_signature

LABEL='挤出独立顶点'
MAX_VERTS=64

def need(ok,msg):
    if not ok:raise ValueError(LABEL+'：'+msg)

def schema(m):
    return {a.name:(a.domain,a.data_type)for a in m.attributes
            if not a.name.startswith(('.select_','.hide_')) and not
            (bpy.app.version in ((4,3,2),(5,3,1)) and len(a.data)==0 and
             (a.name,a.domain,a.data_type) in
             (('sharp_face','FACE','BOOLEAN'),('.corner_vert','CORNER','INT'),('.corner_edge','CORNER','INT')))}

def settings(scene):
    t=scene.tool_settings
    return tuple(getattr(t,k,None)for k in ('use_mesh_automerge','use_mesh_automerge_and_split',
                'use_snap','use_proportional_edit','use_proportional_connected','use_proportional_projected'))

def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview and obj is not None and obj.type=='MESH' and obj.mode=='OBJECT' and
         bpy.context.mode=='OBJECT' and not obj.data.is_editmode,'需要存档帧原始网格')
    m=obj.data
    need(1<=len(m.vertices)<=min(MAX_VERTS,limit-1) and len(m.edges)<=min(MAX_VERTS-1,limit-1)
         and not len(m.polygons) and not len(m.loops),'首版仅支持1–64点的裸线／孤立点')
    need(local_id(obj) and local_id(m) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select and
         bpy.data.user_map(subset={m}).get(m)=={obj},'需要可见、可选、可写独占本地网格')
    need(not(len(obj.modifiers) or obj.parent or len(obj.constraints) or obj.animation_data or m.animation_data or len(obj.vertex_groups)) and
         not any(getattr(m,'use_mirror_'+a,False)for a in ('x','y','z','topology')),
         '不支持修改器、层级、约束、动画、顶点组或镜像编辑')
    need(not any(settings(bpy.context.scene)), '请关闭自动合并、吸附及比例编辑')
    matrix=obj.matrix_world;mat=matrix.to_3x3();det=mat.determinant()
    need(all(math.isfinite(x) and abs(x)<=1e6 for row in matrix for x in row)and math.isfinite(det)and det>1e-10,
         '需有限正向可逆物体变换')
    inv=mat.inverted()
    need(all(math.isfinite(x)and abs(x)<=1e4 for row in inv for x in row),'变换逆矩阵过大')
    try:ordinary(m)
    except ValueError as e:raise ValueError(LABEL+'：'+str(e).removeprefix('塌陷：'))from e
    pts,edges=topology(m)
    need(all(math.isfinite(x)and abs(x)<=10000 for p in pts for x in p),'原始点坐标无效')
    eps=max(1e-7,max(abs(x)for p in pts for x in p)*3e-7,max(math.dist(pts[0],p)for p in pts)*2e-6)
    need(all(math.dist(p,q)>eps*32 for i,p in enumerate(pts)for q in pts[i+1:]),'原始顶点重合或过近')
    try:components(pts,edges)
    except ValueError as e:raise ValueError(LABEL+'：'+str(e).removeprefix('塌陷：'))from e
    degree=[sum(i in e for e in edges)for i in range(len(pts))]
    candidates=[i for i,n in enumerate(degree)if n<=1]
    need(bool(candidates),'仅支持独立孤立点或开放裸线端点')
    return {'pts':pts,'edges':edges,'eps':eps,'candidates':candidates,'degree':degree,'schema':schema(m),
            'matrix':matrix.copy(),'mat':mat.copy()}

def extrude_vertex_state(obj,*,editable,selectable,limit,preview=False):
    try:s=source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,AttributeError,IndexError)as e:
        return (str(e)if isinstance(e,ValueError)else LABEL+'：无法核验原始裸线'),[]
    return None,s['candidates']

def bounds(p,q):return tuple((min(a,b),max(a,b))for a,b in zip(p,q))

def chosen(s,data,write=False):
    keys={'mode','ids','axis','distance','confirm','expected'}if write else {'mode','ids','axis','distance'}
    need(type(data)is dict and set(data)==keys and data['mode']=='v' and
         type(data['ids'])is list and len(data['ids'])==1 and type(data['ids'][0])is int and data['ids'][0]in s['candidates'] and
         data['axis']in ('X','Y','Z') and type(data['distance'])in(int,float) and math.isfinite(data['distance']) and
         max(1e-5,s['eps']*64)<=abs(data['distance'])<=1000,'须选择一个孤立点或端点及有限非零本地轴向距离')
    i=data['ids'][0];axis='XYZ'.index(data['axis']);d=data['distance'];pts=s['pts'];eps=s['eps'];p=pts[i]
    delta=[0.,0.,0.];delta[axis]=d
    target=tuple(a+b for a,b in zip(p,delta));world=s['mat']@Vector(delta)
    need(all(math.isfinite(x)and abs(x)<=10000 for x in target)and
         all(math.isfinite(x)and abs(x)<=1e6 for x in world)and world.length>1e-7,'目标或世界偏移超限')
    swept=bounds(p,target)
    # Conservative clearance: the new axis-aligned segment cannot intersect or
    # numerically approach any unrelated point or nonincident edge's AABB.
    # An incident edge may meet the new segment only at the shared endpoint;
    # reject forward collinear/near-collinear overlap. No geometric collision
    # test against unrelated objects is implied; this is the original cage only.
    need(all(j==i or separate(swept,bounds(q,q),eps*2) for j,q in enumerate(pts)),
         '新线段接近或覆盖原始顶点')
    direction=Vector(delta).normalized()
    for a,b in s['edges']:
        if i in (a,b):
            neighbor=pts[b if a==i else a]
            away=(Vector(neighbor)-Vector(p)).normalized()
            need(direction.dot(away)<1-1e-6,'新线段与当前端点边同向重叠')
        else:need(separate(swept,bounds(pts[a],pts[b]),eps*2),'新线段接近其他裸边')
    if write:need(data['confirm']is True and type(data['expected'])is dict,'须确认当前一次性原生预览')
    return {'source':i,'axis':data['axis'],'distance':d,'target':target,'world':tuple(world)}

def native(obj,s,c):
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    selected=tuple(o for o in layer.objects if o.select_get(view_layer=layer));active=layer.objects.active
    oldmode=tuple(tools.mesh_select_mode);flags=settings(ctx.scene);ok=False
    try:
        for o in selected:o.select_set(False,view_layer=layer)
        obj.select_set(True,view_layer=layer);layer.objects.active=obj;tools.mesh_select_mode=(True,False,False)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and obj.mode=='EDIT' and obj.data.is_editmode and
             all(o==obj or o.mode=='OBJECT'for o in bpy.data.objects),'无法隔离原生编辑模式')
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear();bm.verts[c['source']].select_set(True);bm.select_history.add(bm.verts[c['source']])
        bm.select_flush_mode()
        need([v.index for v in bm.verts if v.select]==[c['source']] and
             not any(e.select for e in bm.edges)and not any(f.select for f in bm.faces),'原生单点选区不匹配')
        bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        with ctx.temp_override(edit_object=obj,active_object=obj,object=obj):
            # Exact official individual-vertex macro + native numeric translate.
            # Value is world vector, analytically converted from requested local
            # axis. No direct coordinate assignments or BMesh topology writes.
            need(bpy.ops.mesh.extrude_vertices_move('EXEC_DEFAULT',
                 TRANSFORM_OT_translate={'value':c['world'],'orient_type':'GLOBAL','constraint_axis':(False,False,False),
                  'mirror':False,'use_proportional_edit':False,'snap':False,'use_automerge_and_split':False})=={'FINISHED'},
                 'Blender未完成原生点挤出及移动')
        ok=True
    finally:
        try:
            if obj.mode=='EDIT':
                need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'}and obj.mode=='OBJECT','无法退出编辑模式')
        finally:
            if not ok:tools.mesh_select_mode=oldmode
            for o in layer.objects:
                if o.select_get(view_layer=layer):o.select_set(False,view_layer=layer)
            for o in selected:o.select_set(True,view_layer=layer)
            layer.objects.active=active
    need(settings(ctx.scene)==flags,'原生挤出改变建模工具设置')

def certificate(obj,s,c):
    m=obj.data;ordinary(m)
    pts,edges=topology(m);old=s['pts'];oldedges=s['edges'];eps=s['eps']
    need(len(pts)==len(old)+1 and len(edges)==len(oldedges)+1 and len(set(pts))==len(pts)and
         all(math.isfinite(x)and abs(x)<=10000 for p in pts for x in p),'原生数量或坐标不符')
    need(all(p in pts for p in old),'原始点坐标改变')
    mapping=[pts.index(p)for p in old];remaining=set(range(len(pts)))-set(mapping)
    need(len(remaining)==1,'未能核验唯一新点')
    i=remaining.pop();edge=tuple(sorted((mapping[c['source']],i)))
    need(math.dist(pts[i],c['target'])<=eps*2 and math.dist(pts[i],old[c['source']])>eps*32,
         '原生新点不符本地轴向偏移或形成退化边')
    expected={tuple(sorted((mapping[a],mapping[b])))for a,b in oldedges}|{edge}
    need(len(set(edges))==len(edges)and set(edges)==expected,'原有边或新点连接发生变化')
    attrs=schema(m);prior=dict(s['schema'])
    # Empty edge domain may lack the mandatory connectivity storage; creating
    # the first edge is the sole sanctioned new builtin schema item.
    if not oldedges and '.edge_verts'not in prior:
        prior['.edge_verts']=('EDGE','INT32_2D')
    need(attrs==prior,'原生属性结构变化')
    sv,se,sf=selection(m)
    need((sv,se,sf)==([i],[],[])and tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(True,False,False),
         '原生选区不是且仅是新顶点')
    return {'kind':'EXTRUDE_VERTEX','sourceIds':[c['source']],'axis':c['axis'],'distance':c['distance'],
            'before':[len(old),len(oldedges),0],'after':[len(pts),len(edges),0],
            'vertices':[list(p)for p in pts],'edges':[list(e)for e in edges],
            'outerMap':[[j,k]for j,k in enumerate(mapping)],'newVertex':i,'newCo':list(pts[i]),
            'newEdge':list(edge),'selected':sv,'selectedDomains':{'v':sv,'e':se,'f':sf}}

def apply_extrude_vertex(obj,data,*,editable,selectable,limit):
    s=source(obj,editable=editable,selectable=selectable,limit=limit);c=chosen(s,data,True)
    ctx=bpy.context;mesh=obj.data;matrix=obj.matrix_world.copy();cursor=ctx.scene.cursor.location.copy()
    selected=tuple(ctx.selected_objects);active=ctx.view_layer.objects.active
    project=project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)
    native(obj,s,c);result=certificate(obj,s,c)
    need(obj.data==mesh and tuple(ctx.selected_objects)==selected and ctx.view_layer.objects.active==active and
         obj.matrix_world==matrix and ctx.scene.cursor.location==cursor and
         project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)==project,'原生操作改变其他对象或场景')
    need(result==data['expected'],'原生结果不匹配一次性预览')
    return result

def preview_extrude_vertex(obj,data,*,editable,selectable,limit):
    s=source(obj,editable=editable,selectable=selectable,limit=limit);c=chosen(s,data)
    ctx=bpy.context;scene=ctx.scene;layer=ctx.view_layer;original=obj.data
    project=project_signature();flags=settings(scene);scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new('Web Extrude Vertex Scratch');mesh=original.copy()
        probe=bpy.data.objects.new('Web Extrude Vertex Scratch',mesh);scratch.collection.objects.link(probe)
        # Copy native transform channels rather than decomposing matrix_world;
        # preview and actual native inverse matrices must be bit-equivalent.
        probe.rotation_mode=obj.rotation_mode
        for key in ('location','rotation_euler','rotation_quaternion','rotation_axis_angle','scale',
                    'delta_location','delta_rotation_euler','delta_rotation_quaternion','delta_scale'):
            setattr(probe,key,getattr(obj,key)[:])
        sl=scratch.view_layers[0];sl.update();sl.objects.active=probe;probe.select_set(True,view_layer=sl)
        need(probe.matrix_world==s['matrix'],'原生预览变换与原对象不一致')
        for key in ('use_mesh_automerge','use_mesh_automerge_and_split','use_snap','use_proportional_edit',
                    'use_proportional_connected','use_proportional_projected'):
            if hasattr(scratch.tool_settings,key):setattr(scratch.tool_settings,key,False)
        with ctx.temp_override(scene=scratch,view_layer=sl,active_object=probe,object=probe,
                               selected_objects=[probe],selected_editable_objects=[probe]):
            native(probe,s,c);result=certificate(probe,s,c)
        return {'object':obj.name,**result}
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(ctx.scene==scene and ctx.view_layer==layer and obj.data==original and obj.mode=='OBJECT' and
             settings(scene)==flags and project_signature()==project,'原生预览改变场景或遗留临时数据')
