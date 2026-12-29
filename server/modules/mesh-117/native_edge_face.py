"""MESH-117 strict Blender-native Make Edge/Face adapter.

The leaf deliberately supports only one visible, selectable, connected loop
of loose edges.  ``bpy.ops.mesh.edge_face_add`` remains the source of truth:
we run it on a scratch copy, verify the native result, and copy the mesh back
only after the topology and coordinate invariants pass.  No HTTP route, menu,
or shared CORE state is changed by this module.
"""
from __future__ import annotations

import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生 Make Edge/Face：" + message)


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
    _need(not mesh.has_custom_normals and not mesh.shape_keys, "不支持自定义法线或形态键")
    _need(not any(mod.show_viewport for mod in ob.modifiers), "带活动视口修改器暂不支持")
    _need(
        max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
        and len(mesh.loops) <= limit * 4,
        "网格超过编辑上限",
    )
    _need(
        isinstance(data, dict) and set(data) == {"mode", "ids"} and data["mode"] == "e",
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
        _need(all(not mesh.vertices[vertex].hide for vertex in edge.vertices), "选择含隐藏顶点")
    return mesh, ids


def _check_loop(bm, ids):
    """Return the selected vertex ids for one connected loose-edge cycle."""
    edges = [bm.edges[index] for index in ids]
    _need(all(edge.is_valid and not edge.link_faces for edge in edges), "仅支持没有面相邻的裸边环")
    selected_vertices = set()
    neighbours = {}
    for edge in edges:
        a, b = edge.verts
        selected_vertices.update((a.index, b.index))
        neighbours.setdefault(a.index, set()).add(b.index)
        neighbours.setdefault(b.index, set()).add(a.index)
    _need(len(selected_vertices) == len(edges), "选边必须是简单闭环")
    _need(all(len(values) == 2 for values in neighbours.values()), "每个选中顶点必须连接恰好两条选边")
    seen = set()
    stack = [next(iter(selected_vertices))]
    while stack:
        current = stack.pop()
        if current in seen:
            continue
        seen.add(current)
        stack.extend(neighbours[current] - seen)
    _need(seen == selected_vertices, "选边必须构成一个连通闭环")
    return selected_vertices


def _finite(mesh):
    return all(math.isfinite(float(value)) and abs(float(value)) < 1e12 for vertex in mesh.vertices for value in vertex.co)


def apply_make_edge_face_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Create one face from a single loose edge cycle using Blender's operator."""
    mesh, ids = _validate_object(ob, data, editable=editable, selectable=selectable, limit=limit)
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = [tuple(vertex.co) for vertex in mesh.vertices]

    scratch_scene = bpy.data.scenes.new("Web Make Edge Face Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Make Edge Face Scratch", scratch_mesh)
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
            _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"), "无法进入隔离编辑模式")
            bm = bmesh.from_edit_mesh(scratch_mesh)
            bm.edges.ensure_lookup_table()
            bm.edges.index_update()
            selected_vertices = _check_loop(bm, ids)
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            for index in ids:
                bm.edges[index].select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.edge_face_add("EXEC_DEFAULT")
            _need("FINISHED" in result, "原生 Make Edge/Face 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"), "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges), len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after[:2] == before[:2], "原生操作改变了已有点或边")
        _need(after[2] == before[2] + 1, "原生操作应恰好新增一个面")
        _need(after[3] == before[3] + len(selected_vertices), "新面循环数不符合闭环大小")
        _need(
            all(tuple(vertex.co) == before_coords[index] for index, vertex in enumerate(scratch_mesh.vertices)),
            "原生操作改变了已有点坐标",
        )
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        new_faces = [face for face in scratch_mesh.polygons if not face.hide]
        _need(len(new_faces) == before[2] + 1, "原生结果面数量异常")
        new_face = new_faces[-1]
        _need(set(new_face.vertices) == selected_vertices, "新面顶点集合不等于选中闭环")
        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        current = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
        _need(current == after, "回写计数不一致")
        return {
            "mode": "e",
            "sourceEdges": list(ids),
            "loopSize": len(selected_vertices),
            "before": list(before),
            "after": list(after),
            "faceVertices": list(new_face.vertices),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
