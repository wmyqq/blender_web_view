"""CORE-16: native OBJECT Shade Smooth/Flat; conservative single mesh gate.

Only sharp_face is permitted to change. Blender's object shade operator can
remove a native Smooth-by-Angle Nodes modifier: this card refuses all stacks.
No BMesh, edit-mode switch, hand-written face flags, or arbitrary selection.
"""
import math
import bpy

MAX_ATTR_CELLS=1_000_000
TYPES={'BOOLEAN':('value',1),'INT':('value',1),'INT8':('value',1),'FLOAT':('value',1),
       'FLOAT_VECTOR':('vector',3),'FLOAT2':('vector',2),'FLOAT_COLOR':('color',4),
       'BYTE_COLOR':('color_srgb',4),'INT32_2D':('value',2)}
SHARED_53={'.uv_select_vert':('CORNER','BOOLEAN'),'.uv_select_edge':('CORNER','BOOLEAN'),'.uv_select_face':('FACE','BOOLEAN')}
SCHEMA={'sharp_face':('FACE','BOOLEAN'),'sharp_edge':('EDGE','BOOLEAN'),
        'crease_edge':('EDGE','FLOAT'),'crease_vert':('POINT','FLOAT'),
        'bevel_weight_edge':('EDGE','FLOAT'),'bevel_weight_vert':('POINT','FLOAT'),
        'material_index':('FACE','INT'),'.select_vert':('POINT','BOOLEAN'),
        '.select_edge':('EDGE','BOOLEAN'),'.select_poly':('FACE','BOOLEAN'),
        '.hide_vert':('POINT','BOOLEAN'),'.hide_edge':('EDGE','BOOLEAN'),'.hide_poly':('FACE','BOOLEAN')}


def need(ok,msg):
    if not ok:raise ValueError(msg)


def local_id(i):
    return (i is not None and i.library is None and i.override_library is None and i.is_editable
            and not i.is_evaluated and not i.is_runtime_data and not i.is_missing)


def request(ob,data):
    need(isinstance(data,dict)and set(data)=={'mode','selected','smooth','keepSharpEdges'} and
         data['mode']=='OBJECT' and type(data['selected']) is list and data['selected']==[ob.name] and
         type(data['smooth'])is bool and data['keepSharpEdges']is True,
         '物体着色仅支持单个活动网格和保留锐边的明确操作')
    return data['smooth']


def capture_attributes(mesh):
    """Exact typed non-topological witness, including authored UV select bits."""
    version=bpy.app.version
    need(version in ((4,3,2),(5,3,1)),'物体着色尚未核验此 Blender 版本')
    domains={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    schema=dict(SCHEMA);schema['uv_seam' if version==(5,3,1)else '.uv_seam']=('EDGE','BOOLEAN')
    wrong_seam='.uv_seam'if version==(5,3,1)else'uv_seam'
    need(mesh.attributes.get(wrong_seam)is None,'接缝属性名称与当前原生版本不符')
    if version==(5,3,1):
        present=set(SHARED_53)&{a.name for a in mesh.attributes}
        need(present in (set(),set(SHARED_53))and(not present or bool(mesh.uv_layers)),
             '共享 UV 选择属性必须完整且属于现有 UV 图层')
        schema.update(SHARED_53)
    for layer in mesh.uv_layers:
        schema[layer.name]=('CORNER','FLOAT2')
        for prefix in ('.pn.','.vs.','.es.'):
            schema[prefix+layer.name]=('CORNER','BOOLEAN')
    records={};cells=0
    for attr in mesh.attributes:
        domain,kind=attr.domain,attr.data_type
        need(attr.name not in records and domain in domains and kind in TYPES and len(attr.data)==domains[domain],
             '物体着色暂不支持异常或其他类型的网格属性')
        need(attr.name not in schema or schema[attr.name]==(domain,kind),'网格属性类型或域不符：'+attr.name)
        field,width=TYPES[kind];cells+=len(attr.data)*width
        need(cells<=MAX_ATTR_CELLS,'物体着色属性核验超过上限')
        values=[]
        for item in attr.data:
            raw=getattr(item,field);value=raw if width==1 else tuple(raw)
            scalars=(value,)if width==1 else value
            need(len(scalars)==width and all(type(v)in (bool,int,float)and math.isfinite(v)for v in scalars),
                 '网格属性包含非有限或异常值')
            values.append(value)
        records[attr.name]=(domain,kind,tuple(values))
    for layer in mesh.uv_layers:need(layer.name in records,'UV 图层缺少原生角点属性')
    for name,values in (('sharp_face',tuple(not p.use_smooth for p in mesh.polygons)),
                        ('sharp_edge',tuple(bool(e.use_edge_sharp)for e in mesh.edges)),
                        ('uv_seam'if version==(5,3,1)else'.uv_seam',tuple(bool(e.use_seam)for e in mesh.edges))):
        attr=records.get(name)
        need(values==(attr[2]if attr else (False,)*len(values)),name+' 属性与原生标记不一致')
    return records


def roles(mesh):
    active=mesh.attributes.active;colors=mesh.color_attributes
    color=colors.active_color;ri=colors.render_color_index
    return (active.name if active else None,
            (color.name if color else None,colors[ri].name if 0<=ri<len(colors)else None,colors.default_color_name),
            (mesh.uv_layers.active_index,tuple((u.name,u.active_render,u.active_clone)for u in mesh.uv_layers)))


def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])


def planar_geometry(mesh):
    """Ensure all-flat native polygon normals match the existing triangle-only display."""
    coords=tuple(tuple(v.co)for v in mesh.vertices)
    need(coords and all(math.isfinite(x)for row in coords for x in row),'物体着色需要有限坐标')
    normals=[];epsilons=[]
    for p in mesh.polygons:
        ids=tuple(p.vertices);need(len(ids)>=3 and len(ids)==len(set(ids)),'物体着色不支持退化面')
        vs=tuple(coords[i]for i in ids);base=vs[0]
        span=max(max(v[i]for v in vs)-min(v[i]for v in vs)for i in range(3))
        eps=max(1e-7,span*2e-6,max(abs(x)for v in vs for x in v)*3e-7)
        n=tuple(p.normal);n2=dot(n,n)
        need(all(math.isfinite(x)for x in n)and abs(n2-1)<=2e-5 and math.isfinite(p.area)and p.area>eps*eps,
             '物体着色不支持退化面')
        need(all(abs(dot(sub(v,base),n))<=eps for v in vs),'物体着色首版仅支持平面多边形')
        normals.append(n);epsilons.append(eps)
    mesh.calc_loop_triangles()
    need(len(mesh.loop_triangles)==sum(len(p.vertices)-2 for p in mesh.polygons),'物体着色三角化结构异常')
    for tri in mesh.loop_triangles:
        a,b,c=(coords[i]for i in tri.vertices);n=cross(sub(b,a),sub(c,a));n2=dot(n,n);i=tri.polygon_index
        need(n2>epsilons[i]**4 and dot(n,normals[i])>=math.sqrt(n2)*(1-2e-6),
             '物体着色不支持退化或非一致平面的三角化')


def selection(layer):
    return (layer.objects.active,tuple((o,bool(o.select_get(view_layer=layer)))for o in layer.objects))


def capture(ob):
    mesh=ob.data
    attrs=capture_attributes(mesh);role=roles(mesh)
    need(role[0]!='sharp_face','活动属性是面锐利标记，首版不改变其身份')
    topology=(tuple((tuple(v.co),bool(v.select),bool(v.hide),tuple((g.group,g.weight)for g in v.groups))for v in mesh.vertices),
              tuple((tuple(e.vertices),bool(e.select),bool(e.hide),bool(e.use_seam),bool(e.use_edge_sharp))for e in mesh.edges),
              tuple((tuple(p.vertices),p.loop_start,p.loop_total,p.material_index,bool(p.select),bool(p.hide))for p in mesh.polygons),
              tuple((l.vertex_index,l.edge_index)for l in mesh.loops))
    mats=tuple((s.link,s.material)for s in ob.material_slots)
    need(len(mats)==len(mesh.materials)and len(mats)<=128 and all(s[0]=='DATA'and s[1]==m and(m is None or local_id(m))for s,m in zip(mats,mesh.materials)),
         '物体着色首版仅支持本地数据材质槽')
    need((ob.active_material_index==0 if not mats else 0<=ob.active_material_index<len(mats))and
         all(0<=p.material_index<(len(mats)or 1)for p in mesh.polygons),'原生材质索引异常')
    return (mesh,tuple(tuple(x)for x in ob.matrix_world),tuple(ob.users_collection),
            tuple((g.name,g.lock_weight)for g in ob.vertex_groups),topology,mats,ob.active_material_index,role,attrs)


def preflight(ob,*,editable,selectable,limit,preview=False):
    need(not preview and bpy.app.version in ((4,3,2),(5,3,1)),'物体着色仅支持已核验 Blender 版本的存档帧')
    layer=bpy.context.view_layer;scene=bpy.context.scene
    need(ob.type=='MESH'and ob.mode=='OBJECT'and editable(ob)and local_id(ob)and local_id(ob.data)and
         ob.data.users==1 and not ob.data.shape_keys and selectable and ob.visible_get()and not ob.hide_select and
         layer.objects.get(ob.name)==ob,'物体着色仅支持可见、可选的独立本地网格')
    mesh=ob.data
    need(not mesh.has_custom_normals and mesh.attributes.get('custom_normal')is None,'物体着色首版不支持自定义法线')
    need(not ob.modifiers and not ob.parent and not ob.children and not ob.constraints and not ob.animation_data and
         not getattr(mesh,'animation_data',None) and not ob.rigid_body and not ob.particle_systems and
         len(ob.users_collection)==1 and all(local_id(c)for c in ob.users_collection)and tuple(ob.users_scene)==(scene,),
         '物体着色首版不支持修改器、父子层级、动画、约束或跨场景对象')
    need(not(bpy.data.user_map(subset={ob}).get(ob,set())-{scene,*ob.users_collection}),
         '物体着色首版不支持被其他数据引用的对象')
    need(max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))<=limit and 0<len(mesh.polygons)and len(mesh.loops)<=limit*4,
         '物体着色不支持空表面或超出编辑上限的网格')
    need(not any(x.hide for seq in(mesh.vertices,mesh.edges,mesh.polygons)for x in seq),'物体着色不支持隐藏网格元素')
    need(all(math.isfinite(x)for row in ob.matrix_world for x in row)and abs(ob.matrix_world.determinant())>1e-12,
         '物体着色不支持非有限或退化对象变换')
    planar_geometry(mesh)
    return capture(ob)


def object_shading_state(ob,*,editable,selectable,limit,preview=False):
    try:
        preflight(ob,editable=editable,selectable=selectable,limit=limit,preview=preview)
        count=len(ob.data.polygons);smooth=sum(p.use_smooth for p in ob.data.polygons)
        return None,smooth,count
    except (ValueError,RuntimeError,AttributeError,TypeError,OverflowError,IndexError,KeyError,ReferenceError)as e:
        return str(e)[:180],None,None


def verify(ob,before,smooth):
    after=capture(ob)
    need(after[:-1]==before[:-1],'物体着色改变了原始拓扑、选择、数据、材质或属性角色，未保存')
    old=before[-1];actual=after[-1];expected={k:v for k,v in old.items()if k!='sharp_face'}
    if not smooth:expected['sharp_face']=('FACE','BOOLEAN',(True,)*len(ob.data.polygons))
    need(actual==expected and all(p.use_smooth==smooth for p in ob.data.polygons)and not ob.data.has_custom_normals,
         '物体着色改变了无关网格属性或原生着色标记异常，未保存')


def apply_object_shading(ob,data,*,editable,selectable,limit):
    wanted=request(ob,data);before=preflight(ob,editable=editable,selectable=selectable,limit=limit)
    smooth_before=sum(p.use_smooth for p in ob.data.polygons);count=len(ob.data.polygons)
    need(smooth_before!=(count if wanted else 0),'物体着色没有变化，未写入')
    layer=bpy.context.view_layer;saved=selection(layer)
    try:
        for other,selected in saved[1]:
            if selected!=(other==ob):other.select_set(other==ob,view_layer=layer)
        layer.objects.active=ob
        need(layer.objects.active==ob and [o for o in layer.objects if o.select_get(view_layer=layer)]==[ob],
             '无法隔离原生对象选择，未写入')
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
            operator=bpy.ops.object.shade_smooth if wanted else bpy.ops.object.shade_flat
            need(operator.poll()and operator('EXEC_DEFAULT',keep_sharp_edges=True)=={'FINISHED'},
                 'Blender 未完成原生物体着色')
    finally:
        for other,selected in saved[1]:
            if bool(other.select_get(view_layer=layer))!=selected:other.select_set(selected,view_layer=layer)
        layer.objects.active=saved[0]
    need(selection(layer)==saved,'物体着色未恢复原生对象选择，未保存')
    layer.update();need(selection(layer)==saved,'物体着色更新后原生对象选择异常，未保存')
    verify(ob,before,wanted)
    need(not ob.modifiers,'物体着色意外改变了修改器，未保存')
    return {'kind':'OBJECT_SHADING','object':ob.name,'smooth':wanted,'keepSharpEdges':True,'faceCount':count,
            'smoothBefore':smooth_before,'smoothAfter':count if wanted else 0}
