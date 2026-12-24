"""Native Blender Subdivide draft: exactly one cut on independent bare loose edges.

The analytical midpoint and connectivity checks certify native output only.
No replacement mesh construction, bmesh geometry operator, or UI activation.
"""
import math
import bpy
import bmesh
from native_collapse import source as wire_source, ordinary, topology, selection, box, separate, project_signature

LABEL='细分独立裸边'
MAX_SELECTED=16
PARAMS={'number_cuts':1,'smoothness':0.0,'ngon':True,'quadcorner':'STRAIGHT_CUT',
        'fractal':0.0,'fractal_along_normal':0.0,'seed':0}

def need(ok,msg):
    if not ok:raise ValueError(LABEL+'：'+msg)

def schema(m):
    return {a.name:(a.domain,a.data_type)for a in m.attributes
            if not a.name.startswith(('.select_','.hide_')) and not
            (bpy.app.version in ((4,3,2),(5,3,1)) and len(a.data)==0 and
             (a.name,a.domain,a.data_type) in
             (('sharp_face','FACE','BOOLEAN'),('.corner_vert','CORNER','INT'),('.corner_edge','CORNER','INT')))}

def source(obj,*,editable,selectable,limit,preview=False):
    # Reuse the already dual-proven native bare open-wire source restrictions.
    # Improve the operation label; do not loosen the source validity checks.
    try:pts,edges,parts,eps=wire_source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    except ValueError as e:raise ValueError(LABEL+'：'+str(e).removeprefix('塌陷：')) from e
    candidates={}
    for c in parts:
        if len(c)!=2:continue
        a,b=c;bounds=box(pts,c)
        if not all(c==other or separate(bounds,box(pts,other),eps) for other in parts):continue
        i=edges.index((a,b));mid=tuple((x+y)*.5 for x,y in zip(pts[a],pts[b]))
        if all(math.dist(mid,p)>eps*16 for p in pts):candidates[i]=mid
    need(bool(candidates),'首版只支持与其他分量分离的独立单条边')
    return {'points':pts,'edges':edges,'eps':eps,'candidates':candidates,
            'schema':schema(obj.data),'limit':limit}

def subdivide_wire_state(obj,*,editable,selectable,limit,preview=False):
    try:s=source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    except (ValueError,RuntimeError,TypeError,ReferenceError,OverflowError,AttributeError,IndexError)as e:
        return (str(e)if isinstance(e,ValueError)else LABEL+'：无法核验原始裸线'),[]
    return None,sorted(s['candidates'])

def chosen(s,data,write=False):
    keys={'mode','ids','cuts','smoothness','confirm','expected'}if write else {'mode','ids','cuts','smoothness'}
    need(type(data)is dict and set(data)==keys and data['mode']=='e' and
         type(data['cuts'])is int and data['cuts']==1 and type(data['smoothness'])in(int,float) and data['smoothness']==0 and
         type(data['ids'])is list and 1<=len(data['ids'])<=MAX_SELECTED and all(type(i)is int and i in s['candidates']for i in data['ids']) and
         len(set(data['ids']))==len(data['ids']),'仅支持明确选中的1–16条独立裸边，一次等分，无平滑')
    ids=sorted(data['ids']);n=len(ids)
    need(max(len(s['points'])+n,len(s['edges'])+n)<=s['limit'],'细分结果超过原生网格上限')
    if write:need(data['confirm']is True and type(data['expected'])is dict,'须确认当前一次性原生预览')
    return ids

def native(obj,s,ids):
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    selected=tuple(o for o in layer.objects if o.select_get(view_layer=layer));active=layer.objects.active
    oldmode=tuple(tools.mesh_select_mode);ok=False
    try:
        for o in selected:o.select_set(False,view_layer=layer)
        obj.select_set(True,view_layer=layer);layer.objects.active=obj;tools.mesh_select_mode=(False,True,False)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and obj.mode=='EDIT' and obj.data.is_editmode and
             all(o==obj or o.mode=='OBJECT'for o in bpy.data.objects),'无法隔离原生编辑模式')
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table();seq.index_update()
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:bm.edges[i].select_set(True)
        bm.select_flush_mode()
        want={v for i in ids for v in s['edges'][i]}
        need(sorted(e.index for e in bm.edges if e.select)==ids and
             {v.index for v in bm.verts if v.select}==want and not any(f.select for f in bm.faces) and
             tuple(tools.mesh_select_mode)==(False,True,False),'原生边和点选区不匹配')
        bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        with ctx.temp_override(edit_object=obj,active_object=obj,object=obj):
            need(bpy.ops.mesh.subdivide('EXEC_DEFAULT',**PARAMS)=={'FINISHED'},'Blender未完成原生细分')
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

def certificate(obj,s,ids):
    m=obj.data;ordinary(m)
    points,edges=topology(m);old=s['points'];oldedges=s['edges'];eps=s['eps']
    n=len(ids);need(len(points)==len(old)+n and len(edges)==len(oldedges)+n and
                   len(set(points))==len(points) and all(math.isfinite(x)for p in points for x in p),
                   '原生细分数量、坐标或顶点唯一性不匹配')
    need(all(p in points for p in old),'原始点坐标改变')
    mapping=[points.index(p)for p in old]
    remain=set(range(len(points)))-set(mapping)
    expected={tuple(sorted((mapping[a],mapping[b])))for i,(a,b)in enumerate(oldedges)if i not in ids}
    split_edges=set();rows=[]
    for i in ids:
        a,b=oldedges[i];mid=s['candidates'][i]
        match=[j for j in remain if math.dist(points[j],mid)<=eps*2]
        need(len(match)==1,'原生中点未一一对应被选边')
        j=match[0];remain.remove(j)
        left=tuple(sorted((mapping[a],j)));right=tuple(sorted((j,mapping[b])))
        split_edges.update((left,right))
        rows.append({'source':i,'vertex':j,'co':list(points[j]),'edges':[list(left),list(right)]})
    need(not remain and len(set(edges))==len(edges) and set(edges)==expected|split_edges and len(split_edges)==2*n,
         '未选边改变或原生拆分连接不符合预览范围')
    need(schema(m)==s['schema'],'原生网格属性结构改变')
    sv,se,sf=selection(m)
    want_e=sorted(edges.index(e)for e in split_edges);want_v=sorted({v for e in split_edges for v in e})
    # SUBDIV_SELECT_ORIG source behavior is independently asserted in direct native
    # oracle; fail closed if a runtime differs. No forced post-selection repair.
    need((sv,se,sf)==(want_v,want_e,[]) and tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,True,False),
         '原生结果选择与拆分边不匹配')
    return {'kind':'SUBDIVIDE_WIRE','sourceIds':ids,'cuts':1,'smoothness':0,
            'before':[len(old),len(oldedges),0],'after':[len(points),len(edges),0],
            'vertices':[list(p)for p in points],'edges':[list(e)for e in edges],'outerMap':[[i,j]for i,j in enumerate(mapping)],
            'splits':rows,'selected':se,'selectedDomains':{'v':sv,'e':se,'f':sf}}

def apply_subdivide_wire(obj,data,*,editable,selectable,limit):
    s=source(obj,editable=editable,selectable=selectable,limit=limit);ids=chosen(s,data,True)
    ctx=bpy.context;mesh=obj.data;matrix=obj.matrix_world.copy();cursor=ctx.scene.cursor.location.copy()
    selected=tuple(ctx.selected_objects);active=ctx.view_layer.objects.active
    project=project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)
    native(obj,s,ids);result=certificate(obj,s,ids)
    need(obj.data==mesh and tuple(ctx.selected_objects)==selected and ctx.view_layer.objects.active==active and
         obj.matrix_world==matrix and ctx.scene.cursor.location==cursor and
         project_signature(exclude_mesh=mesh,changing_mode_scene=ctx.scene)==project,'原生操作改变其他对象或场景')
    need(result==data['expected'],'原生结果不匹配一次性预览')
    return result

def preview_subdivide_wire(obj,data,*,editable,selectable,limit):
    s=source(obj,editable=editable,selectable=selectable,limit=limit);ids=chosen(s,data)
    ctx=bpy.context;scene=ctx.scene;layer=ctx.view_layer;original=obj.data
    project=project_signature();scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new('Web Subdivide Wire Scratch');mesh=original.copy()
        probe=bpy.data.objects.new('Web Subdivide Wire Scratch',mesh);scratch.collection.objects.link(probe)
        probe.matrix_world=obj.matrix_world.copy()
        sl=scratch.view_layers[0];sl.update();sl.objects.active=probe;probe.select_set(True,view_layer=sl)
        scratch.tool_settings.use_mesh_automerge=False;scratch.tool_settings.use_mesh_automerge_and_split=False
        with ctx.temp_override(scene=scratch,view_layer=sl,active_object=probe,object=probe,
                               selected_objects=[probe],selected_editable_objects=[probe]):
            native(probe,s,ids);result=certificate(probe,s,ids)
        return {'object':obj.name,**result}
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(ctx.scene==scene and ctx.view_layer==layer and obj.data==original and obj.mode=='OBJECT' and
             project_signature()==project,'原生预览改变原场景或遗留临时数据')
