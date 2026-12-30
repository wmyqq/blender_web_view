"""Blender-native Separate by Material leaf for MESH-120.

This leaf has no CORE/HTTP wiring.  Blender's own
``bpy.ops.mesh.separate(type='MATERIAL')`` runs on a private copy, and the
source object is verified unchanged by a bounded digest before/after.
"""

import hashlib
import json

import bpy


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


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH',
         '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and
         1 <= limit <= 1000000, '材质分离预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下按材质分离')
    need(not ob.hide_viewport and not ob.hide_get(),
         '隐藏网格对象不可按材质分离')
    need(not ob.hide_select, '禁止选择的网格对象不可按材质分离')
    need(ob.visible_get(), '当前视图不可见的网格对象不可按材质分离')
    need(ob.data.library is None and ob.library is None,
         '链接网格不可按材质分离')
    need(ob.data.users == 1, '共享网格不可按材质分离')
    need(not ob.data.shape_keys, '带形态键的网格不可按材质分离')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and
         len(ob.data.polygons) <= limit, '网格超过材质分离预算')
    need(len(ob.data.vertices) > 0, '空网格不可按材质分离')
    need(len(ob.data.materials) > 0, '网格没有材质槽')
    need(all(0 <= polygon.material_index < len(ob.data.materials)
             for polygon in ob.data.polygons), '网格材质索引无效')
    need(all(_finite(value) for vertex in ob.data.vertices
             for value in vertex.co), '网格包含非有限坐标')


def native_separate_material_object(ob, *, limit=30000):
    """Separate material regions on a disposable native Blender copy."""
    _authorize(ob, limit)
    before_record = _record(ob)
    before_digest = _digest(before_record)
    source_mesh = ob.data
    scratch = bpy.data.scenes.new('Web Separate Material Scratch')
    mesh = source_mesh.copy()
    probe = ob.copy()
    probe.data = mesh
    probe.name = 'Web Separate Material Scratch'
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    created_meshes = {mesh}
    try:
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            result = bpy.ops.object.mode_set(mode='EDIT')
            need('FINISHED' in result, '无法进入材质分离隔离副本编辑模式')
            try:
                with bpy.context.temp_override(
                        scene=scratch, view_layer=layer,
                        active_object=probe, object=probe, edit_object=probe,
                        selected_objects=[probe], objects_in_mode=[probe],
                        objects_in_mode_unique_data=[probe]):
                    result = bpy.ops.mesh.select_all(action='SELECT')
                    need('FINISHED' in result, '无法选择材质分离隔离网格')
                    result = bpy.ops.mesh.separate(type='MATERIAL')
                    need('FINISHED' in result,
                         'Blender 未能按材质分离网格')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        objects = sorted(list(scratch.objects), key=lambda item: item.name)
        need(objects, '原生材质分离未返回部件')
        for item in objects:
            need(item.type == 'MESH', '原生材质分离返回了非网格部件')
            created_meshes.add(item.data)
        parts = [_record(item) for item in objects]
        source_after_digest = _digest(_record(ob))
        need(before_digest == source_after_digest,
             '材质分离意外修改源网格')
        need(sum(part['faceCount'] for part in parts) ==
             before_record['faceCount'], '材质分离结果面数量不一致')
        return {
            'method': 'MATERIAL',
            'object': ob.name,
            'partCount': len(parts),
            'parts': [{
                'name': part['object'],
                'digest': _digest(part),
                'counts': {
                    'vertices': part['vertexCount'],
                    'edges': part['edgeCount'],
                    'faces': part['faceCount'],
                },
                'materialIndices': part['materialIndices'],
                'materialSlots': part['materialSlots'],
            } for part in parts],
            'beforeDigest': before_digest,
            'afterSourceDigest': source_after_digest,
            'unchanged': before_digest == source_after_digest,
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


def native_separate_material(ob, *, limit=30000):
    """Short alias for isolated leaf callers."""
    return native_separate_material_object(ob, limit=limit)
