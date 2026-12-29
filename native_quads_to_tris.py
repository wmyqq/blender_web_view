"""Blender-native Quads to Tris leaf for MESH-119.

This leaf deliberately has no CORE/HTTP wiring.  It calls Blender's own
``bpy.ops.mesh.quads_convert_to_tris`` on a private mesh/object copy and
returns bounded topology evidence.  The source object and mesh are never
mutated.
"""

import hashlib
import json

import bpy


QUAD_METHODS = (
    'BEAUTY',
    'FIXED',
    'FIXED_ALTERNATE',
    'SHORTEST_DIAGONAL',
    'LONGEST_DIAGONAL',
)


def need(condition, message):
    if not condition:
        raise ValueError(message)


def _finite(value):
    return float(value) == float(value) and abs(float(value)) != float('inf')


def _vec3(value):
    result = [float(value[index]) for index in range(3)]
    need(all(_finite(item) for item in result), '网格包含非有限坐标')
    return result


def _record(ob):
    mesh = ob.data
    vertices = [_vec3(vertex.co) for vertex in mesh.vertices]
    edges = [sorted((int(edge.vertices[0]), int(edge.vertices[1])))
             for edge in mesh.edges]
    faces = [list(map(int, polygon.vertices)) for polygon in mesh.polygons]
    return {
        'object': ob.name,
        'type': ob.type,
        'vertices': vertices,
        'edges': edges,
        'faces': faces,
        'materialIndices': [int(polygon.material_index)
                            for polygon in mesh.polygons],
        'vertexFlags': [
            {'hide': bool(getattr(vertex, 'hide', False)),
             'select': bool(getattr(vertex, 'select', False))}
            for vertex in mesh.vertices
        ],
        'edgeFlags': [
            {'seam': bool(getattr(edge, 'use_seam', False)),
             'sharp': bool(getattr(edge, 'use_edge_sharp', False))}
            for edge in mesh.edges
        ],
        'polygonFlags': [
            {'smooth': bool(getattr(polygon, 'use_smooth', False)),
             'hide': bool(getattr(polygon, 'hide', False))}
            for polygon in mesh.polygons
        ],
        'materialSlots': [slot.material.name if slot.material else None
                          for slot in mesh.materials],
        'uvLayers': [{
            'name': layer.name,
            'data': [[float(loop.uv[0]), float(loop.uv[1]),
                      bool(getattr(loop, 'select', False)),
                      bool(getattr(loop, 'pin_uv', False))]
                     for loop in layer.data],
        } for layer in mesh.uv_layers],
        'vertexCount': len(vertices),
        'edgeCount': len(edges),
        'faceCount': len(faces),
        'selected': bool(ob.select_get()),
    }


def _digest(record):
    encoded = json.dumps(record, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def _method(data):
    if data is None:
        return 'BEAUTY'
    need(isinstance(data, dict) and set(data) == {'quad_method'},
         '四边形三角化参数无效')
    method = data['quad_method']
    need(type(method) is str and method in QUAD_METHODS,
         '不支持的四边形三角化方法')
    return method


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH',
         '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and
         1 <= limit <= 1000000, '三角化预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下进行四边形三角化')
    need(not ob.hide_viewport and not ob.hide_get(),
         '隐藏网格对象不可三角化')
    need(not ob.hide_select, '禁止选择的网格对象不可三角化')
    need(ob.visible_get(), '当前视图不可见的网格对象不可三角化')
    need(ob.data.library is None and ob.library is None,
         '链接网格不可三角化')
    need(ob.data.users == 1, '共享网格不可三角化')
    need(not ob.data.shape_keys, '带形态键的网格不可三角化')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and
         len(ob.data.polygons) <= limit, '网格超过三角化预算')
    need(len(ob.data.vertices) > 0, '空网格不可三角化')
    need(all(_finite(value) for vertex in ob.data.vertices
             for value in vertex.co), '网格包含非有限坐标')


def native_quads_to_tris_object(ob, data=None, *, limit=30000):
    """Run native Quads to Tris on a scratch copy.

    ``data`` is either ``None`` (BEAUTY) or exactly
    ``{'quad_method': <one of QUAD_METHODS>}``.  The return value includes
    bounded topology/coordinate/UV/material-index/flags digests before and
    after, plus the resulting counts.  The source digest must remain equal.
    """
    method = _method(data)
    _authorize(ob, limit)
    before_record = _record(ob)
    before_digest = _digest(before_record)
    source_mesh = ob.data
    scratch = bpy.data.scenes.new('Web Quads To Tris Scratch')
    mesh = source_mesh.copy()
    probe = ob.copy()
    probe.data = mesh
    probe.name = 'Web Quads To Tris Scratch'
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    created_meshes = {mesh}
    try:
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            result = bpy.ops.object.mode_set(mode='EDIT')
            need('FINISHED' in result, '无法进入三角化隔离副本编辑模式')
            try:
                with bpy.context.temp_override(
                        scene=scratch, view_layer=layer,
                        active_object=probe, object=probe, edit_object=probe,
                        selected_objects=[probe], objects_in_mode=[probe],
                        objects_in_mode_unique_data=[probe]):
                    result = bpy.ops.mesh.select_all(action='SELECT')
                    need('FINISHED' in result, '无法选择三角化隔离网格')
                    result = bpy.ops.mesh.quads_convert_to_tris(
                        quad_method=method, ngon_method='BEAUTY')
                    need('FINISHED' in result,
                         'Blender 未能执行四边形三角化')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        after_record = _record(probe)
        after_digest = _digest(after_record)
        source_after_digest = _digest(_record(ob))
        need(before_digest == source_after_digest,
             '三角化意外修改源网格')
        need(after_record['faceCount'] >= before_record['faceCount'],
             '三角化结果面数异常')
        return {
            'method': method,
            'beforeDigest': before_digest,
            'afterDigest': after_digest,
            'sourceAfterDigest': source_after_digest,
            'unchanged': before_digest == source_after_digest,
            'sourceCounts': {
                'vertices': before_record['vertexCount'],
                'edges': before_record['edgeCount'],
                'faces': before_record['faceCount'],
            },
            'resultCounts': {
                'vertices': after_record['vertexCount'],
                'edges': after_record['edgeCount'],
                'faces': after_record['faceCount'],
            },
            'resultDigest': after_digest,
        }
    finally:
        for item in list(scratch.objects):
            if item.name in bpy.data.objects:
                bpy.data.objects.remove(item, do_unlink=True)
        for item in list(created_meshes):
            if item.name in bpy.data.meshes and item.users == 0:
                bpy.data.meshes.remove(item)
        if scratch.name in bpy.data.scenes:
            bpy.data.scenes.remove(scratch)


def native_quads_to_tris(ob, data=None, *, limit=30000):
    """Short alias for isolated leaf callers."""
    return native_quads_to_tris_object(ob, data, limit=limit)
