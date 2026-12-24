"""MESH36: Blender face_make_planar on a single original isolated quad."""
from array import array
from math import isfinite,sqrt

import bpy
import bmesh


def need(x,msg):
    if not x:raise ValueError(msg)


def sub(a,b):
    return tuple(x-y for x,y in zip(a,b))


def dot(a,b):
    return sum(x*y for x,y in zip(a,b))


def cross(a,b):
    x,y,z=a;u,v,w=b
    return y*w-z*v,z*u-x*w,x*v-y*u


def norm(v):
    return sqrt(dot(v,v))


def local(x):
    return x.library is None and x.override_library is None and x.is_editable and not x.is_evaluated and not x.is_runtime_data and not x.is_missing


def topo(mesh):
    need((len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))==(4,4,1,4),
         "面平面化首版仅支持单个独立四边面（4点/4边/1面）")
    face=mesh.polygons[0]
    ids=tuple(face.vertices)
    edges=tuple(tuple(sorted(e.vertices)) for e in mesh.edges)
    need(len(ids)==4 and set(ids)==set(range(4)) and face.loop_start==0 and face.loop_total==4,
         "面平面化原始面索引异常")
    need(set(edges)=={tuple(sorted((v,ids[(i+1)%4])))for i,v in enumerate(ids)}
         and all(mesh.loops[i].vertex_index==v and 0<=mesh.loops[i].edge_index<4 and
                 edges[mesh.loops[i].edge_index]==tuple(sorted((v,ids[(i+1)%4]))) for i,v in enumerate(ids)),
         "面平面化原始边角索引异常")
    return edges,ids


def points(mesh):
    return tuple(tuple(float(x) for x in v.co)for v in mesh.vertices)


def metrics(coords,ids):
    need(all(isfinite(x) and abs(x)<=10000 for p in coords for x in p),"面平面化原始坐标超限")
    eps=max(1e-7,3e-7*max(abs(x)for p in coords for x in p),2e-6*max(max(col)-min(col)for col in zip(*coords)))
    ring=[coords[i]for i in ids]
    center=tuple(sum(v)/4 for v in zip(*ring))
    minedge=min(norm(sub(ring[(i+1)%4],ring[i]))for i in range(4))
    need(minedge>16*eps and all(norm(sub(a,b))>eps for i,a in enumerate(ring) for b in ring[:i]),"面平面化原始点重合或退化")
    fan=cross(sub(ring[2],ring[0]),sub(ring[3],ring[1]))
    length=norm(fan)
    need(length>eps*minedge,"面平面化原始面退化")
    n=tuple(v/length for v in fan)
    # Every other corner must be strictly on the inner side of the
    # projected edge. This forbids concave, crossed and reversed rings.
    for i,a in enumerate(ring):
        edge=sub(ring[(i+1)%4],a)
        need(all(dot(n,cross(edge,sub(p,a)))>eps*norm(edge)for j,p in enumerate(ring)if j not in (i,(i+1)%4)),
             "面平面化仅支持投影为严格凸四边面的原始面")
    deviation=max(abs(dot(n,sub(p,center))) for p in ring)
    return n,deviation,minedge,eps


def source(obj,*,editable,selectable,limit,preview=False):
    need(not preview,"预览帧不能进行面平面化")
    need(obj is not None and obj.type=='MESH' and obj.data is not None and obj.mode=='OBJECT' and
         bpy.context.mode=='OBJECT' and not obj.data.is_editmode,"面平面化需要原始网格")
    mesh=obj.data
    need(local(obj) and local(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select,
         "面平面化仅支持可见可选、独占的本地原始网格")
    need(not(obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or mesh.shape_keys or
             obj.modifiers or mesh.has_custom_normals),"面平面化暂不支持父级、约束、动画、形态键、修改器或自定义角法线")
    need(not any(getattr(mesh,'use_mirror_'+a,False)for a in ('x','y','z','topology')),
         "请关闭原生网格编辑对称后进行面平面化")
    tools=bpy.context.scene.tool_settings
    need(not (tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or tools.use_transform_correct_face_attributes),
         "请关闭原生自动合并和面属性纠正后进行面平面化")
    need(limit>=4,"面平面化超过编辑上限")
    edges,ids=topo(mesh)
    for name,domain,size in (('.hide_vert','POINT',4),('.hide_edge','EDGE',4),('.hide_poly','FACE',1)):
        a=mesh.attributes.get(name)
        need(a is None or (a.domain==domain and a.data_type=='BOOLEAN' and len(a.data)==size and not any(v.value for v in a.data)),
             "面平面化不支持隐藏网格元素")
    matrix=obj.matrix_world
    need(all(isfinite(v)and abs(v)<=10000 for row in matrix for v in row)and matrix.to_3x3().determinant()>1e-10,
         "面平面化要求有限正向可逆物体变换")
    coords=points(mesh)
    normal,deviation,shortest,eps=metrics(coords,ids)
    need(deviation>16*eps,"面已平面化或低于可分辨精度，不写入")
    need(deviation<=shortest/4,"面平面化首版不支持过度扭曲四边面")
    return coords,edges,ids,(normal,deviation,shortest,eps)


def planarize_faces_block(obj,*,editable,selectable,limit,preview=False):
    try:
        source(obj,editable=editable,selectable=selectable,limit=limit,preview=preview)
        return None
    except ValueError as e:return str(e)
    except (RuntimeError,TypeError,ReferenceError,IndexError,OverflowError):return "无法核验面平面化原始网格"


def native(obj,coords,edges,ids):
    context=bpy.context;scene=mesh=probe=None
    try:
        scene=bpy.data.scenes.new('Web Planarize Scratch')
        mesh=bpy.data.meshes.new('Web Planarize Scratch')
        mesh.from_pydata(coords,edges,[ids])
        need(not mesh.validate(verbose=False,clean_customdata=False),"面平面化隔离网格无效")
        mesh.update()
        need(topo(mesh)==(edges,ids) and points(mesh)==coords,"面平面化无法复现源索引")
        attr=mesh.attributes.new('Web Index','INT','POINT');attr.data.foreach_set('value',range(4))
        probe=bpy.data.objects.new('Web Planarize Scratch',mesh);scene.collection.objects.link(probe)
        layer=scene.view_layers[0];layer.objects.active=probe;probe.select_set(True,view_layer=layer)
        # The operator is local, but reproduce the actual authored pose in
        # the isolated scene for parity with the ordinary Blender command.
        probe.matrix_world=obj.matrix_world.copy();layer.update()
        need(all(abs(a-b)<=2e-6 for m1,m2 in zip(probe.matrix_world,obj.matrix_world)for a,b in zip(m1,m2)),
             "面平面化无法复现物体矩阵")
        scene.tool_settings.mesh_select_mode=(False,False,True)
        with context.temp_override(scene=scene,view_layer=layer,active_object=probe,object=probe):
            need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'},"无法进入隔离面编辑")
            try:
                bm=bmesh.from_edit_mesh(mesh);attr=bm.verts.layers.int.get('Web Index')
                need(attr is not None and [v[attr]for v in bm.verts]==list(range(4)),"面平面化隔离索引改变")
                for group in (bm.verts,bm.edges,bm.faces):
                    for element in group:element.select=True
                bm.select_flush_mode();bm.select_history.clear()
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                with context.temp_override(edit_object=probe):
                    need(bpy.ops.mesh.face_make_planar.poll(),"Blender 无法执行原生面平面化")
                    need(bpy.ops.mesh.face_make_planar('EXEC_DEFAULT',factor=1.,repeat=1)=={'FINISHED'},
                         "Blender 未完成原生面平面化")
            finally:
                if probe.mode=='EDIT':need(bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'},"无法退出隔离面编辑")
        proof=mesh.attributes.get('Web Index')
        need(proof is not None and [x.value for x in proof.data]==list(range(4))and topo(mesh)==(edges,ids)
             and mesh.polygons[0].select,"原生面平面化改变索引、拓扑或选区")
        return points(mesh)
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scene is not None:bpy.data.scenes.remove(scene)


def apply_planarize_faces(obj,data,*,editable,selectable,limit):
    need(type(data)is dict and set(data)=={'mode','ids'} and data['mode']=='f' and type(data['ids']) is list
         and len(data['ids'])==1 and type(data['ids'][0])is int and data['ids'][0]==0,"面平面化需要原始独立面的完整面选择")
    coords,edges,ids,before=source(obj,editable=editable,selectable=selectable,limit=limit)
    after=native(obj,coords,edges,ids)
    normal,deviation,shortest,eps=before
    new_normal,new_deviation,_,new_eps=metrics(after,ids)
    need(dot(normal,new_normal)>1-1e-5 and new_deviation<=max(eps,new_eps) and new_deviation<deviation/16,
         "Blender 原生面平面化实际平面或方向核验失败")
    d=[sub(b,a)for a,b in zip(coords,after)]
    need(all(norm(v)<=deviation+eps*4 and norm(cross(v,normal))<=eps*4 for v in d)
         and sum(norm(v)>eps for v in d)==4,
         "Blender 原生面平面化移动幅度或方向核验失败")
    obj.data.vertices.foreach_set('co',array('f',(v for p in after for v in p)))
    obj.data.update()
    return {'ids':[0],'movedCount':4,'deviationBefore':deviation,'deviationAfter':new_deviation}
