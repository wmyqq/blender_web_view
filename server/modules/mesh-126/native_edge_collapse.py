"""MESH-126 strict Blender-native Edge Collapse adapter.

This leaf exposes one narrow capability: collapse exactly one selected,
non-degenerate loose edge with Blender's native
``bpy.ops.mesh.edge_collapse``. The operation runs on an isolated copy and
the original mesh is updated only after the native result satisfies the
count, midpoint, and finite-value contract. No HTTP route, menu, or shared
CORE state is changed by this module.
"""
from __future__ import annotations

import collections
import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生边塌陷：" + message)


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
        and len(ids) == 1
        and all(type(index) is int and 0 <= index < len(mesh.edges) for index in ids),
        "当前叶只接受一条有效边",
    )
    edge = mesh.edges[ids[0]]
    _need(not edge.hide, "选择含隐藏边")
    _need(all(not mesh.vertices[vertex].hide for vertex in edge.vertices),
          "选择含隐藏顶点")
    _need(_finite(mesh), "网格含非有限或异常坐标")
    return mesh, ids


def _check_edge(bm, edge_index: int):
    bm.edges.ensure_lookup_table()
    bm.edges.index_update()
    edge = bm.edges[edge_index]
    _need(edge.is_valid and not edge.hide, "选择含无效或隐藏边")
    _need(not edge.link_faces, "当前叶只接受没有面相邻的裸边")
    _need(all(not vertex.hide for vertex in edge.verts),
          "选择含隐藏顶点")
    _need(all(len(vertex.link_edges) == 1 for vertex in edge.verts),
          "边端点不能连接其他边")
    a, b = edge.verts
    a_coord = tuple(float(value) for value in a.co)
    b_coord = tuple(float(value) for value in b.co)
    _need(a_coord != b_coord, "当前叶不接受零长度边")
    midpoint = tuple((a_coord[index] + b_coord[index]) / 2.0 for index in range(3))
    return edge, a_coord, b_coord, midpoint


def _coordinate_counter(mesh):
    return collections.Counter(
        tuple(float(value) for value in vertex.co)
        for vertex in mesh.vertices
    )


def apply_edge_collapse_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Collapse one isolated loose edge using Blender's native operator."""
    mesh, ids = _validate_object(ob, data, editable=editable,
                                 selectable=selectable, limit=limit)
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = _coordinate_counter(mesh)

    scratch_scene = bpy.data.scenes.new("Web Edge Collapse Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Edge Collapse Scratch", scratch_mesh)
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
            _edge, a_coord, b_coord, midpoint = _check_edge(bm, ids[0])
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            bm.edges[ids[0]].select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.edge_collapse("EXEC_DEFAULT")
            _need("FINISHED" in result, "原生 Edge Collapse 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                  "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges),
                 len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after == (before[0] - 1, before[1] - 1, before[2], before[3]),
              "原生结果应仅移除一个点和一条边")
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        after_coords = _coordinate_counter(scratch_mesh)
        _need(
            after_coords + collections.Counter({a_coord: 1, b_coord: 1})
            == before_coords + collections.Counter({midpoint: 1}),
            "原生结果坐标集合不符合中点塌陷",
        )
        _need(after_coords[midpoint] >= 1,
              "原生结果缺少端点中点")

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
            "operator": "bpy.ops.mesh.edge_collapse",
            "mode": "e",
            "sourceEdges": list(ids),
            "before": list(before),
            "after": list(after),
            "midpoint": list(midpoint),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)