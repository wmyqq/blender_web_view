"""Blender-native Select by Trait queries, on disposable original-mesh copies."""
import bpy
import bmesh
from math import isfinite
from struct import pack

from proportional_move import original_topology, packed_rows
from edit_cursor_snap import raw_selection
from individual_extrude import local_id

KIND='NON_MANIFOLD'


def need(ok,message):
    if not ok:raise ValueError(message)


def valid_ids(ids,size,hidden,limit,allow_hidden=False):
    return (type(ids) is list and len(ids)<=limit and
            all(type(i) is int and 0<=i<size and (allow_hidden or not hidden[i]) for i in ids) and
            len(set(ids))==len(ids))


def visible_ids(ids,size,hidden,limit):
    """Validate an incoming selection list and drop hidden references."""
    need(valid_ids(ids,size,hidden,limit,allow_hidden=True), "原生特征选择的种子或活动历史已失效")
    return [i for i in ids if not hidden[i]]


def same_cycle(a,b):
    if len(a)!=len(b) or not a:return False
    try:i=b.index(a[0])
    except ValueError:return False
    return a==b[i:]+b[:i]


def native_select_nonmanifold(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False)


def native_select_loose(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=True)


def native_select_interior(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,interior=True)


def native_select_by_sides(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,sides=True)


def native_select_similar_length(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_length=True)


def native_select_similar_area(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_area=True)


def native_select_similar_direction(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_direction=True)


def native_select_similar_edge_faces(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_faces=True)


def native_select_similar_perimeter(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_perimeter=True)


def native_select_similar_normal(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_normal=True)


def native_select_similar_material(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_material=True)


def native_select_similar_face_sides(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_face_sides=True)


def native_select_similar_vertex_edges(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_vertex_edges=True)


def native_select_similar_vertex_faces(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_vertex_faces=True)


def native_select_similar_vertex_normal(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_vertex_normal=True)


def native_select_similar_edge_seam(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_seam=True)


def native_select_similar_edge_sharpness(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_sharpness=True)


def native_select_similar_face_smooth(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_face_smooth=True)


def native_select_similar_coplanar(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_coplanar=True)


def native_select_similar_edge_angle(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_angle=True)


def native_select_similar_edge_crease(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_crease=True)


def native_select_similar_edge_bevel(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_bevel=True)


def native_select_similar_vertex_crease(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_vertex_crease=True)


def native_select_similar_vertex_groups(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_vertex_groups=True)


def native_freestyle_available(kind):
    types={'EDGE_FREESTYLE':bpy.types.MeshEdge,'FACE_FREESTYLE':bpy.types.MeshPolygon}
    try:
        return (kind in types and bool(bpy.app.build_options.freestyle) and
                bpy.ops.mesh.select_similar.get_rna_type().properties['type'].enum_items.get(kind) is not None and
                types[kind].bl_rna.properties.get('use_freestyle_mark') is not None)
    except (AttributeError,KeyError,RuntimeError,TypeError):
        return False


def freestyle_bmesh_matches(bm,mode,marker_name,expected):
    # Python Freestyle custom-data items are NotImplemented; exporting a
    # disposable BMesh copy to a temporary Mesh preserves the real marks.
    # Certify each one by the original per-domain INT ID, never by position.
    copied=temp=None
    try:
        copied=bm.copy();temp=bpy.data.meshes.new("Web Freestyle Mark Witness")
        copied.to_mesh(temp)
        elements=temp.edges if mode=='e' else temp.polygons
        ids=temp.attributes.get(marker_name)
        return (ids is not None and ids.data_type=='INT' and ids.domain==('EDGE' if mode=='e' else 'FACE') and
                len(elements)==len(expected)==len(ids.data) and
                sorted((ids.data[el.index].value,bool(el.use_freestyle_mark)) for el in elements)==list(enumerate(expected)))
    finally:
        if copied is not None:copied.free()
        if temp is not None:bpy.data.meshes.remove(temp)


def native_select_similar_edge_freestyle(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_edge_freestyle=True)


def native_select_similar_face_freestyle(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_face_freestyle=True)


def native_select_similar_face_regions(ob,data,*,editable,selectable,limit):
    return _native_select_trait(ob,data,editable=editable,selectable=selectable,limit=limit,loose=False,similar_regions=True)


def _native_select_trait(ob,data,*,editable,selectable,limit,loose,interior=False,sides=False,similar_length=False,similar_area=False,similar_direction=False,similar_edge_faces=False,similar_perimeter=False,similar_normal=False,similar_material=False,similar_face_sides=False,similar_vertex_edges=False,similar_vertex_faces=False,similar_vertex_normal=False,similar_edge_seam=False,similar_edge_sharpness=False,similar_face_smooth=False,similar_coplanar=False,similar_edge_angle=False,similar_edge_crease=False,similar_edge_bevel=False,similar_vertex_crease=False,similar_vertex_groups=False,similar_edge_freestyle=False,similar_face_freestyle=False,similar_regions=False):
    similar_metric=similar_length or similar_area or similar_direction or similar_perimeter or similar_normal or similar_vertex_normal or similar_coplanar or similar_edge_angle
    similar_numeric=similar_metric or similar_edge_crease or similar_edge_bevel or similar_vertex_crease
    metric_label='相同Freestyle面标记' if similar_face_freestyle else '相同Freestyle边标记' if similar_edge_freestyle else '相同正权重顶点组' if similar_vertex_groups else '相似点折痕权重' if similar_vertex_crease else '相似倒角权重' if similar_edge_bevel else '相似折痕权重' if similar_edge_crease else '相邻面夹角' if similar_edge_angle else '相似共面' if similar_coplanar else '相同平直/平滑状态' if similar_face_smooth else '相同锐边状态' if similar_edge_sharpness else '相同接缝状态' if similar_edge_seam else '相似点法线' if similar_vertex_normal else '相邻面数量' if similar_vertex_faces else '相连边数量' if similar_vertex_edges else '相似多边形边数' if similar_face_sides else '相同材质' if similar_material else '相似法线方向' if similar_normal else '相似周长' if similar_perimeter else '相邻面数量' if similar_edge_faces else '相似边方向' if similar_direction else '相似面积' if similar_area else '相似边长'
    kind='SIMILAR_FACE_REGIONS' if similar_regions else 'SIMILAR_FACE_FREESTYLE' if similar_face_freestyle else 'SIMILAR_EDGE_FREESTYLE' if similar_edge_freestyle else 'SIMILAR_VERT_GROUPS' if similar_vertex_groups else 'SIMILAR_VERT_CREASE' if similar_vertex_crease else 'SIMILAR_EDGE_BEVEL' if similar_edge_bevel else 'SIMILAR_EDGE_CREASE' if similar_edge_crease else 'SIMILAR_EDGE_FACE_ANGLE' if similar_edge_angle else 'SIMILAR_FACE_COPLANAR' if similar_coplanar else 'SIMILAR_FACE_SMOOTH' if similar_face_smooth else 'SIMILAR_EDGE_SHARPNESS' if similar_edge_sharpness else 'SIMILAR_EDGE_SEAM' if similar_edge_seam else 'SIMILAR_VERT_NORMAL' if similar_vertex_normal else 'SIMILAR_VERT_FACES' if similar_vertex_faces else 'SIMILAR_VERT_EDGES' if similar_vertex_edges else 'SIMILAR_FACE_SIDES' if similar_face_sides else 'SIMILAR_FACE_MATERIAL' if similar_material else 'SIMILAR_FACE_NORMAL' if similar_normal else 'SIMILAR_FACE_PERIMETER' if similar_perimeter else 'SIMILAR_EDGE_FACES' if similar_edge_faces else 'SIMILAR_EDGE_DIRECTION' if similar_direction else 'SIMILAR_FACE_AREA' if similar_area else 'SIMILAR_EDGE_LENGTH' if similar_length else 'FACES_BY_SIDES' if sides else 'INTERIOR_FACES' if interior else 'LOOSE' if loose else KIND
    keys={'kind','mode','ids','history'}|({'extend'} if loose or sides else set())|({'number','type'} if sides else set())|({'threshold','compare'} if similar_numeric else {'compare'} if similar_edge_faces or similar_face_sides or similar_vertex_edges or similar_vertex_faces else set())
    need(isinstance(data,dict) and set(data)==keys and data.get('kind')==kind and
         data.get('mode') in (('v',) if similar_vertex_edges or similar_vertex_faces or similar_vertex_normal or similar_vertex_crease or similar_vertex_groups else ('f',) if similar_area or similar_perimeter or similar_normal or similar_material or similar_face_sides or similar_face_smooth or similar_coplanar or similar_face_freestyle or similar_regions else ('e',) if similar_length or similar_direction or similar_edge_faces or similar_edge_seam or similar_edge_sharpness or similar_edge_angle or similar_edge_crease or similar_edge_bevel or similar_edge_freestyle else ('v','e','f') if loose or interior or sides else ('v','e')) and
         (not (loose or sides) or type(data.get('extend')) is bool),
         "原生特征选择的域或参数无效")
    extend=data['extend'] if loose or sides else True
    if sides:
        need(type(data.get('number')) is int and 3<=data['number']<=2147483647 and
             data.get('type') in ('LESS','EQUAL','GREATER','NOTEQUAL'),
             "原生按边数选择需要有效整数边数和比较类型")

    if similar_edge_faces or similar_face_sides or similar_vertex_edges or similar_vertex_faces:
        need(data.get('compare') in ('EQUAL','GREATER','LESS'),"原生"+metric_label+"需要有效比较类型")
    if similar_numeric:
        need(type(data.get('threshold')) in (float,int) and 0<=data['threshold']<=(.5 if similar_direction else 1) and
             data.get('compare') in (('EQUAL',) if similar_direction or similar_normal or similar_vertex_normal or similar_coplanar or similar_edge_angle else ('EQUAL','GREATER','LESS')),
             "原生"+metric_label+"需要有效阈值和比较类型")

    need(ob is not None and ob.type=='MESH' and bpy.context.mode=='OBJECT' and ob.mode=='OBJECT' and
         editable(ob) and local_id(ob) and local_id(ob.data) and selectable and ob.visible_get() and
         not ob.hide_select and not ob.data.is_editmode,
         "原生特征选择需要可见可选的独占本地原始网格")
    if similar_edge_freestyle or similar_face_freestyle:
        need(native_freestyle_available("FACE_FREESTYLE" if similar_face_freestyle else "EDGE_FREESTYLE"),
             "当前Blender构建不支持原生"+metric_label+"选择")
    original=ob.data
    counts=(len(original.vertices),len(original.edges),len(original.polygons))
    need(counts[0]>0 and max(counts)<=limit and len(original.loops)<=limit*4,
         "原始点边面网格超出特征选区范围")
    source=original_topology(original)
    if similar_vertex_groups:
        # Native VERT_GROUPS gathers positive deform weights by group name.
        # Verify the original names, indices and raw weights, including zero
        # memberships, rather than use the active group or a visual inference.
        group_defs=lambda obj:tuple((g.index,g.name,bool(g.lock_weight)) for g in obj.vertex_groups)
        def group_weights(mesh):
            rows=tuple(tuple(sorted((g.group, g.weight) for g in v.groups)) for v in mesh.vertices)
            need(sum(len(row) for row in rows)<=limit*4 and
                 all(len({index for index,_ in row})==len(row) and
                     all(0<=index<len(source_groups) and isfinite(weight) and 0<=weight<=1 for index,weight in row) for row in rows),
                 "原生顶点组权重或成员索引无法验证")
            return tuple(tuple((index,pack("<f",weight)) for index,weight in row) for row in rows)
        source_groups=group_defs(ob);source_group_active=ob.vertex_groups.active_index
        need(len(source_groups)<=limit and len({name for _,name,_ in source_groups})==len(source_groups) and
             all(index==i and bool(name) for i,(index,name,_) in enumerate(source_groups)),
             "原生顶点组名称及索引无法对应")
        source_group_weights=group_weights(original)
    if similar_edge_crease or similar_edge_bevel or similar_vertex_crease:
        weight_name="crease_vert" if similar_vertex_crease else "bevel_weight_edge" if similar_edge_bevel else "crease_edge"
        weight_label="点折痕" if similar_vertex_crease else "边倒角权重" if similar_edge_bevel else "边折痕"
        weight_domain="POINT" if similar_vertex_crease else "EDGE"
        # Actual native FLOAT/POINT or FLOAT/EDGE attribute; absent layer means all zero,
        # never materialize it. Compare stored float32 bits, not appearance.
        def weight_signature(mesh):
            attr=mesh.attributes.get(weight_name)
            if attr is None:return None
            need(attr.domain==weight_domain and attr.data_type=="FLOAT" and len(attr.data)==len(mesh.vertices if similar_vertex_crease else mesh.edges),
                 "原生"+weight_label+"属性必须为"+weight_domain+"/FLOAT")
            values=tuple(item.value for item in attr.data)
            need(all(isfinite(value) and 0<=value<=1 for value in values),"原生"+weight_label+"属性值超出0–1")
            return tuple(pack("<f",value) for value in values)
        source_weight=weight_signature(original)
    if similar_edge_freestyle or similar_face_freestyle:
        freestyle_flags=lambda mesh:tuple(bool(el.use_freestyle_mark) for el in (mesh.polygons if similar_face_freestyle else mesh.edges))
        source_freestyle=freestyle_flags(original)
    if similar_edge_seam:
        # Real Mesh seam flag, not UV coordinates, island IDs or color.
        seam_flags=lambda mesh:tuple(bool(e.use_seam) for e in mesh.edges)
        source_seams=seam_flags(original)
    if similar_edge_sharpness:
        # Native EDGE_SHARP compares BM_ELEM_SMOOTH (the inverse sharp flag).
        sharp_flags=lambda mesh:tuple(bool(e.use_edge_sharp) for e in mesh.edges)
        source_sharps=sharp_flags(original)
    if similar_face_smooth:
        # Native FACE_SMOOTH compares the original polygon smooth flag, not sharp edges.
        smooth_flags=lambda mesh:tuple(bool(f.use_smooth) for f in mesh.polygons)
        source_smooth=smooth_flags(original)
    if similar_material:
        # 4.3.2 SIMFACE_MATERIAL uses BKE_object_material_array_p(mesh)
        # (mesh->mat, the DATA slots), NOT object overrides or visual colors.
        # Identity witnesses stay inside this worker; no pointers are returned.
        mat_id=lambda material:material.as_pointer() if material else 0
        data_slots=lambda mesh:tuple(mat_id(m) for m in mesh.materials)
        object_slots=lambda obj:tuple((slot.link,mat_id(slot.material)) for slot in obj.material_slots)
        material_ids=data_slots(original);material_indices=tuple(f.material_index for f in original.polygons)
        source_object_slots=object_slots(ob)
        need(len(source_object_slots)==len(material_ids) and
             all(0<=index<len(material_ids) if material_ids else index==0 for index in material_indices),
             "原生相同材质需要有效网格DATA材质槽索引")
    if similar_metric:
        matrix_rows=lambda matrix:tuple(tuple(row) for row in matrix)
        source_matrix=ob.matrix_world.copy();source_matrix_rows=matrix_rows(source_matrix)
        need(all(isfinite(x) and abs(x)<=10000 for row in source_matrix for x in row) and
             isfinite(source_matrix.to_3x3().determinant()) and abs(source_matrix.to_3x3().determinant())>1e-12 and
             all(isfinite(x) and abs(x)<=10000 for v in original.vertices for x in v.co),
             "原生"+metric_label+"需要非退化有限世界变换和几何")
    if interior:
        # Native interior-face grouping scores face areas, adjacent normals
        # and edge lengths. Reject degenerate geometry rather than feed
        # undefined costs to Blender. Do not calculate substitute candidates.
        lengths=[(original.vertices[e.vertices[0]].co-original.vertices[e.vertices[1]].co).length
                 for e in original.edges]
        need(all(isfinite(v) and abs(v)<=10000 for point in original.vertices for v in point.co) and
             all(isfinite(length) and length>1e-8 for length in lengths) and
             all(isfinite(f.area) and f.area>1e-8 and abs(f.normal.length-1)<1e-5
                 for f in original.polygons),
             "内部面原生选择需要非退化有限几何")
    flags=raw_selection(original)
    hidden=tuple(tuple(row[1] for row in group) for group in flags)
    if similar_direction:
        # Native direction uses full object_to_world coordinates, including
        # translation, then normalizes their difference. Degenerate visible
        # edges cannot supply a unit direction; reject rather than guess.
        world=[source_matrix@v.co for v in original.vertices]
        need(all((world[e.vertices[0]]-world[e.vertices[1]]).length_squared>1e-12
                 for e in original.edges if not hidden[1][e.index]),
             "原生相似边方向需要非退化可见边")
    if similar_normal or similar_coplanar:
        # Native FACE_NORMAL transforms the actual BMesh normal by inverse
        # transpose and normalizes. A degenerate visible face has no valid
        # direction; do not send it to the angular KDTree.
        inverse_transpose=source_matrix.to_3x3().inverted().transposed()
        need(all(isfinite(f.area) and f.area>1e-8 and abs(f.normal.length-1)<1e-5 and
                 (inverse_transpose@f.normal).length_squared>1e-12
                 for f in original.polygons if not hidden[2][f.index]),
             "原生"+metric_label+"需要非退化可见面")
    mode=data['mode'];domain='vef'.index(mode)
    similar_query=(similar_numeric or similar_edge_faces or similar_material or
                   similar_face_sides or similar_vertex_edges or similar_vertex_faces or
                   similar_edge_seam or similar_edge_sharpness or similar_face_smooth or
                   similar_vertex_groups or similar_edge_freestyle or similar_face_freestyle or
                   similar_regions)
    if similar_query:
        ids=visible_ids(data['ids'],counts[domain],hidden[domain],limit)
        history=visible_ids(data['history'],counts[domain],hidden[domain],limit)
    else:
        ids=data['ids'];history=data['history']
        need(valid_ids(ids,counts[domain],hidden[domain],limit) and
             valid_ids(history,counts[domain],hidden[domain],limit) and
             set(history).issubset(ids),
             "原生特征选择的种子或活动历史已失效")
    need(set(history).issubset(ids), "原生特征选择的种子或活动历史已失效")
    if similar_numeric or similar_edge_faces or similar_material or similar_face_sides or similar_vertex_edges or similar_vertex_faces or similar_edge_seam or similar_edge_sharpness or similar_face_smooth or similar_vertex_groups or similar_edge_freestyle or similar_face_freestyle:need(bool(ids),"原生"+metric_label+"需要至少一个可见参考元素")
    if similar_regions:
        need(len(ids)>=2,"原生面区域选择需要至少两个可见面")
    coordinates=packed_rows(source[0],3)
    context=bpy.context;scene=context.scene;layer=context.view_layer
    selected={item:item.select_get() for item in layer.objects};active=layer.objects.active
    select_mode=tuple(scene.tool_settings.mesh_select_mode)
    scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new("Web Non-Manifold Selection Scratch")
        mesh=original.copy();probe=bpy.data.objects.new("Web Non-Manifold Selection Scratch",mesh)
        scratch.collection.objects.link(probe)
        if similar_vertex_groups:
            need(group_defs(probe)==source_groups and group_weights(mesh)==source_group_weights,
                 "隔离原生网格顶点组名称或权重无法对应")
        scratch_layer=scratch.view_layers[0]
        scratch_layer.objects.active=probe;probe.select_set(True,view_layer=scratch_layer)
        scratch.tool_settings.mesh_select_mode=(mode=='v',mode=='e',mode=='f')
        if similar_metric:
            # Native length, area and perimeter use the real linear transform; direction
            # also uses translation; normals use the inverse transpose. Reproduce normal channels exactly; do
            # not bake coordinates or silently assume identity for scaled objects.
            if ob.parent is None and not ob.constraints:
                probe.rotation_mode=ob.rotation_mode
                for key in ('location','scale','rotation_euler','rotation_quaternion','rotation_axis_angle',
                            'delta_location','delta_scale','delta_rotation_euler','delta_rotation_quaternion'):
                    setattr(probe,key,getattr(ob,key))
            else:probe.matrix_world=source_matrix
            scratch_layer.update()
            need(matrix_rows(probe.matrix_world)==source_matrix_rows,"无法准确复现原生"+metric_label+"世界变换")
        if similar_material:
            need(data_slots(mesh)==material_ids and len(probe.material_slots)==len(material_ids),
                 "无法精确复现原生网格DATA材质身份")
        names=[]
        for name,attr_domain,count in zip(('Point','Edge','Face'),('POINT','EDGE','FACE'),counts):
            attribute=mesh.attributes.new('Web Non-Manifold Original '+name,'INT',attr_domain)
            name=attribute.name
            if count:attribute.data.foreach_set('value',list(range(count)))
            names.append(name)
        with context.temp_override(scene=scratch,view_layer=scratch_layer,active_object=probe,object=probe):
            need(context.scene==scratch and context.view_layer==scratch_layer and
                 bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and probe.mode=='EDIT',
                 "无法创建原生特征选择隔离编辑上下文")
            try:
                bm=bmesh.from_edit_mesh(mesh)
                groups=(bm.verts,bm.edges,bm.faces)
                for group in groups:group.ensure_lookup_table();group.index_update()
                markers=tuple(group.layers.int.get(name) for group,name in zip(groups,names))
                def verify():
                    need(tuple(len(group) for group in groups)==counts and
                         all(not len(group) or (marker is not None and all(el[marker]==el.index for el in group))
                             for group,marker in zip(groups,markers)),
                         "原生点边面ID无法对应原始网格")
                    need(all(tuple(v.co)==tuple(coordinates[v.index]) for v in bm.verts) and
                         all(tuple(sorted(v.index for v in e.verts))==source[2][e.index] for e in bm.edges) and
                         all(same_cycle(tuple(v.index for v in f.verts),source[3][f.index]) for f in bm.faces) and
                         all(tuple(bool(el.hide) for el in group)==expected for group,expected in zip(groups,hidden)),
                         "隔离原生网格的几何、绕向或隐藏状态无法对应")
                    if similar_vertex_groups:
                        deform=bm.verts.layers.deform.active
                        actual=tuple(tuple(sorted((index,pack("<f",value)) for index,value in v[deform].items())) if deform is not None else () for v in bm.verts)
                        need(group_defs(probe)==source_groups and actual==source_group_weights,
                             "隔离原生BMesh顶点组权重无法对应")
                    if similar_edge_crease or similar_edge_bevel or similar_vertex_crease:
                        weight_elements=bm.verts if similar_vertex_crease else bm.edges
                        layer=weight_elements.layers.float.get(weight_name)
                        need((layer is None and source_weight is None) or
                             (layer is not None and source_weight is not None and
                              tuple(pack("<f",e[layer]) for e in weight_elements)==source_weight),
                             "隔离原生BMesh"+weight_label+"属性无法对应")
                    if similar_edge_freestyle or similar_face_freestyle:
                        need(freestyle_bmesh_matches(bm,mode,names[domain],source_freestyle),
                             "隔离原生BMesh "+metric_label+"无法对应")
                    if similar_edge_seam:
                        need(tuple(bool(e.seam) for e in bm.edges)==source_seams,
                             "隔离原生BMesh接缝标记无法对应")
                    if similar_edge_sharpness:
                        need(tuple(not e.smooth for e in bm.edges)==source_sharps,
                             "隔离原生BMesh锐边标记无法对应")
                    if similar_face_smooth:
                        need(tuple(bool(f.smooth) for f in bm.faces)==source_smooth,
                             "隔离原生BMesh面平滑标记无法对应")
                    if similar_material:
                        need(data_slots(mesh)==material_ids and
                             tuple(f.material_index for f in bm.faces)==material_indices,
                             "隔离原生材质槽或面索引无法对应")
                verify()
                if similar_metric:
                    need(matrix_rows(probe.matrix_world)==source_matrix_rows,"原生"+metric_label+"编辑世界变换变化")
                if similar_edge_angle:
                    # Native EDGE_FACE_ANGLE uses actual inverse-transformed
                    # normals of manifold edges. Nonmanifold >=3 gets native
                    # 90-degree fallback; wires/boundaries supply no metric.
                    inverse_transpose=source_matrix.to_3x3().inverted().transposed()
                    need(all(all(abs(f.normal.length-1)<1e-5 and
                                 (inverse_transpose@f.normal).length_squared>1e-12
                                 for f in e.link_faces)
                             for e in bm.edges if not e.hide and e.is_manifold),
                         "原生相邻面夹角需要非退化流形边的邻面法线")
                if similar_coplanar:
                    # Native FACE_COPLANAR builds a world plane from the actual
                    # face normal and BM_FACE_FIRST_LOOP vertex; a cyclic reorder
                    # could change a nonplanar face plane. Keep the first vertex.
                    inverse_transpose=source_matrix.to_3x3().inverted().transposed()
                    need(all(f.loops[0].vert.index==source[3][f.index][0] and
                             abs(f.normal.length-1)<1e-5 and
                             (inverse_transpose@f.normal).length_squared>1e-12 and
                             all(isfinite(x) for x in source_matrix@f.loops[0].vert.co)
                             for f in bm.faces if not f.hide),
                         "原生共面需要可证的BMesh面法线及首环顶点")
                if similar_vertex_normal:
                    # Actual edit-mode BMesh vertex normals are the native
                    # source, not display/corner normals or face averages.
                    # No fallback or substitute direction is computed here.
                    inverse_transpose=source_matrix.to_3x3().inverted().transposed()
                    need(all(all(isfinite(x) for x in v.normal) and abs(v.normal.length-1)<1e-5 and
                             (inverse_transpose@v.normal).length_squared>1e-12
                             for v in bm.verts if not v.hide),
                         "原生相似点法线需要有效非退化BMesh法线")
                for group in reversed(groups):
                    for element in group:element.select=False
                bm.select_history.clear()
                candidates=groups[domain]
                for index in ids:candidates[index].select_set(True)
                bm.select_flush_mode()
                need({el.index for el in candidates if el.select}==set(ids),
                     "原生选择模式无法复现当前选区")
                for index in history:bm.select_history.add(candidates[index])
                if mode=='f':bm.faces.active=candidates[history[-1]] if history else None
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                with context.temp_override(edit_object=probe):
                    operator=bpy.ops.mesh.select_similar_region if similar_regions else bpy.ops.mesh.select_similar if similar_numeric or similar_edge_faces or similar_material or similar_face_sides or similar_vertex_edges or similar_vertex_faces or similar_edge_seam or similar_edge_sharpness or similar_face_smooth or similar_vertex_groups or similar_edge_freestyle or similar_face_freestyle else bpy.ops.mesh.select_face_by_sides if sides else bpy.ops.mesh.select_interior_faces if interior else bpy.ops.mesh.select_loose if loose else bpy.ops.mesh.select_non_manifold
                    need(context.edit_object==probe and len(scratch_layer.objects)==1 and operator.poll(),
                         "无法确认原生特征选择上下文")
                    # Blender4.3.2 editmesh_select.cc: Select Loose default
                    # replaces selection, explicit Extend preserves it.
                    # Non-Manifold defaults to Extend plus all five categories.
                    result=operator() if similar_regions else operator(type='FACE_FREESTYLE') if similar_face_freestyle else operator(type='EDGE_FREESTYLE') if similar_edge_freestyle else operator(type='VERT_GROUPS') if similar_vertex_groups else operator(type='FACE_SMOOTH') if similar_face_smooth else operator(type='EDGE_SHARP') if similar_edge_sharpness else operator(type='EDGE_SEAM') if similar_edge_seam else operator(type='VERT_FACES',compare=data['compare']) if similar_vertex_faces else operator(type='VERT_EDGES',compare=data['compare']) if similar_vertex_edges else operator(type='FACE_SIDES',compare=data['compare']) if similar_face_sides else operator(type='FACE_MATERIAL') if similar_material else operator(type='EDGE_FACES',compare=data['compare']) if similar_edge_faces else operator(type='VERT_CREASE' if similar_vertex_crease else 'EDGE_BEVEL' if similar_edge_bevel else 'EDGE_CREASE' if similar_edge_crease else 'EDGE_FACE_ANGLE' if similar_edge_angle else 'FACE_COPLANAR' if similar_coplanar else 'VERT_NORMAL' if similar_vertex_normal else 'FACE_NORMAL' if similar_normal else 'FACE_PERIMETER' if similar_perimeter else 'EDGE_DIR' if similar_direction else 'FACE_AREA' if similar_area else 'EDGE_LENGTH',compare=data['compare'],threshold=data['threshold']) if similar_numeric else operator(number=data['number'],type=data['type'],extend=extend) if sides else operator() if interior else operator(extend=extend) if loose else operator(extend=True,use_wire=True,use_boundary=True,
                        use_multi_face=True,use_non_contiguous=True,use_verts=True)
                need(result=={'FINISHED'},"Blender 未完成原生特征选择")
                if interior or similar_regions:
                    # Native EDBM_select_interior_faces temporarily uses
                    # face indices for group IDs. Restore indices to the
                    # actual unchanged BMesh topology, then prove markers.
                    for group in groups:group.ensure_lookup_table();group.index_update()
                verify()
                if similar_regions:
                    need(bm.faces.active==(candidates[history[-1]] if history else None),"原生面区域选择的活动面无法复现")
                indices=sorted(el.index for el in candidates if el.select and not el.hide)
                native_history=list(bm.select_history)
                history_type=(bmesh.types.BMVert,bmesh.types.BMEdge,bmesh.types.BMFace)[domain]
                need((not extend or set(ids).issubset(indices)) and
                     not any(el.hide and el.select for el in candidates) and
                     all(isinstance(el,history_type) and 0<=el.index<len(candidates) and
                         el.select and not el.hide and el==candidates[el.index] for el in native_history) and
                     [el.index for el in native_history]==(history if extend else []),
                     "原生特征选择未遵循替换/扩展或直接拾取历史")
                return {'object':ob.name,'kind':kind,'mode':mode,'ids':indices,
                        'history':[el.index for el in native_history],'extend':extend,
                        **({'number':data['number'],'type':data['type']} if sides else {}),
                        **({'threshold':data['threshold'],'compare':data['compare']} if similar_numeric else {'compare':data['compare']} if similar_edge_faces or similar_face_sides or similar_vertex_edges or similar_vertex_faces else {})}
            finally:
                if probe.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(context.scene==scene and context.view_layer==layer and layer.objects.active==active and
             tuple(scene.tool_settings.mesh_select_mode)==select_mode and
             all(item.select_get()==flag for item,flag in selected.items()) and
             original_topology(original)==source and raw_selection(original)==flags and
             (not similar_metric or matrix_rows(ob.matrix_world)==source_matrix_rows) and
             (not similar_vertex_groups or (group_defs(ob)==source_groups and ob.vertex_groups.active_index==source_group_active and group_weights(original)==source_group_weights)) and
             (not (similar_edge_crease or similar_edge_bevel or similar_vertex_crease) or weight_signature(original)==source_weight) and
             (not (similar_edge_freestyle or similar_face_freestyle) or freestyle_flags(original)==source_freestyle) and
             (not similar_edge_seam or seam_flags(original)==source_seams) and
             (not similar_edge_sharpness or sharp_flags(original)==source_sharps) and
             (not similar_face_smooth or smooth_flags(original)==source_smooth) and
             (not similar_material or (data_slots(original)==material_ids and object_slots(ob)==source_object_slots and
                 tuple(f.material_index for f in original.polygons)==material_indices)),
             "只读特征选区检查改变了原生原始网格或场景选区")
