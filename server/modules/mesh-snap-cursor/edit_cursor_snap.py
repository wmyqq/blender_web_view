"""Native Edit Mesh Snap, including explicit Keep Offset; never weld."""
import math
import bpy
import bmesh
from mathutils import Vector
from proportional_move import original_topology, co_buffer, packed_rows
from individual_extrude import local_id, attribute_schema, capture_attrs, roles

def need(ok,message):
    if not ok:raise ValueError(message)

def edit_cursor_snap_block(obj, *, editable, selectable, limit, view, preview=False):
    if preview:return "预览帧不能吸附原始选区"
    if (not obj or obj.type!='MESH' or obj.mode!='OBJECT' or bpy.context.mode!='OBJECT' or
            obj.data.is_editmode or not editable(obj) or not local_id(obj) or not local_id(obj.data) or
            not selectable or not obj.visible_get() or obj.hide_select):
        return "仅支持可见可选的独占本地原始网格"
    mesh=obj.data
    if not view:return "当前存档没有可用的原生 3D 视口"
    if (obj.parent or obj.children or obj.constraints or obj.animation_data or mesh.animation_data or
            obj.rigid_body or obj.modifiers or obj.particle_systems or obj.instance_type!='NONE' or
            mesh.shape_keys or mesh.has_custom_normals):
        return "暂不支持父子、约束、动画、刚体、修改器、实例、形态键或自定义角法线"
    if any(getattr(mesh,'use_mirror_'+axis,False) for axis in ('x','y','z','topology')):
        return "请关闭原生网格编辑对称"
    ts=bpy.context.scene.tool_settings
    if (ts.use_mesh_automerge or ts.use_transform_correct_face_attributes or
            ts.use_transform_skip_children or ts.use_transform_data_origin or ts.use_keyframe_insert_auto):
        return "请关闭原生自动合并、属性纠正、仅原点、跳过子级及自动关键帧"
    if not 0<len(mesh.vertices)<=limit or max(len(mesh.edges),len(mesh.polygons))>limit or len(mesh.loops)>limit*4:
        return "原始网格超出编辑核验上限"
    if any(e.hide for group in (mesh.vertices,mesh.edges,mesh.polygons) for e in group):
        return "此吸附暂不支持含隐藏点、边、面的网格"
    matrix=obj.matrix_world
    if (not all(math.isfinite(v) for row in matrix for v in row) or
            abs(matrix.to_3x3().determinant())<=1e-10):
        return "对象变换不可逆或非有限"
    cursor=bpy.context.scene.cursor.location
    if not all(math.isfinite(v) and abs(v)<=10000 for v in cursor):
        return "3D 游标超出坐标范围"
    try:attribute_schema(mesh)
    except (ValueError,RuntimeError,TypeError,AttributeError,ReferenceError):
        return "原始网格属性类型或核验范围不支持"
    return None

def raw_selection(mesh):
    return tuple(tuple((bool(e.select),bool(e.hide)) for e in group)
                 for group in (mesh.vertices,mesh.edges,mesh.polygons))

def protected_signature(obj):
    mesh=obj.data
    top=original_topology(mesh)
    attrs=capture_attrs(mesh)
    attrs.pop('position',None) # The only original attribute allowed to change.
    return (
        mesh.as_pointer(),top[1:],tuple((a.name,a.domain,a.data_type) for a in mesh.attributes),attrs,roles(mesh),
        raw_selection(mesh),tuple((bool(e.use_seam),bool(e.use_edge_sharp)) for e in mesh.edges),
        tuple((p.material_index,bool(p.use_smooth),p.loop_start,p.loop_total) for p in mesh.polygons),
        tuple(m.as_pointer() if m else None for m in mesh.materials),
        tuple((g.name,bool(g.lock_weight)) for g in obj.vertex_groups),
        tuple(tuple((g.group,float(g.weight)) for g in v.groups) for v in mesh.vertices))

def byte_row(buffer,i):
    return buffer[3*i:3*i+3].tobytes()

def cursor_rotation_signature(cursor):
    return (cursor.rotation_mode,tuple(cursor.rotation_euler),tuple(cursor.rotation_quaternion),
            tuple(cursor.rotation_axis_angle))

def grid_vertex_witness(linear,translation,position,grid_target):
    # Source snap_sel_to_grid_exec multiplies the local point by the
    # world linear block, adds translation, then floors on native grid.
    world=linear@Vector(position)+translation
    return world,grid_target(world)

def _scratch_native(obj,mode,ids,vertices,source,view,history=None,active=None,cursor_only=False,keep_offset=False,
                    grid_target=None,grid_check=None):
    context=bpy.context
    original_scene=context.scene
    original_mesh=obj.data
    original_matrix=obj.matrix_world.copy()
    cursor=original_scene.cursor.location.copy()
    grid_witnesses={}
    if grid_target is not None:
        linear=original_matrix.to_3x3();translation=original_matrix.translation
        grid_witnesses={i:grid_vertex_witness(linear,translation,source[0][3*i:3*i+3],grid_target)
                        for i in vertices}
        need(any(tuple(world)!=tuple(target) for world,target in grid_witnesses.values()),
             "全部所选顶点已在单位栅格，未生成存档")
    scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new("Web Edit Cursor Scratch")
        mesh=original_mesh.copy()
        probe=obj.copy();probe.data=mesh
        scratch.collection.objects.link(probe)
        layer=scratch.view_layers[0]
        layer.objects.active=probe;probe.select_set(True,view_layer=layer)
        # Work only in a disposable scene with the true source transform and
        # world cursor. Source Object and Mesh never enter edit mode.
        scratch.cursor.location=cursor
        scratch.cursor.rotation_mode=original_scene.cursor.rotation_mode
        if scratch.cursor.rotation_mode=='QUATERNION':
            scratch.cursor.rotation_quaternion=original_scene.cursor.rotation_quaternion
        elif scratch.cursor.rotation_mode=='AXIS_ANGLE':
            scratch.cursor.rotation_axis_angle=original_scene.cursor.rotation_axis_angle
        else:scratch.cursor.rotation_euler=original_scene.cursor.rotation_euler
        scratch_rotation=cursor_rotation_signature(scratch.cursor)
        scratch_cursor_matrix=scratch.cursor.matrix.copy()
        if grid_target is not None:
            # Native grid scale is scene-unit dependent; scratch must share
            # the original certified units and same actual viewport.
            scratch.unit_settings.system=original_scene.unit_settings.system
            scratch.unit_settings.scale_length=original_scene.unit_settings.scale_length
        tools=scratch.tool_settings
        tools.mesh_select_mode=tuple(mode==key for key in 'vef')
        tools.transform_pivot_point=original_scene.tool_settings.transform_pivot_point
        tools.use_mesh_automerge=False;tools.use_transform_correct_face_attributes=False
        layer.update()
        need(probe.matrix_world==original_matrix and scratch.cursor.location==cursor and
             tools.transform_pivot_point==original_scene.tool_settings.transform_pivot_point and
             tuple(tools.mesh_select_mode)==tuple(mode==key for key in 'vef'),
             "隔离原生对象矩阵、游标、枢轴或选区模式无法精确复现")
        before_copy=original_topology(mesh)
        need(before_copy==source,"隔离网格缺少原始点边面对应")
        attr=mesh.attributes.new('Web Snap Original Vertex ID','INT','POINT')
        name=attr.name
        attr.data.foreach_set('value',list(range(len(mesh.vertices))))
        area,region=view
        after_native=None
        offset=None
        with context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe,area=area,region=region):
            need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT') and probe.mode=='EDIT',
                 "不能进入隔离网格编辑模式")
            try:
                bm=bmesh.from_edit_mesh(mesh)
                groups=(bm.verts,bm.edges,bm.faces)
                for group in groups:group.ensure_lookup_table();group.index_update()
                provenance=bm.verts.layers.int.get(name)
                def check_topology():
                    # Native transverts dirties transient BMesh indices.
                    # Reindex actual order, then require original provenance.
                    for group in groups:group.ensure_lookup_table();group.index_update()
                    need(provenance is not None and len(bm.verts)==len(source[0])//3 and
                         all(v[provenance]==v.index for v in bm.verts),
                         "原生隔离顶点索引改变")
                    need([tuple(sorted(v[provenance] for v in e.verts)) for e in bm.edges]==source[2] and
                         [tuple(v[provenance] for v in f.verts) for f in bm.faces]==source[3],
                         "原生隔离点边面对应改变")
                check_topology()
                need({v.index for v in bm.verts if v.hide}==set(),"隔离网格隐藏状态异常")
                for group in reversed(groups):
                    for elem in group:elem.select=False
                bm.select_history.clear()
                bm.faces.active=None
                candidates=groups['vef'.index(mode)]
                for i in ids:candidates[i].select_set(True)
                bm.select_flush_mode()
                if history is not None:
                    for i in history:bm.select_history.add(candidates[i])
                    # Native BM_select_history_active_get prioritizes the
                    # selected active-face cache for a face history entry.
                    if mode=='f':bm.faces.active=candidates[active]
                    need(list(bm.select_history)==[candidates[i] for i in history] and
                         bm.select_history.active==candidates[active] and
                         (mode!='f' or bm.faces.active==candidates[active]),
                         "真实原生活动元素历史无法复现")
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                def check_selection():
                    need({el.index for el in candidates if el.select}==set(ids) and
                         {v.index for v in bm.verts if v.select}==vertices,
                         "原生选区与请求的点边面顶点覆盖不一致")
                check_selection()
                with context.temp_override(edit_object=probe):
                    need(context.scene==scratch and context.view_layer==layer and context.edit_object==probe and
                         probe.mode=='EDIT' and obj.mode=='OBJECT' and len(layer.objects)==1,
                         "原生隔离编辑上下文无法确认")
                    if grid_target is not None:
                        need(grid_check(scratch,view) and context.region_data==area.spaces.active.region_3d and
                             bpy.ops.view3d.snap_selected_to_grid.poll(),
                             "原生编辑透视1单位栅格上下文无法确认")
                        result=bpy.ops.view3d.snap_selected_to_grid()
                        target=cursor
                        need(scratch.cursor.matrix==scratch_cursor_matrix and
                             cursor_rotation_signature(scratch.cursor)==scratch_rotation,
                             "原生编辑栅格吸附改变了游标")
                    elif keep_offset:
                        # Native Keep Offset uses the true active center for
                        # ACTIVE_ELEMENT; otherwise the raw scene pivot and
                        # native selected transverts. Read the matching native
                        # center only as a witness, restore cursor, then run the
                        # genuine position-changing operator.
                        read_center=(bpy.ops.view3d.snap_cursor_to_active if history is not None
                                     else bpy.ops.view3d.snap_cursor_to_selected)
                        need(read_center.poll() and bpy.ops.view3d.snap_selected_to_cursor.poll(),
                             "原生保留偏移吸附在此视口不可用")
                        try:
                            need('FINISHED' in read_center(),"无法读取原生选区枢轴中心")
                            center=scratch.cursor.location.copy()
                            expected_center=scratch_cursor_matrix.copy();expected_center.translation=center
                            need(all(math.isfinite(v) and abs(v)<=10000 for v in center) and
                                 scratch.cursor.matrix==expected_center and
                                 cursor_rotation_signature(scratch.cursor)==scratch_rotation,
                                 "原生保留偏移中心或游标旋转无法确认")
                            if history is not None:
                                need(bm.select_history.active==candidates[active] and
                                     (mode!='f' or bm.faces.active==candidates[active]),
                                     "原生保留偏移活动元素历史改变")
                        finally:
                            scratch.cursor.location=cursor
                        need(scratch.cursor.matrix==scratch_cursor_matrix and
                             cursor_rotation_signature(scratch.cursor)==scratch_rotation,
                             "隔离游标中心见证无法还原")
                        offset=cursor-center
                        need(offset.length_squared>1e-12,"原生选区枢轴已在游标处，未生成存档")
                        result=bpy.ops.view3d.snap_selected_to_cursor(use_offset=True)
                        target=cursor
                        need(scratch.cursor.matrix==scratch_cursor_matrix and
                             cursor_rotation_signature(scratch.cursor)==scratch_rotation,
                             "原生保留偏移吸附改变了游标")
                    elif history is None:
                        if cursor_only:
                            # Blender's native edit-domain selection uses
                            # transverts with the original scene pivot. No
                            # active element or pointer-pick history is needed.
                            need(bpy.ops.view3d.snap_cursor_to_selected.poll(),"原生 Cursor to Selected 在此视口不可用")
                            result=bpy.ops.view3d.snap_cursor_to_selected()
                            target=scratch.cursor.location.copy()
                        else:
                            target=cursor
                            need(bpy.ops.view3d.snap_selected_to_cursor.poll(),"原生 Selection to Cursor 在此视口不可用")
                            result=bpy.ops.view3d.snap_selected_to_cursor(use_offset=False)
                    else:
                        # Both native operators share snap_calc_active_center.
                        # Read its exact world-space center in the disposable
                        # scene, never calculate/guess it from web geometry.
                        need(bpy.ops.view3d.snap_cursor_to_active.poll() and
                             (cursor_only or bpy.ops.view3d.snap_selected_to_active.poll()),
                             "原生活动元素吸附在此视口不可用")
                        result=bpy.ops.view3d.snap_cursor_to_active()
                        need('FINISHED' in result,"原生活动元素中心不可用")
                        target=scratch.cursor.location.copy()
                        need(all(math.isfinite(v) and abs(v)<=10000 for v in target),
                             "原生活动元素中心超出坐标范围")
                        need(bm.select_history.active==candidates[active] and
                             (mode!='f' or bm.faces.active==candidates[active]),"原生活动元素历史改变")
                        if not cursor_only:
                            result=bpy.ops.view3d.snap_selected_to_active()
                    if cursor_only:
                        # Native Cursor to Selected/Active write location only.
                        # Verify actual rotation RNA and matrix in isolation.
                        need(all(math.isfinite(v) and abs(v)<=10000 for v in target),
                             "原生选区游标超出坐标范围")
                        expected_cursor=scratch_cursor_matrix.copy()
                        expected_cursor.translation=target
                        need(cursor_rotation_signature(scratch.cursor)==scratch_rotation and
                             scratch.cursor.matrix==expected_cursor,
                             "原生游标吸附意外改变旋转")
                    need('FINISHED' in result,"原生非偏移吸附未完成")
                check_topology();check_selection()
                if keep_offset and history is not None:
                    need(bm.select_history.active==candidates[active] and
                         (mode!='f' or bm.faces.active==candidates[active]),
                         "原生保留偏移后活动历史改变")
                after_native=[tuple(v.co) for v in bm.verts]
            finally:
                if probe.mode=='EDIT':
                    need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),"无法退出隔离编辑模式")
        verified=original_topology(mesh)
        attr=mesh.attributes.get(name)
        need(attr is not None and attr.domain=='POINT' and attr.data_type=='INT' and
             [v.value for v in attr.data]==list(range(len(source[0])//3)) and
             verified[2:]==source[2:] and packed_rows(verified[0],3)==after_native,
             "原生吸附改变隔离拓扑或原始顶点身份")
        output=verified[0]
        if cursor_only:
            need(output.tobytes()==source[0].tobytes(),"原生游标吸附移动了网格顶点")
            return target.copy()
        target_rows=[]
        for i,position in enumerate(after_native):
            if i in vertices:
                if grid_target is not None:
                    world,expected=grid_witnesses[i]
                    if tuple(world)==tuple(expected):
                        need(byte_row(output,i)==byte_row(source[0],i),"原本在栅格的顶点被改变，未保存")
                else:
                    expected=(original_matrix@Vector(source[0][3*i:3*i+3])+offset if keep_offset else target)
                need(all(math.isfinite(v) and abs(v)<=10000 for v in position) and
                     (original_matrix@Vector(position)-expected).length<=2e-5,
                     "原生选中顶点未精确移动到目标或保留共同偏移")
                target_rows.append(position)
            else:
                need(byte_row(output,i)==byte_row(source[0],i),"原生吸附移动了未选顶点")
        need(target_rows and (grid_target is not None or keep_offset or all(v==target_rows[0] for v in target_rows)),"原生选区未共同汇合")
        need(any(byte_row(output,i)!=byte_row(source[0],i) for i in vertices),"选区已在目标处，未生成存档")
        return output
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)

def apply_edit_cursor_snap(obj,data, *, editable, selectable, limit, view, to_active=False, cursor_only=False, keep_offset=False, grid_target=None,grid_check=None):
    block=edit_cursor_snap_block(obj,editable=editable,selectable=selectable,limit=limit,view=view)
    need(block is None,block)
    need((grid_target is None and grid_check is None) or
         (callable(grid_target) and callable(grid_check) and not (to_active or cursor_only or keep_offset) and
          grid_check(bpy.context.scene,view)),
         "仅支持已证实的原生透视1单位编辑栅格")
    if keep_offset:
        pivot=bpy.context.scene.tool_settings.transform_pivot_point
        need(not cursor_only and pivot in ('BOUNDING_BOX_CENTER','MEDIAN_POINT','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','CURSOR') and
             to_active==(pivot=='ACTIVE_ELEMENT'),"保留偏移需要明确原生枢轴及适用的真实活动历史")
    fields={'mode','ids','history','active'} if to_active else {'mode','ids'}
    need(type(data) is dict and set(data)==fields and data['mode'] in ('v','e','f'),
         "编辑非偏移吸附参数无效")
    mode,ids=data['mode'],data['ids']
    mesh=obj.data;seq={'v':mesh.vertices,'e':mesh.edges,'f':mesh.polygons}[mode]
    need(type(ids) is list and 0<len(ids)<=limit and all(type(i) is int and 0<=i<len(seq) for i in ids) and
         len(set(ids))==len(ids),"编辑吸附选择无效")
    history=active=None
    if to_active:
        history,active=data['history'],data['active']
        need(type(history) is list and len(history)==len(ids) and
             all(type(i) is int for i in history) and set(history)==set(ids) and
             type(active) is int and active==history[-1],
             "活动元素需要完整、明确且同域的直接点选历史")
    vertices=set(ids) if mode=='v' else {i for index in ids for i in seq[index].vertices}
    need(vertices and not any(mesh.vertices[i].hide for i in vertices),"选区含隐藏或无有效顶点")
    source=original_topology(mesh)
    before=protected_signature(obj)
    context=bpy.context;scene=context.scene;layer=context.view_layer
    original_matrix=obj.matrix_world.copy();original_cursor=scene.cursor.matrix.copy()
    original_rotation=cursor_rotation_signature(scene.cursor)
    original_pivot=scene.tool_settings.transform_pivot_point;original_mode=tuple(scene.tool_settings.mesh_select_mode)
    native_selection=(layer.objects.active,tuple((o.as_pointer(),bool(o.select_get())) for o in layer.objects))
    def ids_signature():
        return tuple(tuple((item.as_pointer(),item.users) for item in values)
                     for values in (bpy.data.scenes,bpy.data.objects,bpy.data.meshes,bpy.data.materials))
    project_ids=ids_signature()
    def context_preserved(expected_cursor=original_cursor):
        return (context.scene==scene and context.view_layer==layer and obj.mode=='OBJECT' and
            obj.matrix_world==original_matrix and scene.cursor.matrix==expected_cursor and
            cursor_rotation_signature(scene.cursor)==original_rotation and
            scene.tool_settings.transform_pivot_point==original_pivot and tuple(scene.tool_settings.mesh_select_mode)==original_mode and
            (layer.objects.active,tuple((o.as_pointer(),bool(o.select_get())) for o in layer.objects))==native_selection and
            ids_signature()==project_ids)
    after=_scratch_native(obj,mode,ids,vertices,source,view,history,active,cursor_only,keep_offset,grid_target,grid_check)
    need(context_preserved() and protected_signature(obj)==before and co_buffer(mesh).tobytes()==source[0].tobytes(),
         "原始网格或场景在隔离吸附期间改变，未写入")
    if cursor_only:
        need(after!=scene.cursor.location,"3D 游标位置没有变化，未生成存档")
        # Native result changed only location, preserve raw rotation channels.
        expected_cursor=original_cursor.copy()
        expected_cursor.translation=after
        scene.cursor.location=after
        need(context_preserved(expected_cursor) and protected_signature(obj)==before and
             co_buffer(mesh).tobytes()==source[0].tobytes(),
             "原生游标吸附改变受保护场景或网格，未保存")
        return list(ids)
    # No original edit-mode conversion, weld or geometry operator. Write
    # exclusively the actual verified native result coordinates by original ID.
    for i in sorted(vertices):
        mesh.vertices[i].co=after[3*i:3*i+3]
    mesh.update();layer.update()
    need(co_buffer(mesh).tobytes()==after.tobytes() and protected_signature(obj)==before and context_preserved(),
         "原始网格受保护数据或场景改变，未保存")
    return list(ids)
