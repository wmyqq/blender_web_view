"""Native Split Non-Planar Faces; validate source lineage, not predicted cuts."""
from collections import Counter
import math

import bpy
import bmesh
from individual_extrude import (local_id, sizes, attribute_schema, read_topology,
    read_metadata, capture_attrs, _check_attrs, roles, restore_roles, material_state, has_hidden)

LABEL='拆分非平面'
def need(ok,msg):
    if not ok:raise ValueError(LABEL+'：'+msg)


def block(obj,*,editable,selectable,limit,preview=False):
    if preview:return LABEL+'不能在预览帧操作'
    if (obj is None or obj.type!='MESH' or obj.mode!='OBJECT' or bpy.context.mode!='OBJECT'
            or obj.data is None or obj.data.is_editmode):
        return LABEL+'需要原始网格'
    m=obj.data
    if (not local_id(obj) or not local_id(m) or not editable(obj) or not selectable
            or obj.hide_select or not obj.visible_get()):
        return LABEL+'需要可见可选、独占本地网格'
    if (obj.animation_data or m.animation_data or m.shape_keys or obj.modifiers or obj.parent or obj.constraints
            or obj.vertex_groups or m.skin_vertices or m.has_custom_normals):
        return LABEL+'暂不支持修改器、父级、约束、动画、形态键、顶点组或自定义角法线'
    if any(getattr(m,'use_mirror_'+axis,False) for axis in ('x','y','z','topology')):
        return '关闭网格编辑对称后再'+LABEL
    tools=bpy.context.scene.tool_settings
    if tools.use_mesh_automerge or tools.use_mesh_automerge_and_split:
        return '关闭自动合并及自动拆分后再'+LABEL
    v,e,f,l=sizes(m)
    if f<1 or max(v,e,f)>limit or l>limit*4:return LABEL+'没有面或超出编辑上限'
    try:
        attribute_schema(m);material_state(obj)
        need(not has_hidden(m),'显示全部隐藏元素后再操作')
        need(m.users==1,'需要独占网格')
    except (ValueError,TypeError,RuntimeError,ReferenceError,OverflowError,IndexError) as error:
        return str(error).replace('独立面挤出',LABEL) if isinstance(error,ValueError) else LABEL+'无法核查原生属性'
    return None


def topology(mesh):
    try:return read_topology(mesh)
    except ValueError as error:raise ValueError(str(error).replace('独立面挤出',LABEL))


def cycle(items):
    row=tuple(items)
    i=row.index(min(row))
    return row[i:]+row[:i]


def directed(ring):
    return zip(ring,ring[1:]+ring[:1])


def invoke(obj,ids,deg,original):
    """Native worker edit, with transient source identity markers on both domains."""
    context=bpy.context;layer=context.view_layer;tools=context.scene.tool_settings
    old_active=layer.objects.active;old_sel=tuple(context.selected_objects);old_mode=tuple(tools.mesh_select_mode)
    m=obj.data;names=[];completed=False
    try:
        for domain,count in (('POINT',len(original[0])),('FACE',len(original[2]))):
            a=m.attributes.new('Web Split Nonplanar '+domain,'INT',domain);names.append(a.name)
            # Zero is invalid lineage, rather than silently treating it as source 0.
            a.data.foreach_set('value',range(1,count+1))
        for o in old_sel:o.select_set(False)
        obj.select_set(True);layer.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},'无法进入原生编辑模式')
        need(tuple(context.objects_in_mode)==(obj,),'无法隔离单一原始网格对象')
        bm=bmesh.from_edit_mesh(m)
        vtag=bm.verts.layers.int.get(names[0]);ftag=bm.faces.layers.int.get(names[1])
        need(vtag is not None and ftag is not None,'原生编辑缺少源标识')
        vm={v[vtag]-1:v for v in bm.verts};fm={f[ftag]-1:f for f in bm.faces}
        need(len(vm)==len(bm.verts)==len(original[0]) and set(vm)==set(range(len(original[0]))) and
             len(fm)==len(bm.faces)==len(original[2]) and set(fm)==set(range(len(original[2]))),'原生编辑源标识不符')
        need(all(tuple(v.co)==original[0][i] for i,v in vm.items()) and
             all(cycle(v[vtag]-1 for v in f.verts)==cycle(original[2][i]) for i,f in fm.items()),
             '原生编辑初始拓扑不符')
        for seq in (bm.faces,bm.edges,bm.verts):
            for el in seq:el.select=False
        bm.select_history.clear()
        for i in ids:fm[i].select_set(True)
        bm.faces.active=fm[ids[-1]];bm.select_history.add(fm[ids[-1]])
        bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        need(bpy.ops.mesh.vert_connect_nonplanar.poll(),'Blender 无法执行原生拆分')
        need(bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(deg))=={'FINISHED'},'原生拆分未完成')
        need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'无法退出原生编辑模式')
        result=[]
        for name,domain,count in zip(names,('POINT','FACE'),(len(m.vertices),len(m.polygons))):
            a=m.attributes.get(name)
            need(a is not None and a.domain==domain and a.data_type=='INT' and len(a.data)==count,'原生结果缺少源标识')
            result.append([row.value-1 for row in a.data])
        completed=True
        return result
    finally:
        if obj.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},'无法退出原生编辑模式')
        for name in names:
            a=m.attributes.get(name)
            if a is not None:m.attributes.remove(a)
        if not completed:tools.mesh_select_mode=old_mode
        for o in context.selected_objects:o.select_set(False)
        for o in old_sel:o.select_set(True)
        layer.objects.active=old_active


def verify(m,original,oldmeta,oldattrs,starts,ids,degree,markers,limit):
    co,edges,faces,_,refs=original
    nc,ne,nf,_,nr=topology(m);meta=read_metadata(m)
    vertex_sources,face_sources=markers
    need(max(sizes(m)[:3])<=limit and len(m.loops)<=limit*4,'原生结果超出编辑上限')
    need(len(nc)==len(co)==len(vertex_sources) and set(vertex_sources)==set(range(len(co))),
         '原生改变点数量或点源标识不唯一')
    vm={src:i for i,src in enumerate(vertex_sources)}
    need(all(nc[i]==co[src] and meta[0][i]==oldmeta[0][src] for i,src in enumerate(vertex_sources)),
         '原生改变原始点坐标或标记')
    need(len(face_sources)==len(nf) and set(face_sources)==set(range(len(faces))),
         '存在未归属或丢失的源面')
    products=[[] for _ in faces]
    for j,i in enumerate(face_sources):products[i].append(j)
    maps={'POINT':vm,'EDGE':{},'FACE':{},'CORNER':{}};copies={k:[]for k in maps}
    old_index={frozenset(e):i for i,e in enumerate(edges)}
    emap={frozenset(vertex_sources[v] for v in e):i for i,e in enumerate(ne)}
    need(len(emap)==len(ne),'原生边重复')
    edge_sources=[None]*len(ne)
    for key,i in old_index.items():
        j=emap.get(key)
        need(j is not None and meta[1][j]==oldmeta[1][i],'原始边或标记改变')
        # Each old edge has exactly the same oriented incident source faces.
        need(Counter((face_sources[f],vertex_sources[a],vertex_sources[b]) for f,a,b in nr[j])==
             Counter(refs[i]),'原始边的源面邻接改变')
        maps['EDGE'][i]=j;edge_sources[j]=i
    seen_edges=set();split=[];selected=[];chosen=set(ids)
    for i,face in enumerate(faces):
        children=products[i];outer=tuple(face)
        if len(children)>1:
            need(i in chosen,'未选面被拆分')
            split.append(i)
        else:
            need(cycle(vertex_sources[v] for v in nf[children[0]])==cycle(outer),'未拆分面改变')
        outer_vertices=set(outer);boundary=Counter(directed(outer));segments=Counter();owners={}
        for j in children:
            ring=tuple(vertex_sources[v] for v in nf[j])
            need(set(ring)<=outer_vertices and meta[2][j]==oldmeta[2][i],'子面脱离源面或材质/着色改变')
            for a,b in directed(ring):
                segments[(a,b)]+=1
                owners.setdefault(frozenset((a,b)),[]).append(j)
            if i in chosen:selected.append(j)
            if i in maps['FACE']:copies['FACE'].append((i,j))
            else:maps['FACE'][i]=j
            source_corner={v:starts[i]+k for k,v in enumerate(outer)}
            for k,v in enumerate(ring):
                a=source_corner[v];b=m.polygons[j].loop_start+k
                if a in maps['CORNER']:copies['CORNER'].append((a,b))
                else:maps['CORNER'][a]=b
        boundary_keys={frozenset(e) for e in boundary}
        connections={j:set() for j in children};internal=0
        for pair,js in owners.items():
            a,b=tuple(pair)
            if pair in boundary_keys:
                need(len(js)==1 and segments[(a,b)]==boundary[(a,b)] and segments[(b,a)]==boundary[(b,a)],
                     '子面原始边界绕序改变')
            else:
                j=emap.get(pair)
                need(len(js)==2 and js[0]!=js[1] and segments[(a,b)]==segments[(b,a)]==1 and
                     pair not in old_index and j is not None and j not in seen_edges and
                     len(nr[j])==2 and all(face_sources[f]==i for f,_,_ in nr[j]),'内部对角边未在同源子面中成对')
                seen_edges.add(j);internal+=1
                connections[js[0]].add(js[1]);connections[js[1]].add(js[0])
        need(boundary_keys<=set(owners) and internal==len(children)-1,'原始面边界或子面拓扑不完整')
        reached={children[0]};todo=[children[0]]
        while todo:
            for k in connections[todo.pop()]-reached:reached.add(k);todo.append(k)
        need(len(reached)==len(children),'同源子面不连续')
    need(split,'没有面超过原生角度阈值，未写入')
    need(len(ne)-len(edges)==len(nf)-len(faces)==len(seen_edges) and
         seen_edges=={i for i,s in enumerate(edge_sources) if s is None},'原生新增边面数量或归属不符')
    need(len(maps['CORNER'])==sum(map(len,faces)) and len(maps['CORNER'])+len(copies['CORNER'])==len(m.loops),
         '原始面角映射不完整')
    need(sorted(selected)==[p.index for p in m.polygons if p.select],'原生面选区不符')
    # Blender's Edit Mode conversion can omit the optional, all-zero
    # material_index layer. Keep the original authored schema (and only
    # its observed default semantics); nondefault loss still fails closed.
    prior=oldattrs.get('material_index')
    if (prior is not None and m.attributes.get('material_index') is None and
            prior[:2]==('FACE','INT') and all(i==0 for i in prior[2]) and
            all(p.material_index==0 for p in m.polygons)):
        a=m.attributes.new('material_index','INT','FACE')
        need(a.name=='material_index' and a.domain=='FACE' and a.data_type=='INT' and
             len(a.data)==len(m.polygons),'无法恢复原始全零材质索引属性')
        a.data.foreach_set('value',[0]*len(a.data))
    try:_check_attrs(m,oldattrs,maps,copies)
    except ValueError as error:raise ValueError(str(error).replace('独立面挤出',LABEL))
    return dict(sourceFaces=ids,angle=degree,splitSourceFaces=split,faces=sorted(selected),edges=sorted(seen_edges),
                vertexSources=vertex_sources,edgeSources=edge_sources,sourceProducts=products)


def apply(obj,data,*,editable,selectable,limit):
    why=block(obj,editable=editable,selectable=selectable,limit=limit)
    if why:raise ValueError(why)
    m=obj.data
    need(type(data)is dict and set(data)=={'mode','ids','angle'} and data['mode']=='f','参数无效')
    ids,deg=data['ids'],data['angle']
    need(type(ids)is list and 1<=len(ids)<=len(m.polygons) and all(type(i)is int and 0<=i<len(m.polygons)for i in ids)
         and len(set(ids))==len(ids) and type(deg)in (int,float) and math.isfinite(deg) and 0<=deg<=180,
         '选择有效不重复的原始面及0–180°有限角度')
    ids=sorted(ids);original=topology(m);co,edges,faces,_,_=original
    extra=sum(len(faces[i])-3 for i in ids)
    need(extra>0,'选区没有可拆分的多边面，未写入')
    need(max(len(edges)+extra,len(faces)+extra)<=limit and len(m.loops)+2*extra<=limit*4,'可能超出原生编辑上限')
    need(bpy.data.user_map(subset={m}).get(m)=={obj},'网格非独占')
    oldmeta=read_metadata(m);oldattr=capture_attrs(m);oldroles=roles(m);oldmat=material_state(obj)
    starts=[p.loop_start for p in m.polygons]
    native_selected=tuple(bpy.context.selected_objects);native_active=bpy.context.view_layer.objects.active
    try:
        markers=invoke(obj,ids,deg,original)
        need(obj.data==m and tuple(bpy.context.selected_objects)==native_selected and
             bpy.context.view_layer.objects.active==native_active,'原生对象范围变化')
        receipt=verify(m,original,oldmeta,oldattr,starts,ids,deg,markers,limit)
        need(not has_hidden(m) and not m.has_custom_normals and material_state(obj)==oldmat,'原始材质或隐藏改变')
        return receipt
    finally:
        restore_roles(m,oldroles)
