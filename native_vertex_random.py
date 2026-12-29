"""Blender-native Vertex Randomize leaf for MESH-121.

The native transform operator runs only on a private copy.  The leaf proves
that randomization changes coordinates, not topology or material/UV flags,
and never mutates the caller's source object.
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


def _digest(record):
    encoded = json.dumps(record, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def _topology(record):
    # Selection is an edit-mode control state, not mesh geometry.  The native
    # operator selects the scratch vertices before transforming them, so the
    # coordinate-only proof excludes that state while retaining topology,
    # material, UV, edge and polygon flags.
    return {key: value for key, value in record.items()
            if key not in {'vertices', 'vertexFlags', 'selected', 'object'}}


def _params(data):
    need(isinstance(data, dict) and set(data) == {'offset', 'uniform', 'seed'},
         '顶点随机化参数无效')
    offset, uniform, seed = data['offset'], data['uniform'], data['seed']
    need(type(offset) in (int, float) and not isinstance(offset, bool) and
         _finite(offset) and abs(float(offset)) <= 1000000,
         'offset 必须是有限数值')
    need(type(uniform) in (int, float) and not isinstance(uniform, bool) and
         _finite(uniform) and abs(float(uniform)) <= 1000000,
         'uniform 必须是有限数值')
    need(type(seed) is int and -(2 ** 31) <= seed <= 2 ** 31 - 1,
         'seed 必须是 32 位整数')
    return float(offset), float(uniform), seed


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH',
         '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and
         1 <= limit <= 1000000, '顶点随机化预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下随机化顶点')
    need(not ob.hide_viewport and not ob.hide_get(),
         '隐藏网格对象不可随机化顶点')
    need(not ob.hide_select, '禁止选择的网格对象不可随机化顶点')
    need(ob.visible_get(), '当前视图不可见的网格对象不可随机化顶点')
    need(ob.data.library is None and ob.library is None,
         '链接网格不可随机化顶点')
    need(ob.data.users == 1, '共享网格不可随机化顶点')
    need(not ob.data.shape_keys, '带形态键的网格不可随机化顶点')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and
         len(ob.data.polygons) <= limit, '网格超过顶点随机化预算')
    need(len(ob.data.vertices) > 0, '空网格不可随机化顶点')
    need(all(_finite(value) for vertex in ob.data.vertices
             for value in vertex.co), '网格包含非有限坐标')


def native_vertex_random_object(ob, data, *, limit=30000):
    """Run native ``vertex_random`` with normal fixed to zero on a scratch copy."""
    offset, uniform, seed = _params(data)
    _authorize(ob, limit)
    before_record = _record(ob)
    before_digest = _digest(before_record)
    scratch = bpy.data.scenes.new('Web Vertex Random Scratch')
    mesh = ob.data.copy()
    probe = ob.copy()
    probe.data = mesh
    probe.name = 'Web Vertex Random Scratch'
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    created_meshes = {mesh}
    try:
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            result = bpy.ops.object.mode_set(mode='EDIT')
            need('FINISHED' in result, '无法进入顶点随机化隔离副本编辑模式')
            try:
                with bpy.context.temp_override(
                        scene=scratch, view_layer=layer,
                        active_object=probe, object=probe, edit_object=probe,
                        selected_objects=[probe], objects_in_mode=[probe],
                        objects_in_mode_unique_data=[probe]):
                    result = bpy.ops.mesh.select_all(action='SELECT')
                    need('FINISHED' in result, '无法选择顶点随机化隔离网格')
                    result = bpy.ops.transform.vertex_random(
                        offset=offset, uniform=uniform, normal=0.0,
                        seed=seed, wait_for_input=False)
                    need('FINISHED' in result,
                         'Blender 未能执行顶点随机化')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        after_record = _record(probe)
        source_after_digest = _digest(_record(ob))
        need(before_digest == source_after_digest,
             '顶点随机化意外修改源网格')
        need(_topology(before_record) == _topology(after_record),
             '顶点随机化改变了拓扑或材质/UV标记')
        changed = before_record['vertices'] != after_record['vertices']
        need(changed or (offset == 0 and uniform == 0),
             '顶点随机化没有产生坐标结果')
        return {
            'method': 'VERTEX_RANDOM',
            'normal': 0.0,
            'offset': offset,
            'uniform': uniform,
            'seed': seed,
            'beforeDigest': before_digest,
            'afterSourceDigest': source_after_digest,
            'resultVertexDigest': _digest({'vertices': after_record['vertices']}),
            'unchanged': before_digest == source_after_digest,
            'coordinatesChanged': changed,
            'topologyUnchanged': _topology(before_record) == _topology(after_record),
            'sourceCounts': {
                'vertices': before_record['vertexCount'],
                'edges': before_record['edgeCount'],
                'faces': before_record['faceCount'],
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


def native_vertex_random(ob, data, *, limit=30000):
    """Short alias for isolated leaf callers."""
    return native_vertex_random_object(ob, data, limit=limit)
