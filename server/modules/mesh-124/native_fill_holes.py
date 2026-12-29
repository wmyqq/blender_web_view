"""MESH-124 strict Blender-native Fill Holes adapter.

This leaf exposes one narrow, deterministic capability: fill exactly one
selected boundary edge loop with Blender's native ``bpy.ops.mesh.fill_holes``.
The operation runs on an isolated copy and the original mesh is updated only
after the native result satisfies the topology and coordinate contract.  No
HTTP route, menu, or shared CORE state is changed by this module.
"""
from __future__ import annotations

import collections
import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生 Fill Holes：" + message)


def _finite(mesh) -> bool:
    return all(
        math.isfinite(float(value)) and abs(float(value)) < 1e12
        for vertex in mesh.vertices
        for value in vertex.co
    )


def _validate_object(ob, data, *, editable, selectable, limit):
    _need(
        ob
        and ob.type == "MESH"
        and ob.mode == "OBJECT"
        and not ob.data.is_editmode
        and editable(ob)
        and selectable
        and ob.visible_get()
        and not ob.hide_select,
        "需要可见、可选的本地网格",
    )
    mesh = ob.data
    _need(not mesh.has_custom_normals and not mesh.shape_keys,
          "不支持自定义法线或形态键")
    _need(not mesh.uv_layers and not mesh.color_attributes,
          "当前叶范围不接受 UV 或颜色属性")
    _need(not any(mod.show_viewport for mod in ob.modifiers),
          "带活动视口修改器暂不支持")
    _need(
        max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
        and len(mesh.loops) <= limit * 4,
        "网格超过编辑上限",
    )
    _need(
        isinstance(data, dict)
        and set(data) == {"mode", "ids"}
        and data["mode"] == "e",
        "需要边模式",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 3 <= len(ids) <= 128
        and len(set(ids)) == len(ids)
        and all(type(index) is int and 0 <= index < len(mesh.edges) for index in ids),
        "需要 3 到 128 条不重复有效边",
    )
    for index in ids:
        edge = mesh.edges[index]
        _need(not edge.hide, "选择含隐藏边")
        _need(all(not mesh.vertices[vertex].hide for vertex in edge.vertices),
              "选择含隐藏顶点")
    _need(_finite(mesh), "网格含非有限或异常坐标")
    return mesh, ids


def _check_loop(bm, ids):
    """Return selected vertex ids for one visible boundary edge cycle."""
    bm.edges.ensure_lookup_table()
    bm.edges.index_update()
    edges = [bm.edges[index] for index in ids]
    _need(all(edge.is_valid and len(edge.link_faces) <= 1 for edge in edges),
          "选边必须是边界边或裸边")
    selected_vertices = set()
    neighbours = {}
    for edge in edges:
        a, b = edge.verts
        _need(a != b, "选边不能是自环")
        selected_vertices.update((a.index, b.index))
        neighbours.setdefault(a.index, set()).add(b.index)
        neighbours.setdefault(b.index, set()).add(a.index)
    _need(len(selected_vertices) == len(edges), "选边必须是简单闭环")
    _need(all(len(values) == 2 for values in neighbours.values()),
          "每个选中顶点必须连接恰好两条选边")
    seen = set()
    stack = [next(iter(selected_vertices))]
    while stack:
        current = stack.pop()
        if current in seen:
            continue
        seen.add(current)
        stack.extend(neighbours[current] - seen)
    _need(seen == selected_vertices, "选边必须构成一个连通闭环")
    # Reject a loop that already is an entire polygon: filling it would create
    # a duplicate coplanar face instead of closing a hole.
    selected_set = set(ids)
    _need(
        not any(
            set(edge.index for edge in face.edges) == selected_set
            for face in bm.faces
        ),
        "选择已由现有面完整封闭",
    )
    return selected_vertices


def _face_counter(mesh):
    return collections.Counter(
        tuple(sorted(int(index) for index in face.vertices))
        for face in mesh.polygons
    )


def apply_fill_holes_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Fill one selected boundary loop using Blender's native operator."""
    mesh, ids = _validate_object(ob, data, editable=editable,
                                 selectable=selectable, limit=limit)
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = [tuple(vertex.co) for vertex in mesh.vertices]
    before_faces = _face_counter(mesh)

    scratch_scene = bpy.data.scenes.new("Web Fill Holes Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Fill Holes Scratch", scratch_mesh)
    scratch_scene.collection.objects.link(scratch_object)
    view_layer = scratch_scene.view_layers[0]
    view_layer.objects.active = scratch_object
    scratch_object.select_set(True, view_layer=view_layer)
    try:
        with bpy.context.temp_override(
            scene=scratch_scene,
            view_layer=view_layer,
            active_object=scratch_object,
            object=scratch_object,
        ):
            _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
                  "无法进入隔离编辑模式")
            bm = bmesh.from_edit_mesh(scratch_mesh)
            selected_vertices = _check_loop(bm, ids)
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            for index in ids:
                bm.edges[index].select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.fill_holes("EXEC_DEFAULT", sides=0)
            _need("FINISHED" in result, "原生 Fill Holes 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                  "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges),
                 len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after[0] == before[0] and after[1] == before[1],
              "原生操作改变了已有点或边")
        _need(after[2] == before[2] + 1,
              "原生操作应恰好新增一个面")
        _need(after[3] == before[3] + len(selected_vertices),
              "新面循环数不符合闭环大小")
        _need(
            all(tuple(vertex.co) == before_coords[index]
                for index, vertex in enumerate(scratch_mesh.vertices)),
            "原生操作改变了已有点坐标",
        )
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        after_faces = _face_counter(scratch_mesh)
        delta = after_faces - before_faces
        _need(sum(delta.values()) == 1 and len(delta) == 1,
              "原生结果应只新增一个面")
        new_face_vertices = next(iter(delta))
        _need(set(new_face_vertices) == selected_vertices,
              "新增面顶点集合不等于选中闭环")

        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        current = (len(mesh.vertices), len(mesh.edges),
                   len(mesh.polygons), len(mesh.loops))
        _need(current == after, "回写计数不一致")
        return {
            "operator": "bpy.ops.mesh.fill_holes",
            "mode": "e",
            "sourceEdges": list(ids),
            "loopSize": len(selected_vertices),
            "before": list(before),
            "after": list(after),
            "faceVertices": list(new_face_vertices),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)