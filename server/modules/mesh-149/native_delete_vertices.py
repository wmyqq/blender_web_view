"""MESH-149 strict native selected-vertex deletion leaf.

Blender's VERT delete mode removes selected vertices and every incident edge,
face, and loop. Vertex IDs are only the pre-operation selection contract;
post-operation validation uses stable coordinate keys because Blender compacts
vertex indices after a deletion. No topology or attribute reconstruction is
performed.
"""
from collections import Counter
import math

import bpy
import bmesh

_MAX_SELECTION = 2000


def _need(value, message):
    if not value:
        raise ValueError("原生 Delete Vertices：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _vertex_keys(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertex_keys(mesh)
    return [tuple(sorted((keys[int(edge.vertices[0])], keys[int(edge.vertices[1])])))
            for edge in mesh.edges]


def _selection(mesh):
    return {
        "v": [element.index for element in mesh.vertices if element.select],
        "e": [element.index for element in mesh.edges if element.select],
        "f": [element.index for element in mesh.polygons if element.select],
    }


def _hidden(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertex_keys(mesh)
    return {
        "v": [keys[element.index] for element in mesh.vertices if element.hide],
        "e": [_edge_keys(mesh, keys)[element.index] for element in mesh.edges
              if element.hide],
        "f": [_face_key(mesh, polygon, keys) for polygon in mesh.polygons
              if polygon.hide],
    }


def _material_slots(mesh):
    return [slot.name if slot else None for slot in mesh.materials]


def _uv_names(mesh):
    return [layer.name for layer in mesh.uv_layers]


def _face_key(mesh, polygon, vertices=None):
    keys = vertices if vertices is not None else _vertex_keys(mesh)
    return tuple(sorted(keys[int(index)] for index in polygon.vertices))


def _face_uv_records(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertex_keys(mesh)
    state = []
    for polygon in mesh.polygons:
        corners_by_layer = []
        for layer in mesh.uv_layers:
            corners = []
            for loop_index in polygon.loop_indices:
                vertex_index = mesh.loops[loop_index].vertex_index
                uv = tuple(round(float(value), 8)
                           for value in layer.data[loop_index].uv)
                corners.append((keys[int(vertex_index)], uv))
            corners_by_layer.append(tuple(sorted(corners)))
        state.append((_face_key(mesh, polygon, keys), tuple(corners_by_layer)))
    return state


def _face_uv_state(mesh, vertices=None):
    return sorted(_face_uv_records(mesh, vertices))


def _face_material_records(mesh, vertices=None):
    return [(_face_key(mesh, polygon, vertices), int(polygon.material_index))
            for polygon in mesh.polygons]


def _face_material_state(mesh, vertices=None):
    return sorted(_face_material_records(mesh, vertices))


def _validate(ob, data, *, editable, selectable, limit):
    _need(
        ob is not None
        and ob.type == "MESH"
        and ob.mode == "OBJECT"
        and not ob.data.is_editmode
        and editable(ob)
        and selectable
        and ob.visible_get()
        and not ob.hide_select,
        "需要可见、可选的本地网格对象",
    )
    mesh = ob.data
    _need(not mesh.has_custom_normals and not mesh.shape_keys,
          "自定义法线或形态键尚不支持")
    _need(not any(mod.show_viewport for mod in ob.modifiers),
          "带活动视口修改器暂不支持")
    _need(
        max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
        and len(mesh.loops) <= limit * 4,
        "网格超过编辑上限",
    )
    _need(isinstance(data, dict) and set(data) == {"vertex_ids"},
          "需要 vertex_ids")
    ids = data["vertex_ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.vertices)
                for index in ids),
        "顶点选择已失效",
    )
    vertices = _vertex_keys(mesh)
    _need(all(all(math.isfinite(value) for value in key) for key in vertices),
          "网格包含非有限顶点坐标")
    _need(len(set(vertices)) == len(vertices),
          "网格包含重合顶点，无法安全保留属性身份")
    _need(not any(_hidden(mesh, vertices).values()),
          "含隐藏元素的网格暂不支持")
    _need(all(not mesh.vertices[index].hide for index in ids), "选中顶点隐藏")
    return mesh, list(ids), vertices


def apply_delete_vertices(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Delete selected vertices with native ``mesh.delete(VERT)`` only."""
    mesh, ids, before_vertices = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_edges = _edge_keys(mesh, before_vertices)
    before_faces = [_face_key(mesh, polygon, before_vertices)
                    for polygon in mesh.polygons]
    before_uv_names = _uv_names(mesh)
    before_uv_records = _face_uv_records(mesh, before_vertices)
    before_material_slots = _material_slots(mesh)
    before_material_records = _face_material_records(mesh, before_vertices)
    before_hidden = _hidden(mesh, before_vertices)
    selected_vertices = {before_vertices[index] for index in ids}
    removed_edge_ids = [
        index for index, edge_key in enumerate(before_edges)
        if any(vertex in selected_vertices for vertex in edge_key)
    ]
    removed_face_ids = [
        index for index, face_key in enumerate(before_faces)
        if any(vertex in selected_vertices for vertex in face_key)
    ]
    removed_edges = set(removed_edge_ids)
    removed_faces = set(removed_face_ids)
    surviving_edges = [edge for index, edge in enumerate(before_edges)
                       if index not in removed_edges]
    surviving_faces = [face for index, face in enumerate(before_faces)
                       if index not in removed_faces]
    surviving_uv = [state for index, state in enumerate(before_uv_records)
                    if index not in removed_faces]
    surviving_material = [state for index, state in enumerate(before_material_records)
                          if index not in removed_faces]
    surviving_vertices = [vertex for index, vertex in enumerate(before_vertices)
                          if index not in set(ids)]

    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
              "无法进入编辑模式")
        bpy.context.scene.tool_settings.mesh_select_mode = (True, False, False)
        bm = bmesh.from_edit_mesh(mesh)
        bm.verts.ensure_lookup_table()
        bm.edges.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        for element in bm.verts:
            element.select_set(False)
        for element in bm.edges:
            element.select_set(False)
        for element in bm.faces:
            element.select_set(False)
        for index in ids:
            bm.verts[index].select_set(True)
        bmesh.update_edit_mesh(mesh, destructive=False)
        result = bpy.ops.mesh.delete(type="VERT")
        _need("FINISHED" in result, "Blender 原生 VERT 删除未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise

    mesh.update()
    after_counts = _counts(mesh)
    after_vertices = _vertex_keys(mesh)
    after_edges = _edge_keys(mesh, after_vertices)
    after_faces = [_face_key(mesh, polygon, after_vertices)
                   for polygon in mesh.polygons]
    after_uv_names = _uv_names(mesh)
    after_uv = _face_uv_state(mesh, after_vertices)
    after_material_slots = _material_slots(mesh)
    after_material = _face_material_state(mesh, after_vertices)
    after_hidden = _hidden(mesh, after_vertices)
    _need(Counter(after_vertices) == Counter(surviving_vertices),
          "删除顶点后的坐标不匹配")
    _need(Counter(after_edges) == Counter(surviving_edges),
          "删除顶点后的边拓扑不匹配")
    _need(Counter(after_faces) == Counter(surviving_faces),
          "删除顶点后的面拓扑不匹配")
    _need(after_counts[0] == before_counts[0] - len(ids),
          "删除顶点计数不匹配")
    _need(after_counts[1] == before_counts[1] - len(removed_edge_ids),
          "删除顶点后的边计数不匹配")
    _need(after_counts[2] == before_counts[2] - len(removed_face_ids),
          "删除顶点后的面计数不匹配")
    _need(after_counts[3] == before_counts[3] - sum(
        len(before_faces[index]) for index in removed_face_ids),
          "删除顶点后的循环计数不匹配")
    _need(after_hidden == {
        "v": [], "e": [], "f": []
    } if not any(before_hidden.values()) else before_hidden,
          "删除顶点意外改变了隐藏状态")
    _need(after_uv_names == before_uv_names, "删除顶点意外改变了 UV 图层")
    _need(after_uv == sorted(surviving_uv),
          "删除顶点意外改写了剩余 UV")
    _need(after_material_slots == before_material_slots,
          "删除顶点意外改变了材质槽")
    _need(after_material == sorted(surviving_material),
          "删除顶点意外改写了剩余材质索引")
    return {
        "vertex_ids": ids,
        "selected_vertex_keys": list(selected_vertices),
        "removed_edge_ids": removed_edge_ids,
        "removed_face_ids": removed_face_ids,
        "removed_loops": sum(len(before_faces[index])
                              for index in removed_face_ids),
        "before_counts": list(before_counts),
        "after_counts": list(after_counts),
        "uv_layers": after_uv_names,
        "material_slots": after_material_slots,
        "selection": _selection(mesh),
    }
