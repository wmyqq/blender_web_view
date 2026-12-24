"""Native Split Non-Planar Faces, bounded disconnected convex quads."""
import math
import bpy,bmesh
from individual_extrude import (individual_scope, read_topology, read_metadata, capture_attrs,
    _scale, _cycle, _bounds, _separate, _check_attrs, roles,restore_roles,material_state,has_hidden)

LABEL='拆分非平面'
def need(ok,msg):
    if not ok:raise ValueError(LABEL+'：'+msg)

def block(obj,*,editable,selectable,limit,preview=False):
    why=individual_scope(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
    return why.replace('独立面挤出',LABEL) if why else None

def angle(a,b,c,d):
    n=(b-a).cross(c-a).normalized();m=(c-a).cross(d-a).normalized()
    return math.degrees(math.acos(max(-1,min(1,n.dot(m)))))

def candidates(topo,points,eps,ids):
    co,e,f,le,refs=topo
    incident=[set()for _ in co]
    for j,p in enumerate(e):
        for v in p:incident[v].add(j)
    need(len(set(co))==len(co),'原始网格含重合点')
    usedv=set();usede=set();chosen=set(ids);angles={}
    for i in ids:
        p=f[i]
        need(len(p)==4 and all(len(refs[j])==1 for j in le[i]) and
             all(incident[v]=={le[i][k-1],le[i][k]} for k,v in enumerate(p)) and not (usedv&set(p)),
             '仅支持完全独立开放四边面')
        usedv.update(p);usede.update(le[i])
        q=[points[v] for v in p];a,b,c,d=q
        raw=(b-a).cross(c-a)+(c-a).cross(d-a)
        need(raw.length>eps*eps,'退化面')
        n=raw.normalized()
        for k,v in enumerate(q):
            edge=q[(k+1)%4]-v
            need(edge.length>eps and all((w-v).dot(n.cross(edge.normalized()))>eps
                 for j,w in enumerate(q) if j not in (k,(k+1)%4)),'需要严格凸四边面')
        angles[i]=(angle(a,b,c,d),angle(b,c,d,a))
        need(max(angles[i])<=60,'四边面扭曲超过首版范围60°')
    bounds=[_bounds([points[v]])for v in range(len(co))if v not in usedv]
    bounds += [_bounds([points[v]for v in p])for j,p in enumerate(e)if j not in usede]
    bounds += [_bounds([points[v]for v in p])for j,p in enumerate(f)if j not in chosen]
    for i in ids:
        b=_bounds([points[v]for v in f[i]])
        need(all(_separate(b,x,eps)for x in bounds),'原始范围不能严格分离')
        bounds.append(b)
    return angles

def invoke(obj,ids,deg):
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_sel=tuple(context.selected_objects)
    try:
        for o in old_sel:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},'无法进入原生编辑模式')
        bm=bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            seq.ensure_lookup_table()
            for e in seq:e.select=False
        bm.select_history.clear()
        for i in ids:bm.faces[i].select_set(True)
        bm.faces.active=bm.faces[ids[-1]];bm.select_history.add(bm.faces[ids[-1]])
        bm.select_flush_mode();bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(deg))=={'FINISHED'},'原生拆分失败')
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'无法退出原生编辑模式')
        for o in context.selected_objects:o.select_set(False)
        for o in old_sel:o.select_set(True)
        layer.objects.active=old_active

def apply(obj,data,*,editable,selectable,limit):
    why=block(obj,editable=editable,selectable=selectable,limit=limit)
    if why:raise ValueError(why)
    m=obj.data
    need(type(data)is dict and set(data)=={'mode','ids','angle'} and data['mode']=='f','参数无效')
    ids,deg=data['ids'],data['angle']
    need(type(ids)is list and 1<=len(ids)<=16 and all(type(i)is int and 0<=i<len(m.polygons)for i in ids) and len(set(ids))==len(ids) and
         type(deg)in (int,float) and math.isfinite(deg) and .1<=deg<=60,'选择1–16面和0.1–60°有限角度')
    ids=sorted(ids);topo=read_topology(m);co,edges,faces,le,refs=topo;points,eps=_scale(co)
    angles=candidates(topo,points,eps,ids)
    split=[]
    for i in ids:
        aa=angles[i]
        if min(aa)>deg+.002:split.append(i)
        else:need(max(aa)<deg-.002,'阈值靠近原生对角选择或存在歧义')
    need(split,'没有面超过角度阈值，未写入')
    need(max(len(edges),len(faces))+len(split)<=limit,'超出结果上限')
    need(bpy.data.user_map(subset={m}).get(m)=={obj},'网格非独占')
    oldmeta=read_metadata(m);oldattr=capture_attrs(m);oldroles=roles(m);oldmat=material_state(obj)
    starts=[p.loop_start for p in m.polygons]
    native_selected=tuple(bpy.context.selected_objects);native_active=bpy.context.view_layer.objects.active
    invoke(obj,ids,deg)
    need(obj.data==m and tuple(bpy.context.selected_objects)==native_selected and bpy.context.view_layer.objects.active==native_active,'原生对象范围变化')
    nc,ne,nf,_,nr=read_topology(m);meta=read_metadata(m)
    need(len(nc)==len(co) and set(nc)==set(co) and len(ne)==len(edges)+len(split) and len(nf)==len(faces)+len(split),'原生结果数量或原始顶点变化')
    lookup={v:i for i,v in enumerate(nc)};vm={i:lookup[v]for i,v in enumerate(co)}
    emap={frozenset(p):i for i,p in enumerate(ne)};fmap={_cycle(p):i for i,p in enumerate(nf)}
    maps={'POINT':vm,'EDGE':{},'FACE':{},'CORNER':{}};copies={k:[]for k in maps}
    for i,(a,b) in enumerate(edges):
        j=emap.get(frozenset((vm[a],vm[b])))
        need(j is not None and meta[1][j]==oldmeta[1][i] and len(nr[j])==len(refs[i]),'原始边或标记改变')
        maps['EDGE'][i]=j
    need(all(meta[0][j]==oldmeta[0][i]for i,j in vm.items()),'顶点标记变化')
    selected=[];diagonals=[];seen=set()
    for i,face in enumerate(faces):
        outer=[vm[v]for v in face];products=[]
        if i in split:
            for a,b,c,d in (outer,outer[1:]+outer[:1]):
                t=[fmap.get(_cycle([a,b,c])),fmap.get(_cycle([c,d,a]))]
                edge=emap.get(frozenset((a,c)))
                if None not in t and edge is not None and edge not in maps['EDGE'].values():
                    need(not products,'多余拆分结果')
                    need(len(nr[edge])==2,'对角边邻接异常')
                    diagonals.append(edge);products=t
            need(len(products)==2,'原生拆分不是两张同向三角面')
        else:
            j=fmap.get(_cycle(outer));need(j is not None,'未拆分面变化');products=[j]
        for j in products:
            need(j not in seen and meta[2][j]==oldmeta[2][i],'面重复或材质/着色变化')
            seen.add(j)
            if i in ids:selected.append(j)
            if i in maps['FACE']:copies['FACE'].append((i,j))
            else:maps['FACE'][i]=j
            for k,v in enumerate(face):
                if vm[v] not in nf[j]:continue
                a=starts[i]+k;b=m.polygons[j].loop_start+nf[j].index(vm[v])
                if a in maps['CORNER']:copies['CORNER'].append((a,b))
                else:maps['CORNER'][a]=b
    need(len(seen)==len(nf) and len(set(diagonals))==len(split),'原生覆盖不符')
    need(sorted(selected)==[p.index for p in m.polygons if p.select],'原生面选区不符')
    need(not has_hidden(m) and material_state(obj)==oldmat,'原始材质或隐藏改变')
    try:_check_attrs(m,oldattr,maps,copies);restore_roles(m,oldroles)
    except ValueError as e:raise ValueError(str(e).replace('独立面挤出',LABEL))
    return dict(sourceFaces=ids,angle=deg,splitSourceFaces=split,faces=sorted(selected),edges=sorted(diagonals))
