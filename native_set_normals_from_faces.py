"""Blender-native Set Normals from Faces leaf for MESH-123."""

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
    return {
        'object': ob.name, 'type': ob.type, 'vertices': vertices,
        'edges': [sorted((int(edge.vertices[0]), int(edge.vertices[1]))) for edge in mesh.edges],
        'faces': [list(map(int, polygon.vertices)) for polygon in mesh.polygons],
        'loopNormals': [_vec3(loop.normal) for loop in mesh.loops],
        'customNormals': bool(mesh.has_custom_normals),
        'materialIndices': [int(p.material_index) for p in mesh.polygons],
        'vertexFlags': [{'hide': bool(getattr(v, 'hide', False)), 'select': bool(getattr(v, 'select', False))} for v in mesh.vertices],
        'edgeFlags': [{'seam': bool(getattr(e, 'use_seam', False)), 'sharp': bool(getattr(e, 'use_edge_sharp', False))} for e in mesh.edges],
        'polygonFlags': [{'smooth': bool(getattr(p, 'use_smooth', False)), 'hide': bool(getattr(p, 'hide', False))} for p in mesh.polygons],
        'materialSlots': [m.name if m else None for m in mesh.materials],
        'uvLayers': [{'name': layer.name, 'data': [[float(loop.uv[0]), float(loop.uv[1]), bool(getattr(loop, 'select', False)), bool(getattr(loop, 'pin_uv', False))] for loop in layer.data]} for layer in mesh.uv_layers],
        'vertexCount': len(vertices), 'edgeCount': len(mesh.edges), 'faceCount': len(mesh.polygons),
        'selected': bool(ob.select_get()),
    }


def _digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def _geometry(record):
    return {k: v for k, v in record.items() if k not in {'object', 'vertices', 'loopNormals', 'vertexFlags', 'selected'}}


def _params(data):
    need(isinstance(data, dict) and set(data) == {'keep_sharp'} and type(data['keep_sharp']) is bool,
         'keep_sharp 必须是布尔值')
    return data['keep_sharp']


def _authorize(ob, limit):
    need(ob is not None and getattr(ob, 'type', None) == 'MESH', '仅支持网格对象')
    need(isinstance(limit, int) and not isinstance(limit, bool) and 1 <= limit <= 1000000, '法线预算无效')
    need(ob.mode == 'OBJECT', '请在物体模式下从面设置法线')
    need(not ob.hide_viewport and not ob.hide_get(), '隐藏网格对象不可设置法线')
    need(not ob.hide_select, '禁止选择的网格对象不可设置法线')
    need(ob.visible_get(), '当前视图不可见的网格对象不可设置法线')
    need(ob.data.library is None and ob.library is None, '链接网格不可设置法线')
    need(ob.data.users == 1, '共享网格不可设置法线')
    need(not ob.data.shape_keys, '带形态键的网格不可设置法线')
    need(len(ob.data.vertices) <= limit and len(ob.data.edges) <= limit and len(ob.data.polygons) <= limit, '网格超过法线预算')
    need(len(ob.data.vertices) > 0 and len(ob.data.loops) > 0, '空网格不可设置法线')
    need(all(_finite(value) for vertex in ob.data.vertices for value in vertex.co), '网格包含非有限坐标')


def native_set_normals_from_faces_object(ob, data, *, limit=30000):
    keep_sharp = _params(data)
    _authorize(ob, limit)
    before = _record(ob); before_digest = _digest(before)
    before_loop = _digest({'loopNormals': before['loopNormals']})
    before_vertices = _digest({'vertices': before['vertices']})
    scratch = bpy.data.scenes.new('Web Set Normals From Faces Scratch')
    mesh = ob.data.copy(); probe = ob.copy(); probe.data = mesh; probe.name = 'Web Set Normals From Faces Scratch'; scratch.collection.objects.link(probe)
    layer = scratch.view_layers[0]; created_meshes = {mesh}
    try:
        layer.objects.active = probe; probe.select_set(True, view_layer=layer)
        with bpy.context.temp_override(scene=scratch, view_layer=layer, active_object=probe, object=probe):
            need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'), '无法进入法线隔离副本编辑模式')
            try:
                with bpy.context.temp_override(scene=scratch, view_layer=layer, active_object=probe, object=probe, edit_object=probe, selected_objects=[probe], objects_in_mode=[probe], objects_in_mode_unique_data=[probe]):
                    need('FINISHED' in bpy.ops.mesh.select_all(action='SELECT'), '无法选择法线隔离网格')
                    need('FINISHED' in bpy.ops.mesh.set_normals_from_faces(keep_sharp=keep_sharp), 'Blender 未能从面设置法线')
            finally:
                if probe.mode == 'EDIT': bpy.ops.object.mode_set(mode='OBJECT')
        after = _record(probe); source_after = _digest(_record(ob))
        need(before_digest == source_after, '设置法线意外修改源网格')
        need(_geometry(before) == _geometry(after), '设置法线改变了拓扑、坐标或材质/UV标记')
        after_vertices = _digest({'vertices': after['vertices']})
        need(before_vertices == after_vertices, '设置法线改变了顶点坐标')
        after_loop = _digest({'loopNormals': after['loopNormals']})
        return {'method': 'SET_NORMALS_FROM_FACES', 'keepSharp': keep_sharp, 'beforeDigest': before_digest, 'afterSourceDigest': source_after, 'beforeLoopDigest': before_loop, 'afterLoopDigest': after_loop, 'loopNormalsChanged': before_loop != after_loop, 'unchanged': before_digest == source_after, 'geometryUnchanged': _geometry(before) == _geometry(after), 'coordinatesUnchanged': before_vertices == after_vertices, 'sourceCounts': {'vertices': before['vertexCount'], 'edges': before['edgeCount'], 'faces': before['faceCount'], 'loops': len(before['loopNormals'])}}
    finally:
        for item in list(scratch.objects):
            if item.name in bpy.data.objects: bpy.data.objects.remove(item, do_unlink=True)
        for item in list(created_meshes):
            if item.name in bpy.data.meshes and item.users == 0: bpy.data.meshes.remove(item)
        if scratch.name in bpy.data.scenes: bpy.data.scenes.remove(scratch)


def native_set_normals_from_faces(ob, data, *, limit=30000):
    return native_set_normals_from_faces_object(ob, data, limit=limit)
