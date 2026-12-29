"""Blender-native Smooth Normals leaf for MESH-122.

The native mesh operator runs on a private copy with controlled custom split
normals.  The source mesh is never edited; the result reports loop-normal
digests separately from bounded topology/coordinate evidence.
"""

import hashlib
import json
import math

import bpy


def need(condition, message):
    if not condition:
        raise ValueError(message)


def _finite(value):
    return math.isfinite(float(value))


def _vec3(value):
    result = [float(value[index]) for index in range(3)]
    need(all(_finite(item) for item in result), '网格包含非有限数值')
    return result


def _record(ob):
    mesh = ob.data
    vertices = [_vec3(vertex.co) for vertex in mesh.vertices]
    edges = [sorted((int(edge.vertices[0]), int(edge.vertices[1])))
             for edge in mesh.edges]
    faces = [list(map(int, polygon.vertices)) for polygon in mesh.polygons]
    loop_normals = [_vec3(loop.normal) for loop in mesh.loops]
    return {
        'object': ob.name,
        'type': ob.type,
        'vertices': vertices,
        'edges': edges,
        'faces': faces,
        'loopNormals': loop_normals,
        'customNormals': bool(mesh.has_custom_normals),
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
        'materialSlots': [material.name if material else None
                          for material in mesh.materials],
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


def _digest(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def _geometry(record):
    return {key: value for key, value in record.items()
            if key not in {'vertices', 'loopNormals', 'vertexFlags',
                           'selected', 'object'}}


def _params(data):
    need(isinstance(data, dict) and set(data) == {'factor'},
         '平滑法线参数无效')
    factor = data['factor']
    need(type(factor) in (int, float) and not isinstance(factor, bool) and
         _finite(factor) and 0.0 <= float(factor) <= 1.0,
         'factor 必须是 0 到 1 之间的有限数值')
    return float(factor)


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH',
         '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and
         1 <= limit <= 1000000, '平滑法线预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下平滑法线')
    need(not ob.hide_viewport and not ob.hide_get(),
         '隐藏网格对象不可平滑法线')
    need(not ob.hide_select, '禁止选择的网格对象不可平滑法线')
    need(ob.visible_get(), '当前视图不可见的网格对象不可平滑法线')
    need(ob.data.library is None and ob.library is None,
         '链接网格不可平滑法线')
    need(ob.data.users == 1, '共享网格不可平滑法线')
    need(not ob.data.shape_keys, '带形态键的网格不可平滑法线')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and
         len(ob.data.polygons) <= limit, '网格超过平滑法线预算')
    need(len(ob.data.vertices) > 0 and len(ob.data.loops) > 0,
         '空网格不可平滑法线')
    need(ob.data.has_custom_normals,
         '需要受控的自定义分裂法线')
    need(all(_finite(value) for vertex in ob.data.vertices
             for value in vertex.co), '网格包含非有限坐标')


def native_smooth_normals_object(ob, data, *, limit=30000):
    """Run native smooth_normals with a bounded factor on a scratch copy."""
    factor = _params(data)
    _authorize(ob, limit)
    before_record = _record(ob)
    before_digest = _digest(before_record)
    before_loop_digest = _digest({'loopNormals': before_record['loopNormals']})
    before_vertex_digest = _digest({'vertices': before_record['vertices']})
    scratch = bpy.data.scenes.new('Web Smooth Normals Scratch')
    mesh = ob.data.copy()
    probe = ob.copy()
    probe.data = mesh
    probe.name = 'Web Smooth Normals Scratch'
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    created_meshes = {mesh}
    try:
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            result = bpy.ops.object.mode_set(mode='EDIT')
            need('FINISHED' in result, '无法进入平滑法线隔离副本编辑模式')
            try:
                with bpy.context.temp_override(
                        scene=scratch, view_layer=layer,
                        active_object=probe, object=probe, edit_object=probe,
                        selected_objects=[probe], objects_in_mode=[probe],
                        objects_in_mode_unique_data=[probe]):
                    result = bpy.ops.mesh.select_all(action='SELECT')
                    need('FINISHED' in result, '无法选择平滑法线隔离网格')
                    result = bpy.ops.mesh.smooth_normals(factor=factor)
                    need('FINISHED' in result,
                         'Blender 未能执行平滑法线')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        after_record = _record(probe)
        source_after_digest = _digest(_record(ob))
        need(before_digest == source_after_digest,
             '平滑法线意外修改源网格')
        need(_geometry(before_record) == _geometry(after_record),
             '平滑法线改变了拓扑、坐标或材质/UV标记')
        after_vertex_digest = _digest({'vertices': after_record['vertices']})
        need(before_vertex_digest == after_vertex_digest,
             '平滑法线改变了顶点坐标')
        after_loop_digest = _digest({'loopNormals': after_record['loopNormals']})
        return {
            'method': 'SMOOTH_NORMALS',
            'factor': factor,
            'beforeDigest': before_digest,
            'afterSourceDigest': source_after_digest,
            'beforeLoopDigest': before_loop_digest,
            'afterLoopDigest': after_loop_digest,
            'loopNormalsChanged': before_loop_digest != after_loop_digest,
            'unchanged': before_digest == source_after_digest,
            'geometryUnchanged': _geometry(before_record) == _geometry(after_record),
            'coordinatesUnchanged': before_vertex_digest == after_vertex_digest,
            'customNormals': bool(after_record['customNormals']),
            'sourceCounts': {
                'vertices': before_record['vertexCount'],
                'edges': before_record['edgeCount'],
                'faces': before_record['faceCount'],
                'loops': len(before_record['loopNormals']),
            },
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


def native_smooth_normals(ob, data, *, limit=30000):
    """Short alias for isolated leaf callers."""
    return native_smooth_normals_object(ob, data, limit=limit)
