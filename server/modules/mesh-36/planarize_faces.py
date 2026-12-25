"""MESH36: native Blender Make Planar Faces, publishing only coordinates."""
from math import isfinite

import bpy
import bmesh


def need(ok, message):
    if not ok:
        raise ValueError(message)


def local(value):
    return (value.library is None and value.override_library is None and value.is_editable
            and not value.is_evaluated and not value.is_runtime_data and not value.is_missing)


def source(obj, *, editable, selectable, limit, preview=False):
    need(not preview, "预览帧不能进行面平面化")
    need(obj is not None and obj.type == 'MESH' and obj.data is not None and obj.mode == 'OBJECT'
         and bpy.context.mode == 'OBJECT' and not obj.data.is_editmode, "面平面化需要原始网格")
    mesh = obj.data
    need(local(obj) and local(mesh) and editable(obj) and selectable and obj.visible_get() and not obj.hide_select,
         "面平面化仅支持可见可选、独占的本地原始网格")
    # These settings can have extra semantics (modify other vertices, edit
    # custom data, update a shape key) outside this coordinate-only contract.
    need(not (obj.parent or obj.constraints or obj.animation_data or mesh.animation_data or mesh.shape_keys
              or obj.modifiers or mesh.has_custom_normals),
         "面平面化暂不支持父级、约束、动画、形态键、修改器或自定义角法线")
    need(not any(getattr(mesh, 'use_mirror_'+a, False) for a in ('x', 'y', 'z', 'topology')),
         "请关闭原生网格编辑对称后进行面平面化")
    tools = bpy.context.scene.tool_settings
    need(not (tools.use_mesh_automerge or tools.use_mesh_automerge_and_split or
              tools.use_transform_correct_face_attributes), "请关闭原生自动合并和面属性纠正后进行面平面化")
    need(0 < len(mesh.polygons) <= limit and len(mesh.vertices) <= limit and len(mesh.edges) <= limit
         and len(mesh.loops) <= limit*4, "网格没有可平面化的面或超出编辑上限")
    matrix = obj.matrix_world
    need(all(isfinite(v) and abs(v) <= 10000 for row in matrix for v in row)
         and matrix.to_3x3().determinant() > 1e-10, "面平面化要求有限正向可逆物体变换")
    return mesh


def planarize_faces_block(obj, *, editable, selectable, limit, preview=False):
    try:
        source(obj, editable=editable, selectable=selectable, limit=limit, preview=preview)
        return None
    except ValueError as e:
        return str(e)
    except (RuntimeError, TypeError, ReferenceError, IndexError, OverflowError):
        return "无法核验面平面化原始网格"


def ring(indices):
    """Same oriented polygon loop, invariant to a different first corner."""
    i = indices.index(min(indices))
    return indices[i:] + indices[:i]


def native(obj, mesh, coords, selected, touched):
    context = bpy.context
    scene = copy = probe = None
    try:
        scene = bpy.data.scenes.new('Web Planarize Scratch')
        copy = mesh.copy()
        copy.name = 'Web Planarize Scratch'
        vid = copy.attributes.new('Web Planarize Vertex', 'INT', 'POINT')
        vid_name = vid.name
        vid.data.foreach_set('value', range(len(coords)))
        fid = copy.attributes.new('Web Planarize Face', 'INT', 'FACE')
        fid_name = fid.name
        fid.data.foreach_set('value', range(len(mesh.polygons)))
        original_edges = sorted(tuple(sorted(e.vertices)) for e in mesh.edges)
        original_faces = tuple(ring(tuple(p.vertices)) for p in mesh.polygons)
        probe = bpy.data.objects.new('Web Planarize Scratch', copy)
        scene.collection.objects.link(probe)
        layer = scene.view_layers[0]
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        probe.matrix_world = obj.matrix_world.copy()
        layer.update()
        need(all(abs(a-b) <= 2e-6 for m1, m2 in zip(probe.matrix_world, obj.matrix_world) for a, b in zip(m1, m2)),
             "面平面化无法复现物体矩阵")
        scene.tool_settings.mesh_select_mode = (False, False, True)
        with context.temp_override(scene=scene, view_layer=layer, active_object=probe, object=probe):
            need(bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}, "无法进入隔离面编辑")
            try:
                bm = bmesh.from_edit_mesh(copy)
                verts = bm.verts.layers.int.get(vid_name)
                faces = bm.faces.layers.int.get(fid_name)
                need(verts is not None and faces is not None, "面平面化隔离索引无法核验")

                def check_topology():
                    by_vertex = {v[verts]: v for v in bm.verts}
                    by_face = {f[faces]: f for f in bm.faces}
                    need(len(bm.verts) == len(by_vertex) == len(coords) and
                         set(by_vertex) == set(range(len(coords))) and
                         len(bm.faces) == len(by_face) == len(original_faces) and
                         set(by_face) == set(range(len(original_faces))) and
                         sorted(tuple(sorted(v[verts] for v in e.verts)) for e in bm.edges) == original_edges and
                         all(ring(tuple(v[verts] for v in by_face[i].verts)) == face
                             for i, face in enumerate(original_faces)),
                         "原生面平面化改变点/边/面的索引或拓扑")
                    return by_vertex, by_face

                by_vertex, by_face = check_topology()
                need(all(tuple(by_vertex[i].co) == co for i, co in enumerate(coords)),
                     "面平面化隔离坐标与源不一致")
                need(not any(by_face[i].hide or any(v.hide for v in by_face[i].verts) or
                             any(e.hide for e in by_face[i].edges) for i in selected),
                     "面平面化的选区包含隐藏元素")
                for group in (bm.verts, bm.edges, bm.faces):
                    for element in group:
                        element.select = False
                for i in selected:
                    by_face[i].select_set(True)
                bm.faces.active = None
                bm.select_flush_mode()
                bm.select_history.clear()
                bmesh.update_edit_mesh(copy, loop_triangles=False, destructive=False)
                with context.temp_override(edit_object=probe):
                    need(bpy.ops.mesh.face_make_planar.poll(), "Blender 无法执行原生面平面化")
                    need(bpy.ops.mesh.face_make_planar('EXEC_DEFAULT', factor=1., repeat=1) == {'FINISHED'},
                         "Blender 未完成原生面平面化")
                # The operator may synchronize edit data. Re-read the current
                # BMesh and prove mappings before publishing anything.
                bm = bmesh.from_edit_mesh(copy)
                verts = bm.verts.layers.int.get(vid_name)
                faces = bm.faces.layers.int.get(fid_name)
                need(verts is not None and faces is not None, "原生面平面化丢失隔离索引")
                by_vertex, by_face = check_topology()
                need({f[faces] for f in bm.faces if f.select} == set(selected),
                     "原生面平面化改变面选区")
                need({v[verts] for v in bm.verts if v.select} == touched,
                     "原生面平面化扩展到选区之外")
                return tuple(tuple(by_vertex[i].co) for i in range(len(coords)))
            finally:
                if probe.mode == 'EDIT':
                    need(bpy.ops.object.mode_set(mode='OBJECT') == {'FINISHED'}, "无法退出隔离面编辑")
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if copy is not None:
            bpy.data.meshes.remove(copy)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def apply_planarize_faces(obj, data, *, editable, selectable, limit):
    mesh = source(obj, editable=editable, selectable=selectable, limit=limit)
    need(type(data) is dict and set(data) == {'mode', 'ids'} and data['mode'] == 'f'
         and type(data['ids']) is list and 1 <= len(data['ids']) <= len(mesh.polygons)
         and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in data['ids'])
         and len(set(data['ids'])) == len(data['ids']), "面平面化需要有效且不重复的原始面选区")
    selected = data['ids']
    touched = set()
    for f in selected:
        face = mesh.polygons[f]
        indices = tuple(face.vertices)
        need(len(indices) >= 3 and len(set(indices)) == len(indices) and all(0 <= i < len(mesh.vertices) for i in indices),
             "面平面化的选区包含无效面环")
        need(not (face.hide or any(mesh.vertices[i].hide for i in indices) or
                  any(mesh.edges[mesh.loops[i].edge_index].hide for i in face.loop_indices)),
             "面平面化的选区包含隐藏元素")
        touched.update(indices)
    coords = tuple(tuple(v.co) for v in mesh.vertices)
    need(all(isfinite(value) for point in coords for value in point), "面平面化原始坐标不是有限值")
    after = native(obj, mesh, coords, selected, touched)
    need(all(isfinite(value) for point in after for value in point), "原生面平面化返回了非有限坐标")
    moved = {i for i, (a, b) in enumerate(zip(coords, after)) if a != b}
    need(moved <= touched, "原生面平面化修改了选区外的点")
    # Do not create a checkpoint for a flat selection or a repeated command
    # that only produces float noise. Mixed/disconnected selections still use
    # the exact native results; no single-face convergence requirement.
    need(any(abs(a-b) > max(1e-7, max(abs(a), abs(b))*2e-7)
             for i in moved for a, b in zip(coords[i], after[i])),
         "所选面已平面化或无可分辨原生位移，未写入")
    # Web snapshots serialize raw cage coordinates at seven decimal places.
    # Count visible movement at the same precision, without rounding what is
    # written into Blender. Sub-display motion can accompany a real edit.
    displayed_moves = sum(any(round(a, 7) != round(b, 7) for a, b in zip(coords[i], after[i])) for i in moved)
    need(displayed_moves > 0, "所选面没有可分辨原生位移，未写入")
    for i in moved:
        mesh.vertices[i].co = after[i]
    mesh.update()
    return {'ids': selected.copy(), 'movedCount': displayed_moves}
