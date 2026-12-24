"""Bounded Blender-native dissolve_degenerate, one isolated short quad edge."""
import bpy,bmesh,math
from mathutils import Vector
from individual_extrude import (read_topology,_scale,_isolated,capture_attrs,roles,restore_roles,read_metadata,
                                material_state,local_id,has_hidden,_cycle)


def need(x,msg):
    if not x:raise ValueError(msg)


def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,"预览帧不能进行退化溶解")
    need(obj is not None and obj.type=='MESH' and obj.data is not None and obj.mode=='OBJECT' and bpy.context.mode=='OBJECT'
         and not obj.data.is_editmode,"退化溶解需要原始网格")
    mesh=obj.data
    need(local_id(obj)and local_id(mesh)and editable(obj)and selectable and obj.visible_get()and not obj.hide_select,
         "退化溶解要求可见可选、独占的本地网格")
    need(not(obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or obj.modifiers or mesh.shape_keys or
             mesh.has_custom_normals or obj.vertex_groups or mesh.skin_vertices),
         "退化溶解不支持父级、动画、约束、修改器、形态键、自定义角法线或顶点组/蒙皮")
    need(not any(getattr(mesh,'use_mirror_'+k,False)for k in ('x','y','z','topology')),"请关闭原生网格编辑对称")
    tools=bpy.context.scene.tool_settings
    need(not(tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or tools.use_transform_correct_face_attributes),
         "请关闭自动合并与属性纠正")
    need(not has_hidden(mesh),"退化溶解不支持隐藏元素")
    need(1<=len(mesh.polygons)<=32 and len(mesh.vertices)==len(mesh.edges)==4*len(mesh.polygons)<=min(limit,128)
         and len(mesh.loops)==len(mesh.vertices),"退化溶解首版仅支持小型分离四边面网格")
    topo=read_topology(mesh);coords,edges,faces,loops,refs=topo
    points,eps=_scale(coords)
    need(len(set(coords))==len(coords),"退化溶解不支持完全重合的原始点")
    isolated=_isolated(topo,points,eps)
    need(len(isolated)==len(faces),"退化溶解首版仅支持完全独立的凸平面四边面")
    boxes=[[(min(points[v][i]for v in f),max(points[v][i]for v in f))for i in range(3)]for f in faces]
    need(all(any(a[i][1]+2*eps<b[i][0]or b[i][1]+2*eps<a[i][0]for i in range(3))
             for j,a in enumerate(boxes)for b in boxes[:j]),"退化溶解需要彼此严格分离的原始面")
    attrs=capture_attrs(mesh);mat=material_state(obj)
    # A mask of short edges plus admissible threshold bounds, per original edge.
    candidates={}
    for i,e in enumerate(edges):
        face=refs[i][0][0];short=(points[e[0]]-points[e[1]]).length
        other=min((points[edges[j][0]]-points[edges[j][1]]).length for j in loops[face]if j!=i)
        upper=min(1000.,other/4.)
        if short>eps*16 and short+eps*4<upper:
            candidates[i]={'face':face,'minExclusive':short+eps,'maxInclusive':upper}
    need(candidates,"没有可安全溶解的短边")
    return topo,points,eps,attrs,mat,candidates


def degenerate_dissolve_state(obj,*,editable,selectable,limit,preview=False):
    try:
        return None,[{'edge':i,**r}for i,r in source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)[-1].items()]
    except (ValueError,RuntimeError,TypeError,IndexError,ReferenceError,OverflowError)as e:
        return str(e).replace("独立面挤出","退化溶解") if isinstance(e,ValueError)else "无法核验退化溶解原始网格",[]


def native(obj,mode,ids,threshold):
    ctx=bpy.context;layer=ctx.view_layer;tools=ctx.scene.tool_settings
    prev=layer.objects.active;selected=tuple(ctx.selected_objects);old_mode=tuple(tools.mesh_select_mode);completed=False
    try:
        for o in selected:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=tuple(k==mode for k in 'vef')
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入退化溶解原生编辑模式")
        need(tuple(ctx.objects_in_mode)==(obj,),"退化溶解无法隔离单个编辑对象")
        bm=bmesh.from_edit_mesh(obj.data)
        for group in (bm.faces,bm.edges,bm.verts):
            group.ensure_lookup_table();group.index_update()
            for x in group:x.select=False
        seq=bm.verts if mode=='v'else bm.edges
        bm.select_history.clear()
        for i in ids:seq[i].select_set(True)
        bm.select_flush_mode();bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.dissolve_degenerate('EXEC_DEFAULT',threshold=threshold)=={'FINISHED'},
             "Blender 未完成原生退化溶解")
        completed=True
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出退化溶解原生编辑模式")
        if not completed:tools.mesh_select_mode=old_mode
        for o in ctx.selected_objects:o.select_set(False)
        for o in selected:o.select_set(True)
        layer.objects.active=prev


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


def apply_degenerate_dissolve(obj,data,*,editable,selectable,limit):
    need(type(data)is dict and set(data)=={'mode','ids','threshold'}and data['mode']in ('v','e'),"退化溶解参数无效")
    mode,ids,t=data['mode'],data['ids'],data['threshold']
    topo,points,eps,attrs,mat,candidates=source(obj,editable=editable,selectable=selectable,limit=limit)
    coords,edges,faces,loops,refs=topo
    count=len(coords)if mode=='v'else len(edges)
    need(type(ids)is list and len(ids)==(2 if mode=='v'else 1)and all(type(i)is int and 0<=i<count for i in ids)
         and len(set(ids))==len(ids)and type(t)in (float,int)and math.isfinite(t),"退化溶解需一个原始边或其两个端点及有限阈值")
    selected=[i for i,e in enumerate(edges)if set(e)==set(ids)]if mode=='v'else ids
    need(len(selected)==1 and selected[0]in candidates,"退化溶解只支持所选单一短边")
    e=selected[0];candidate=candidates[e];f=candidate['face'];left,right=edges[e]
    need(candidate['minExclusive']<t<=candidate['maxInclusive'],"退化溶解阈值必须大于短边长度且不超过其他邻边四分之一")
    mesh=obj.data
    need(not(mesh.edges[e].use_seam or mesh.edges[e].use_edge_sharp),"退化溶解不移除带接缝或锐边标记的短边")
    face=faces[f];start=mesh.polygons[f].loop_start
    corners=[start+face.index(left),start+face.index(right)]
    uvnames={u.name for u in mesh.uv_layers}
    special={'.edge_verts','.corner_vert','.corner_edge','position'}
    for name,(domain,kind,vals)in attrs.items():
        if name in special:continue
        if domain=='POINT':need(vals[left]==vals[right],"退化溶解拒绝合并不相同的点属性或颜色")
        if domain=='CORNER'and name not in uvnames:
            need(vals[corners[0]]==vals[corners[1]],"退化溶解拒绝合并不相同的角属性/UV标记/颜色")
        if domain=='EDGE':
            v=vals[e]
            need(v==0 or isinstance(v,tuple)and all(x==0 for x in v),"退化溶解不删除承载自定义属性的短边")
    old_roles=roles(mesh);old_meta=read_metadata(mesh);old_starts=[p.loop_start for p in mesh.polygons]
    native(obj,mode,ids,t)
    newcoords,newedges,newfaces,newloops,newrefs=read_topology(mesh)
    need((len(newcoords),len(newedges),len(newfaces),len(mesh.loops))==(len(coords)-1,len(edges)-1,len(faces),sum(len(f)for f in faces)-1),
         "退化溶解原生拓扑数量不符")
    midpoint=(points[left]+points[right])/2
    newpoints=[Vector(p)for p in newcoords]
    hits=[i for i,p in enumerate(newpoints)if (p-midpoint).length<=eps]
    need(len(hits)==1,"退化溶解原生中点位置不符")
    v=hits[0];lookup={p:i for i,p in enumerate(newcoords)}
    vm={left:v,right:v}
    for i,p in enumerate(coords):
        if i not in vm:
            need(p in lookup,"退化溶解改变无关原始点");vm[i]=lookup[p]
    need(len(set(vm.values()))==len(newcoords),"退化溶解原生点映射异常")
    edge_lookup={frozenset(p):i for i,p in enumerate(newedges)}
    em={}
    for i,(a,b)in enumerate(edges):
        if i==e:continue
        j=edge_lookup.get(frozenset((vm[a],vm[b])))
        need(j is not None,"退化溶解原生保留边不符");em[i]=j
    need(len(set(em.values()))==len(newedges),"退化溶解原生边映射异常")
    fm={};lm={};face_lookup={_cycle(p):i for i,p in enumerate(newfaces)}
    for i,face in enumerate(faces):
        expected=tuple(dict.fromkeys(vm[j]for j in face))
        j=face_lookup.get(_cycle(expected))
        need(j is not None,"退化溶解原生面绕向不符")
        fm[i]=j
        for k,oldv in enumerate(face):lm[old_starts[i]+k]=mesh.polygons[j].loop_start+newfaces[j].index(vm[oldv])
    need(len(set(fm.values()))==len(faces),"退化溶解原生面映射异常")
    tri=newfaces[fm[f]]
    a,b,c=(newpoints[i]for i in tri)
    need((b-a).cross(c-a).length>eps*eps,"退化溶解会产生退化三角面")
    before_n=(points[faces[f][1]]-points[faces[f][0]]).cross(points[faces[f][2]]-points[faces[f][0]])
    need(before_n.dot((b-a).cross(c-a))>0,"退化溶解三角面绕向翻转")
    new_meta=read_metadata(mesh)
    for src,dst in em.items():need(old_meta[1][src]==new_meta[1][dst],"退化溶解改变原始边标记")
    for src,dst in fm.items():need(old_meta[2][src]==new_meta[2][dst],"退化溶解改变原始面材质或着色")
    after=capture_attrs(mesh)
    verify_native_uv_selection_additions(attrs,after,uvnames,len(mesh.loops),len(mesh.polygons),bpy.app.version)
    for name,(domain,kind,vals)in attrs.items():
        nd,nk,new=after[name]
        need((nd,nk)==(domain,kind),"退化溶解原生属性域改变")
        if name in special:continue
        mapping={'POINT':vm,'EDGE':em,'FACE':fm,'CORNER':lm}[domain]
        for i,j in mapping.items():
            want=vals[i]
            if domain=='CORNER'and name in uvnames and i in corners:
                need(kind=='FLOAT2',"退化溶解 UV 属性类型异常")
                want=tuple((a+b)/2 for a,b in zip(vals[corners[0]],vals[corners[1]]))
                need(all(abs(x-y)<=2e-6*max(1,abs(y))for x,y in zip(new[j],want)),"退化溶解原生 UV 中点插值不符")
            else:need(new[j]==want,"退化溶解改变保留属性: "+name)
    need(not has_hidden(mesh)and material_state(obj)==mat,"退化溶解改变材质或隐藏状态")
    restore_roles(mesh,old_roles)
    need([p.index for p in mesh.vertices if p.select]==[v]and not any(p.select for p in mesh.edges)and not any(p.select for p in mesh.polygons),
         "退化溶解实际原生选择不符")
    return {'mode':mode,'sourceIds':sorted(ids),'sourceEdge':e,'threshold':t,'vertex':v,'face':fm[f],'selected':[v]if mode=='v'else []}
