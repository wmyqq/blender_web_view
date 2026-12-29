"""MESH-125 strict Blender-native Dissolve Degenerate adapter.

This leaf exposes one narrow capability: dissolve exactly one selected,
zero-length loose edge with Blender's native
``bpy.ops.mesh.dissolve_degenerate``. The operation runs on an isolated copy
and the original mesh is updated only after the native result satisfies the
count, coordinate, and finite-value contract. No HTTP route, menu, or shared
CORE state is changed by this module.
"""
from __future__ import annotations

import collections
import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生退化溶解：" + message)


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
        and set(data) == {"mode", "ids", "threshold"}
        and data["mode"] == "e",
        "需要边模式和显式 threshold",
    )
    threshold = data["threshold"]
    _need(
        type(threshold) in (int, float)
        and math.isfinite(float(threshold))
        and 0.0 <= float(threshold) <= 1e6,
        "threshold 必须是 0 到 1e6 的有限数",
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
    return mesh, ids, float(threshold)


def _check_degenerate_edge(bm, edge_index: int, threshold: float):
    bm.edges.ensure_lookup_table()
    bm.edges.index_update()
    edge = bm.edges[edge_index]
    _need(edge.is_valid and not edge.hide, "选择含无效或隐藏边")
    _need(not edge.link_faces, "当前叶只接受没有面相邻的裸边")
    _need(len(edge.verts) == 2, "边必须有两个端点")
    _need(all(not vertex.hide for vertex in edge.verts),
          "选择含隐藏顶点")
    _need(all(len(vertex.link_edges) == 1 for vertex in edge.verts),
          "退化边端点不能连接其他边")
    a, b = edge.verts
    distance = (a.co - b.co).length
    _need(math.isfinite(float(distance)) and distance <= threshold,
          "选中边长度必须不超过 threshold")
    return edge, {a.index, b.index}, tuple(a.co)


def _coordinate_counter(mesh):
    return collections.Counter(
        tuple(float(value) for value in vertex.co)
        for vertex in mesh.vertices
    )


def apply_dissolve_degenerate_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Dissolve one isolated zero-length loose edge natively."""
    mesh, ids, threshold = _validate_object(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = _coordinate_counter(mesh)

    scratch_scene = bpy.data.scenes.new("Web Dissolve Degenerate Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Dissolve Degenerate Scratch", scratch_mesh)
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
            _edge, _vertices, removed_coordinate = _check_degenerate_edge(
                bm, ids[0], threshold
            )
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            bm.edges[ids[0]].select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.dissolve_degenerate(
                    "EXEC_DEFAULT", threshold=threshold
                )
            _need("FINISHED" in result, "原生 Dissolve Degenerate 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                  "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges),
                 len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after == (before[0] - 1, before[1] - 1, before[2], before[3]),
              "原生结果应仅移除一个退化端点和一条边")
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        after_coords = _coordinate_counter(scratch_mesh)
        _need(after_coords + collections.Counter({removed_coordinate: 1}) == before_coords,
              "原生结果坐标集合不符合单点退化溶解")
        _need(not (after_coords - before_coords),
              "原生结果新增了未预期的点坐标")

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
            "operator": "bpy.ops.mesh.dissolve_degenerate",
            "mode": "e",
            "sourceEdges": list(ids),
            "threshold": threshold,
            "before": list(before),
            "after": list(after),
            "removedCoordinate": list(removed_coordinate),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)