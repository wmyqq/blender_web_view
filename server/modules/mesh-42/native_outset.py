"""Native Blender Outset, restricted to a certified rectangular 3x3 patch."""
import bpy
import bmesh
import math
from collections import Counter
from mathutils import Vector

BASE={'position','.edge_verts','.corner_vert','.corner_edge','.select_vert','.select_edge','.select_poly',
      '.hide_vert','.hide_edge','.hide_poly','.uv_seam','sharp_edge','sharp_face','material_index'}

def need(ok,msg):
    if not ok:raise ValueError(msg)

# 5.3.1 only: typed schema, based on the already measured MESH32 UV
# conversion. Source may have no shared flags or a complete all-false trio.
# Outset has no defined copy proof for authored shared selections on new strips.
BASE_53={'position':('POINT','FLOAT_VECTOR'),'.edge_verts':('EDGE','INT32_2D'),
         '.corner_vert':('CORNER','INT'),'.corner_edge':('CORNER','INT'),
         '.select_vert':('POINT','BOOLEAN'),'.select_edge':('EDGE','BOOLEAN'),
         '.select_poly':('FACE','BOOLEAN'),'.hide_vert':('POINT','BOOLEAN'),
         '.hide_edge':('EDGE','BOOLEAN'),'.hide_poly':('FACE','BOOLEAN'),
         'uv_seam':('EDGE','BOOLEAN'),'sharp_edge':('EDGE','BOOLEAN'),
         'sharp_face':('FACE','BOOLEAN'),'material_index':('FACE','INT')}
SHARED_53={'.uv_select_vert':('CORNER','BOOLEAN'),'.uv_select_edge':('CORNER','BOOLEAN'),
           '.uv_select_face':('FACE','BOOLEAN')}

def schema_53(mesh,*,after=False):
    names={u.name for u in mesh.uv_layers}
    need(len(names)<=2 and not names & (set(BASE_53)|set(SHARED_53)|{'.uv_seam'}),
         '外插 UV 图层名称或数量异常')
    domains={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),
             'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    allowed=BASE_53|SHARED_53|{name:('CORNER','FLOAT2')for name in names}
    present={a.name for a in mesh.attributes}
    shared=present&set(SHARED_53)
    need(shared in (set(),set(SHARED_53)) and (not shared or bool(names)),
         '外插不支持部分或无 UV 的原生共享选择属性')
    if after:
        need(shared==(set(SHARED_53)if names else set()),
             '原生外插意外改变共享 UV 选择属性结构')
    need(names<=present,'外插原始 UV 数据缺失')
    for a in mesh.attributes:
        need(allowed.get(a.name)==(a.domain,a.data_type) and len(a.data)==domains[a.domain],
             '外插原生属性异常或包含不支持的自定义属性：'+a.name)
        if a.name in SHARED_53:
            need(all(row.value is False for row in a.data),
                 '外插不支持非空共享 UV 选择，未写入')
        if a.name in ('.hide_vert','.hide_edge','.hide_poly'):
            need(not any(row.value for row in a.data),'外插不支持隐藏元素')
        if a.name=='uv_seam':
            need(all(row.value==e.use_seam for row,e in zip(a.data,mesh.edges)),
                 '外插原生 UV 接缝属性与边标记不符')

def uv_rows(mesh,name):
    if bpy.app.version==(5,3,1):
        return tuple(tuple(item.vector)for item in mesh.attributes[name].data)
    return tuple(tuple(item.uv)for item in mesh.uv_layers[name].data)

def cycle(seq):
    f=tuple(seq);return min(f[i:]+f[:i] for i in range(len(f)))

def edges_of(f):
    return [frozenset((a,f[(i+1)%len(f)])) for i,a in enumerate(f)]

def coordinates(obj,editable,selectable,limit):
    mesh=obj.data
    need(editable(obj) and selectable and obj.visible_get() and not obj.hide_select and obj.mode=='OBJECT' and
         bpy.context.mode=='OBJECT' and not obj.modifiers and not obj.parent and not obj.constraints and
         not obj.animation_data and not mesh.animation_data and not obj.vertex_groups and not mesh.skin_vertices and
         not mesh.has_custom_normals and not any(getattr(mesh,'use_mirror_'+a) for a in ('x','y','z','topology')),
         '外插只支持可写的原始网格，无修改器或自定义法线/顶点组/对称')
    matrix=obj.matrix_world;det=matrix.to_3x3().determinant()
    need(all(math.isfinite(x)for row in matrix for x in row) and math.isfinite(det) and det>1e-10,
         '外插需要可逆有限非镜像物体矩阵')
    tool=bpy.context.scene.tool_settings
    need(not tool.use_mesh_automerge and not tool.use_mesh_automerge_and_split,'外插要求关闭自动合并')
    need(len(mesh.vertices)==16 and len(mesh.edges)==24 and len(mesh.polygons)==9 and len(mesh.loops)==36 and limit>=32,
         '外插首版仅支持完整3×3矩形四边面网格')
    need(not any(v.hide for v in mesh.vertices) and not any(e.hide for e in mesh.edges) and not any(p.hide for p in mesh.polygons),
         '外插首版不支持隐藏元素')
    if bpy.app.version==(5,3,1):
        schema_53(mesh)
    else:
        need(len(mesh.uv_layers)<=2 and all(a.name in BASE|{u.name for u in mesh.uv_layers} for a in mesh.attributes),
             '外插首版仅支持普通UV和原生边标记，不支持其他网格属性或UV固定点')
    need(all(s.link=='DATA' for s in obj.material_slots) and all(0<=p.material_index<max(1,len(mesh.materials)) for p in mesh.polygons),
         '外插原始材质槽无效')
    points=[v.co.copy() for v in mesh.vertices]
    need(all(math.isfinite(c) and abs(c)<=10000 for p in points for c in p),'外插原始坐标无效')
    eps=max(1e-7,max(abs(x)for p in points for x in p)*3e-7,max((p-points[0]).length for p in points)*2e-6)
    need(all((p-q).length>eps*32 for i,p in enumerate(points) for q in points[i+1:]),'外插点过近')
    faces=[tuple(p.vertices) for p in mesh.polygons]
    need(all(len(f)==4 and len(set(f))==4 for f in faces),'外插只支持四边面')
    refs=Counter(e for f in faces for e in edges_of(f));edges=[frozenset(e.vertices) for e in mesh.edges]
    need(len(refs)==24 and set(edges)==set(refs) and all(n in (1,2)for n in refs.values()),'外插原始网格拓扑无效')
    centers=[i for i,f in enumerate(faces) if all(refs[e]==2 for e in edges_of(f)) and
             all(sum(v in e for e in edges)==4 for v in f)]
    need(len(centers)==1,'外插需要唯一中心四边面')
    center=centers[0];c=faces[center];origin=points[c[0]];u=(points[c[1]]-origin).normalized();v=(points[c[-1]]-origin).normalized();n=u.cross(v)
    need(abs(u.dot(v))<2e-6 and n.length>.999999,'外插首版要求矩形直角网格')
    xy=[((p-origin).dot(u),(p-origin).dot(v)) for p in points]
    need(all(abs((p-origin).dot(n))<=eps for p in points),'外插网格必须共面')
    def bins(col):
        values=[]
        for x in sorted(p[col] for p in xy):
            if not values or abs(values[-1]-x)>eps:values.append(x)
        need(len(values)==4 and all(b-a>eps*64 for a,b in zip(values,values[1:])),'外插需要4×4直角点阵')
        return values
    xs,ys=bins(0),bins(1);grid={}
    for i,(x,y)in enumerate(xy):
        key=(min(range(4),key=lambda j:abs(xs[j]-x)),min(range(4),key=lambda j:abs(ys[j]-y)))
        need(key not in grid and abs(xs[key[0]]-x)<=eps and abs(ys[key[1]]-y)<=eps,'外插需要完整矩形点阵')
        grid[key]=i
    expected=[cycle([grid[(x,y)],grid[(x+1,y)],grid[(x+1,y+1)],grid[(x,y+1)]]) for y in range(3) for x in range(3)]
    need(set(map(cycle,faces))==set(expected) and cycle(c)==expected[4],'外插面布线或绕向不符完整矩形网格')
    # UVs are verified through genuine per-face affine maps (including seam islands).
    uv_maps={}
    uv={layer.name:uv_rows(mesh,layer.name)for layer in mesh.uv_layers}
    for p,f in zip(mesh.polygons,faces):
        maps={}
        for layer in mesh.uv_layers:
            vals=[uv[layer.name][p.loop_start+i]for i in range(4)]
            a,b,d=[xy[f[i]] for i in (0,1,3)]
            dx=(b[0]-a[0],b[1]-a[1]);dy=(d[0]-a[0],d[1]-a[1]);det=dx[0]*dy[1]-dx[1]*dy[0]
            need(abs(det)>eps*eps and all(math.isfinite(x) for row in vals for x in row),'外插 UV 无效')
            maps[layer.name]=(a,dx,dy,det,vals[0],vals[1],vals[3])
            wanted=uv_at(maps[layer.name],xy[f[2]])
            need(near_uv(wanted,vals[2]),'外插首版只支持仿射四边面UV')
        uv_maps[p.index]=maps
    max_t=min(b-a for values in (xs,ys) for a,b in zip(values,values[1:]))/4
    return points,faces,edges,center,origin,u,v,xy,eps,max_t,uv_maps

def uv_at(data,p):
    a,dx,dy,det,a_uv,b_uv,d_uv=data
    x,y=p[0]-a[0],p[1]-a[1]
    s=(x*dy[1]-y*dy[0])/det;t=(dx[0]*y-dx[1]*x)/det
    return tuple(a_uv[i]+s*(b_uv[i]-a_uv[i])+t*(d_uv[i]-a_uv[i]) for i in (0,1))

def near_uv(a,b):
    return all(abs(x-y)<=max(2e-5,abs(x)*3e-6) for x,y in zip(a,b))

def outset_block(obj,*,editable,selectable,limit,preview=False):
    if preview:return '预览帧不能外插原始网格'
    try:coordinates(obj,editable,selectable,limit)
    except (ValueError,RuntimeError,AttributeError,IndexError) as error:return str(error) if isinstance(error,ValueError) else '无法核验原始外插网格'
    return None

def native(obj,center,t,even,outer):
    ctx=bpy.context;lay=ctx.view_layer;tools=ctx.scene.tool_settings;old=tuple(ctx.selected_objects);active=lay.objects.active;old_mode=tuple(tools.mesh_select_mode)
    success=False
    try:
        for o in old:o.select_set(False)
        obj.select_set(True);lay.objects.active=obj;tools.mesh_select_mode=(False,False,True)
        need(bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and tuple(ctx.objects_in_mode)==(obj,),'无法隔离外插网格')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(obj.data);bm.faces.ensure_lookup_table();bm.faces[center].select_set(True);bm.select_flush_mode()
        need(bpy.ops.mesh.inset(thickness=t,depth=0,use_outset=True,use_even_offset=even,use_relative_offset=False,
             use_select_inset=outer,use_boundary=False,use_edge_rail=False,use_individual=False,use_interpolate=True)=={'FINISHED'},
             '原生 Blender 未完成外插')
        success=True
    finally:
        if obj.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
        if not success:tools.mesh_select_mode=old_mode
        for o in ctx.selected_objects:o.select_set(False)
        for o in old:o.select_set(True)
        lay.objects.active=active

def area(poly):
    return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(poly,poly[1:]+poly[:1]))*.5

def no_overlap(a,b,eps):
    for p in (a,b):
        for start,end in zip(p,p[1:]+p[:1]):
            dx=end[0]-start[0];dy=end[1]-start[1];length=math.hypot(dx,dy)
            al=[(x*dy-y*dx)/length for x,y in a];bl=[(x*dy-y*dx)/length for x,y in b]
            if max(al)<=min(bl)+eps or max(bl)<=min(al)+eps:return True
    return False

def apply_outset(obj,data,*,editable,selectable,limit):
    pts,faces,edges,center,origin,u,v,xy,eps,max_t,uv_maps=coordinates(obj,editable,selectable,limit)
    need(type(data)is dict and set(data)=={'mode','ids','thickness','even','selectOuter'} and data['mode']=='f' and
         type(data['ids'])is list and len(data['ids'])==1 and type(data['ids'][0])is int and data['ids'][0]==center,
         '外插需要仅选中中心四边面')
    t,even,outer=data['thickness'],data['even'],data['selectOuter']
    need(type(t) in (float,int) and math.isfinite(t) and eps*16<t<=max_t and type(even)is bool and type(outer)is bool,
         '外插厚度超限，必须正值且不超过最短网格边的1/4')
    c=faces[center];d=t if even else t/math.sqrt(2)
    # Analytic certificate only; native Inset performs all geometry writes.
    new={a:16+i for i,a in enumerate(c)};expected_pts=list(pts)
    for a,(sx,sy) in zip(c,[(-1,-1),(1,-1),(1,1),(-1,1)]):
        expected_pts.append(pts[a]+u*(d*sx)+v*(d*sy))
    mesh=obj.data
    old_meta=[(p.material_index,p.use_smooth)for p in mesh.polygons]
    old_edge={frozenset(e.vertices):(e.use_seam,e.use_edge_sharp)for e in mesh.edges}
    old_schema={a.name:(a.domain,a.data_type)for a in mesh.attributes if not a.name.startswith('.select_')}
    source_uv={layer.name:uv_rows(mesh,layer.name)for layer in mesh.uv_layers}
    old_uv={(p.index,name,a):rows[p.loop_start+k]for p in mesh.polygons
            for name,rows in source_uv.items()for k,a in enumerate(tuple(p.vertices))}
    old_materials=tuple(mesh.materials);roles=tuple((l.name,l.active_render,l.active_clone)for l in mesh.uv_layers);active=mesh.uv_layers.active_index
    exp_faces={cycle(f if i==center else [new.get(a,a)for a in f]):(i,False)for i,f in enumerate(faces)}
    neighbor_edges=edges_of(c)
    strips={}
    for i,(a,b) in enumerate(zip(c,c[1:]+c[:1])):
        face=next(j for j,f in enumerate(faces) if j!=center and neighbor_edges[i] in edges_of(f))
        key=cycle([new[a],new[b],b,a]);exp_faces[key]=(face,True);strips[key]=face
    exp_edges={}
    for e,mark in old_edge.items():
        if e in neighbor_edges:
            exp_edges[e]=mark;exp_edges[frozenset(new[a]for a in e)]=mark
        else:exp_edges[frozenset(new.get(a,a)for a in e)]=mark
    for a in c:exp_edges[frozenset((a,new[a]))]=(False,False)
    need(len(exp_faces)==13 and len(exp_edges)==32,'外插证据拓扑无效')
    native(obj,center,t,even,outer)
    need(len(mesh.vertices)==20 and len(mesh.edges)==32 and len(mesh.polygons)==13 and len(mesh.loops)==52,
         '原生外插点边面数量不符')
    mapping={}
    for p in mesh.vertices:
        hits=[i for i,q in enumerate(expected_pts) if (p.co-q).length<=eps and (i>=16 or tuple(p.co)==tuple(q))]
        need(len(hits)==1 and hits[0] not in mapping.values(),'原生外插未保留原中心/外边界坐标或新环偏移不符')
        mapping[p.index]=hits[0]
    need(tuple(mesh.materials)==old_materials and tuple((l.name,l.active_render,l.active_clone)for l in mesh.uv_layers)==roles and
         mesh.uv_layers.active_index==active,'原生外插改变材质或UV角色')
    schema={a.name:(a.domain,a.data_type)for a in mesh.attributes if not a.name.startswith('.select_')}
    need(all(schema.get(name)==kind for name,kind in old_schema.items()),
         '原生外插丢失或新增意外的网格属性')
    if bpy.app.version==(5,3,1):
        schema_53(mesh,after=True)
    else:
        need(set(schema)<=BASE|{l.name for l in mesh.uv_layers},'原生外插丢失或新增意外的网格属性')
    final_uv={layer.name:uv_rows(mesh,layer.name)for layer in mesh.uv_layers}
    used=set();polys=[];selected=[];ring_faces=[];center_face=None
    for p in mesh.polygons:
        logical=tuple(mapping[a]for a in p.vertices);key=cycle(logical)
        need(key in exp_faces and key not in used,'原生外插面连接/绕向不符')
        used.add(key);source,strip=exp_faces[key]
        need((p.material_index,p.use_smooth)==old_meta[source],'原生外插面材质/着色继承不符')
        if strip:ring_faces.append(p.index)
        elif source==center:center_face=p.index
        if p.select:selected.append(p.index)
        plane_xy=[]
        for i,a in enumerate(p.vertices):
            pos=mesh.vertices[a].co-origin;xy1=(pos.dot(u),pos.dot(v));plane_xy.append(xy1)
            for name,want in uv_maps[source].items():
                actual=final_uv[name][p.loop_start+i]
                need(near_uv(uv_at(want,xy1),actual),'原生外插源面或邻面UV插值不符')
                logical_id=logical[i]
                if not strip and logical_id<16:
                    need(tuple(actual)==old_uv[(source,name,logical_id)],'原生外插改变了保留原始UV角点')
        need(area(plane_xy)>eps*eps and all((b[0]-a[0])*(cc[1]-b[1])-(b[1]-a[1])*(cc[0]-b[0])>eps*eps
                for a,b,cc in zip(plane_xy,plane_xy[1:]+plane_xy[:1],plane_xy[2:]+plane_xy[:2])),
             '原生外插产生非凸或退化面')
        need(all(no_overlap(plane_xy,q,eps)for q in polys),'原生外插存在面重叠')
        polys.append(plane_xy)
    need(used==set(exp_faces) and abs(sum(area(q)for q in polys)-sum(area([xy[a]for a in f])for f in faces))<=eps*128,
         '原生外插改变了原 patch 面积')
    ring_edges=[];edge_seen=set()
    for e in mesh.edges:
        logical=frozenset(mapping[a]for a in e.vertices)
        need(logical in exp_edges and logical not in edge_seen and (e.use_seam,e.use_edge_sharp)==exp_edges[logical],'原生外插边拓扑或边标记继承不符')
        edge_seen.add(logical)
        if min(logical)>=16:ring_edges.append(e.index)
    need(edge_seen==set(exp_edges) and not any(v.hide for v in mesh.vertices) and not any(e.hide for e in mesh.edges) and
         not any(f.hide for f in mesh.polygons),'原生外插边集合或可见性不符')
    need(set(selected)==(set(ring_faces)if outer else {center_face}) and len(ring_edges)==4 and len(ring_faces)==4,'原生外插选区异常')
    wanted_faces=[mesh.polygons[i]for i in selected]
    wanted_verts={x for p in wanted_faces for x in p.vertices}
    wanted_edges={e for p in wanted_faces for e in edges_of(tuple(p.vertices))}
    need({v.index for v in mesh.vertices if v.select}==wanted_verts and
         {frozenset(e.vertices)for e in mesh.edges if e.select}==wanted_edges and
         tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True),
         '原生外插点边选区异常')
    return {'sourceFace':center,'thickness':t,'even':even,'selectOuter':outer,'center':center_face,
            'vertices':sorted(i for i,k in mapping.items() if k>=16),'edges':sorted(ring_edges),'ringFaces':sorted(ring_faces),'faces':sorted(selected)}
