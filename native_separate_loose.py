"""Blender-native Separate Loose Parts leaf for MESH-118.

This module deliberately has no CORE/HTTP wiring.  It runs Blender's own
``bpy.ops.mesh.separate(type='LOOSE')`` on a private copy of the requested
mesh, then returns deterministic digests of the resulting parts.  The source
object, mesh, selection, and saved file are never edited.
"""

import hashlib
import json

import bpy


def need(condition, message):
    if not condition:
        raise ValueError(message)


def _finite(value):
    return float(value) == float(value) and abs(float(value)) != float("inf")


def _vec3(value):
    result = [float(value[i]) for i in range(3)]
    need(all(_finite(item) for item in result), '网格包含非有限坐标')
    return result


def _mesh_record(mesh):
    """Return a bounded topology/coords/UV/material/flags proof record."""
    verts = [_vec3(vertex.co) for vertex in mesh.vertices]
    edges = [sorted((int(edge.vertices[0]), int(edge.vertices[1])))
             for edge in mesh.edges]
    faces = [list(map(int, polygon.vertices)) for polygon in mesh.polygons]
    material_indices = [int(polygon.material_index) for polygon in mesh.polygons]
    vertex_flags = [{'hide': bool(getattr(vertex, 'hide', False)),
                     'select': bool(getattr(vertex, 'select', False))}
                    for vertex in mesh.vertices]
    edge_flags = [{'seam': bool(getattr(edge, 'use_seam', False)),
                   'sharp': bool(getattr(edge, 'use_edge_sharp', False))}
                  for edge in mesh.edges]
    polygon_flags = [{'smooth': bool(getattr(polygon, 'use_smooth', False)),
                      'hide': bool(getattr(polygon, 'hide', False))}
                     for polygon in mesh.polygons]
    uv_layers = []
    for layer in mesh.uv_layers:
        uv_layers.append({
            'name': layer.name,
            'data': [[float(loop.uv[0]), float(loop.uv[1]),
                      bool(getattr(loop, 'select', False)),
                      bool(getattr(loop, 'pin_uv', False))]
                     for loop in layer.data],
        })
    return {
        'name': mesh.name,
        'vertices': verts,
        'edges': edges,
        'faces': faces,
        'materialIndices': material_indices,
        'vertexFlags': vertex_flags,
        'edgeFlags': edge_flags,
        'polygonFlags': polygon_flags,
        'materialSlots': [slot.material.name if slot.material else None
                          for slot in mesh.materials],
        'uvLayers': uv_layers,
        'vertexCount': len(verts),
        'edgeCount': len(edges),
        'faceCount': len(faces),
    }


def _object_record(ob):
    record = _mesh_record(ob.data)
    record.update({
        'object': ob.name,
        'type': ob.type,
        'location': _vec3(ob.location),
        'rotation': [float(item) for item in ob.rotation_euler],
        'scale': _vec3(ob.scale),
        'hideViewport': bool(ob.hide_viewport),
        'hideRender': bool(ob.hide_render),
        'selected': bool(ob.select_get()),
    })
    return record


def _digest(record):
    encoded = json.dumps(record, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def _part(record):
    return {
        'name': record['object'],
        'digest': _digest(record),
        'counts': {
            'vertices': record['vertexCount'],
            'edges': record['edgeCount'],
            'faces': record['faceCount'],
        },
        'vertices': record['vertices'],
        'edges': record['edges'],
        'faces': record['faces'],
        'materialIndices': record['materialIndices'],
        'vertexFlags': record['vertexFlags'],
        'edgeFlags': record['edgeFlags'],
        'polygonFlags': record['polygonFlags'],
        'materialSlots': record['materialSlots'],
        'uvLayers': record['uvLayers'],
    }


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH',
         '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and
         1 <= limit <= 1000000, '分离预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下分离松散部件')
    need(not ob.hide_viewport and not ob.hide_get(),
         '隐藏网格对象不可分离')
    need(not ob.hide_select, '禁止选择的网格对象不可分离')
    need(ob.visible_get(), '当前视图不可见的网格对象不可分离')
    need(ob.data.library is None and ob.library is None,
         '链接网格不可分离')
    need(ob.data.users == 1, '共享网格不可分离')
    need(not ob.data.shape_keys, '带形态键的网格不可分离')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and
         len(ob.data.polygons) <= limit, '网格超过分离预算')
    need(len(ob.data.vertices) > 0, '空网格不可分离')
    need(all(_finite(value) for vertex in ob.data.vertices
             for value in vertex.co), '网格包含非有限坐标')


def native_separate_loose_object(ob, *, limit=30000):
    """Separate loose components on a disposable native Blender copy.

    ``ob`` must be a local, single-user mesh in OBJECT mode.  The return value
    contains the source digest before/after and bounded per-part records for
    topology, coordinates, UV, material indices, and flags.  A caller can
    compare the two source digests to prove zero-write behavior.
    """
    _authorize(ob, limit)
    before_record = _object_record(ob)
    before_digest = _digest(before_record)
    source_mesh = ob.data
    scratch = bpy.data.scenes.new('Web Separate Loose Scratch')
    mesh = source_mesh.copy()
    probe = ob.copy()
    probe.data = mesh
    probe.name = 'Web Separate Loose Scratch'
    scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]
    created_meshes = {mesh}
    try:
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer,
                                       active_object=probe, object=probe):
            result = bpy.ops.object.mode_set(mode='EDIT')
            need('FINISHED' in result, '无法进入隔离副本编辑模式')
            try:
                with bpy.context.temp_override(scene=scratch,
                                               view_layer=layer,
                                               active_object=probe,
                                               object=probe,
                                               edit_object=probe,
                                               selected_objects=[probe],
                                               objects_in_mode=[probe],
                                               objects_in_mode_unique_data=[probe]):
                    result = bpy.ops.mesh.select_all(action='SELECT')
                    need('FINISHED' in result, '无法选择隔离网格')
                    result = bpy.ops.mesh.separate(type='LOOSE')
                    need('FINISHED' in result, 'Blender 未能分离松散部件')
            finally:
                if probe.mode == 'EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        objects = sorted(list(scratch.objects), key=lambda item: item.name)
        need(objects, '原生分离未返回部件')
        for item in objects:
            need(item.type == 'MESH', '原生分离返回了非网格部件')
            created_meshes.add(item.data)
        parts = [_part(_object_record(item)) for item in objects]
        after_record = _object_record(ob)
        after_digest = _digest(after_record)
        need(before_digest == after_digest, '分离松散部件意外修改源网格')
        need(sum(item['counts']['vertices'] for item in parts) ==
             before_record['vertexCount'], '分离结果顶点数量不一致')
        return {
            'method': 'LOOSE',
            'object': ob.name,
            'partCount': len(parts),
            'parts': parts,
            'beforeDigest': before_digest,
            'afterDigest': after_digest,
            'unchanged': before_digest == after_digest,
            'sourceCounts': {
                'vertices': before_record['vertexCount'],
                'edges': before_record['edgeCount'],
                'faces': before_record['faceCount'],
            },
        }
    finally:
        # Remove all scratch objects first, then every copied mesh.  Never
        # unlink or remove the caller's original object/data.
        for item in list(scratch.objects):
            if item.name in bpy.data.objects:
                bpy.data.objects.remove(item, do_unlink=True)
        for item in list(created_meshes):
            if item.name in bpy.data.meshes and item.users == 0:
                bpy.data.meshes.remove(item)
        if scratch.name in bpy.data.scenes:
            bpy.data.scenes.remove(scratch)


def native_separate_loose(ob, *, limit=30000):
    """Short alias kept for leaf callers and isolated tests."""
    return native_separate_loose_object(ob, limit=limit)
