"""Isolated Blender-native Recalculate Inside normals leaf for MESH-53.

The public worker/CORE wiring is intentionally out of scope.  The primary
entrypoint uses Blender's own ``normals_make_consistent(inside=True)`` on a
private scene copy, so open folded sheets are valid and planar no-ops stay
unchanged.
"""
import bpy
import bmesh


def need(ok, message):
    if not ok:
        raise ValueError(message)


def _winding(face):
    return frozenset((loop.vert.index, loop.link_loop_next.vert.index)
                     for loop in face.loops)


def _ids(data, count, limit):
    need(isinstance(data, dict) and data.get('mode') == 'f',
         '重算内侧法线需要面模式')
    values = data.get('ids')
    need(isinstance(values, list) and 1 <= len(values) <= limit and
         len(values) == len(set(values)) and
         all(type(i) is int and 0 <= i < count for i in values),
         '内侧法线选择已失效')
    return values


def native_normals_inside_object(ob, data, *, limit=2000):
    """Run Blender's native inside-normal operator on a disposable copy.

    The source object is never put into Edit Mode or mutated.  ``ids`` is the
    source polygon index list.  The operator may legitimately return a no-op
    for one planar face or coplanar neighbors; that is a successful, unchanged
    receipt rather than an error.
    """
    need(ob is not None and ob.type == 'MESH' and ob.visible_get(),
         '隐藏网格或非网格对象暂不支持重算')
    need(not ob.data.has_custom_normals and not any(m.type == 'MULTIRES'
         for m in ob.modifiers),
         '自定义法线或多级细分暂不支持重算')
    ids = _ids(data, len(ob.data.polygons), limit)
    source = ob.data
    mesh = source.copy()
    scratch = bpy.data.scenes.new('Web Normals Inside Scratch')
    probe = bpy.data.objects.new('Web Normals Inside Scratch', mesh)
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    layer.objects.active = probe
    probe.select_set(True, view_layer=layer)
    try:
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),
                 '无法创建内侧法线隔离副本')
            try:
                bm = bmesh.from_edit_mesh(mesh)
                bm.faces.ensure_lookup_table(); bm.faces.index_update()
                for face in bm.faces:
                    face.select = False
                for index in ids:
                    face = bm.faces[index]
                    need(not face.hide and face.calc_area() > 1e-10,
                         '选中面隐藏、退化或不存在')
                    face.select = True
                bm.select_flush_mode()
                # Blender's operator can arbitrarily flip an isolated planar
                # face.  The web contract treats a face/grid with no adjacent
                # non-coplanar geometry as a truthful no-op.
                bm.normal_update()
                non_coplanar = any(
                    abs(face.normal.dot(other.normal)) < 0.999999
                    for face in bm.faces if face.select
                    for edge in face.edges
                    for other in edge.link_faces if other is not face)
                before = [_winding(face) for face in bm.faces]
                if not non_coplanar:
                    return {'mode': 'f', 'method': 'INSIDE',
                            'selected': len(ids), 'changed': [], 'noop': True}
                with bpy.context.temp_override(edit_object=probe):
                    result = bpy.ops.mesh.normals_make_consistent(inside=True)
                need('FINISHED' in result, 'Blender 未能计算内侧法线')
                bmesh.update_edit_mesh(mesh, loop_triangles=False,
                                       destructive=False)
                after = [_winding(face) for face in bm.faces]
                changed = [i for i, (a, b) in enumerate(zip(before, after))
                           if a != b]
                need(all(i in ids for i in changed),
                     '未选面的绕向出现变化，未保存')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        return {'mode': 'f', 'method': 'INSIDE', 'selected': len(ids),
                'changed': changed, 'noop': not bool(changed)}
    finally:
        bpy.data.objects.remove(probe, do_unlink=True)
        bpy.data.meshes.remove(mesh)
        bpy.data.scenes.remove(scratch)


def native_normals_inside(bm, data, *, visible=True, has_custom_normals=False,
                          limit=2000):
    """Compatibility low-level helper for an already isolated BMesh.

    Use ``native_normals_inside_object`` for production.  This helper only
    performs the same native operator through a temporary Mesh/Object wrapper.
    """
    need(visible and not has_custom_normals, '隐藏网格或自定义法线暂不支持重算')
    mesh = bpy.data.meshes.new('Web Normals Inside BMesh Input')
    bm.to_mesh(mesh)
    obj = bpy.data.objects.new('Web Normals Inside BMesh Input', mesh)
    bpy.context.scene.collection.objects.link(obj)
    try:
        receipt = native_normals_inside_object(obj, data, limit=limit)
        return receipt
    finally:
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(mesh)
