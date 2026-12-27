"""Isolated Blender-native Recalculate Inside normals leaf for MESH-53.

This module deliberately does not wire the public worker or UI.  It accepts a
BMesh already isolated by the caller and only changes selected closed shells.
"""
import bmesh


def need(ok, message):
    if not ok:
        raise ValueError(message)


def _winding(face):
    return frozenset((loop.vert.index, loop.link_loop_next.vert.index)
                     for loop in face.loops)


def _volume6(group):
    origin = group[0].verts[0].co
    value = 0.0
    for face in group:
        vertices = [vert.co - origin for vert in face.verts]
        value += sum(vertices[0].dot(vertices[i].cross(vertices[i + 1]))
                     for i in range(1, len(vertices) - 1))
    return value


def native_normals_inside(bm, data, *, visible=True, has_custom_normals=False,
                          limit=2000):
    """Recalculate selected complete shells to inward-facing normals.

    The caller owns the disposable BMesh and persistence transaction.  This
    function is intentionally geometry-only and returns a receipt-like summary.
    """
    need(isinstance(data, dict) and data.get('mode') == 'f',
         '重算内侧法线需要面模式')
    need(visible and not has_custom_normals,
         '隐藏网格或自定义法线暂不支持重算')
    for sequence in (bm.verts, bm.edges, bm.faces):
        sequence.ensure_lookup_table()
        sequence.index_update()
    ids = data.get('ids')
    need(isinstance(ids, list) and 4 <= len(ids) <= limit and
         len(ids) == len(set(ids)) and
         all(type(i) is int and 0 <= i < len(bm.faces) for i in ids),
         '内侧法线选择已失效')
    wanted = [bm.faces[i] for i in ids]
    scope = set(wanted)
    need(all(face.calc_area() > 1e-10 and
             all(not vert.hide for vert in face.verts) and
             all(not edge.hide and edge.is_manifold and
                 all(linked in scope for linked in edge.link_faces)
                 for edge in face.edges)
            for face in wanted),
         '仅支持完整闭合、无隐藏边且无非流形边的选区')

    whole = list(bm.faces)
    before = [_winding(face) for face in whole]
    remaining = set(scope)
    components = []
    while remaining:
        seed = remaining.pop()
        group = [seed]
        for face in group:
            for edge in face.edges:
                for linked in edge.link_faces:
                    if linked in remaining:
                        remaining.remove(linked)
                        group.append(linked)
        components.append(group)

    bmesh.ops.recalc_face_normals(bm, faces=wanted)
    bm.normal_update()
    # Blender's inside mode is the inverse of the positive signed shell
    # convention used by the existing outside adapter.
    for group in components:
        if _volume6(group) > 1e-10:
            bmesh.ops.reverse_faces(bm, faces=group, flip_multires=True)
    bm.normal_update()

    need(all(_volume6(group) < -1e-10 for group in components),
         '壳体绕向或体积无法确认，未重算内侧法线')
    changed = [face for face, signature in zip(whole, before)
               if _winding(face) != signature]
    need(all(face in scope for face in changed),
         '未选面的绕向出现变化，未保存')
    need(changed, '选中的壳已经朝内，没有写入')
    return {
        'mode': 'f', 'method': 'INSIDE', 'selected': len(wanted),
        'shells': len(components), 'changed': [face.index for face in changed],
    }
