"""MESH-127 strict Blender-native Convex Hull adapter.

This leaf exposes one narrow capability: build the native convex hull of
exactly four non-coplanar loose vertices with Blender's
``bpy.ops.mesh.convex_hull``. The operation runs on an isolated copy and the
original mesh is updated only after the native result satisfies the topology,
coordinate, and finite-value contract. No HTTP route, menu, or shared CORE
state is changed by this module.
"""
from __future__ import annotations

import collections
import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生凸包：" + message)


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
        and data["mode"] == "v",
        "需要点模式",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and len(ids) == 4
        and len(set(ids)) == 4
        and all(type(index) is int and 0 <= index < len(mesh.vertices) for index in ids),
        "当前叶只接受四个不重复有效点",
    )
    _need(len(mesh.vertices) == 4 and len(mesh.edges) == 0 and len(mesh.polygons) == 0,
          "当前叶只接受四个裸点、不能已有边或面")
    for index in ids:
        vertex = mesh.vertices[index]
        _need(not vertex.hide, "选择含隐藏点")
    _need(_finite(mesh), "网格含非有限或异常坐标")
    return mesh, ids


def _check_scope(bm, ids):
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    verts = [bm.verts[index] for index in ids]
    _need(all(vertex.is_valid and not vertex.hide for vertex in verts),
          "选择含无效或隐藏点")
    _need(all(not vertex.link_edges and not vertex.link_faces for vertex in verts),
          "选择点不能已有拓扑连接")
    coords = [tuple(float(value) for value in vertex.co) for vertex in verts]
    _need(len(set(coords)) == 4, "四个点不能重合")
    a, b, c, d = [vertex.co for vertex in verts]
    volume6 = abs((b - a).dot((c - a).cross(d - a)))
    _need(math.isfinite(float(volume6)) and volume6 > 1e-9,
          "四个点必须非共面")
    return set(ids), coords


def _coordinate_counter(mesh):
    return collections.Counter(
        tuple(float(value) for value in vertex.co)
        for vertex in mesh.vertices
    )


def apply_convex_hull_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Build one tetrahedral convex hull from four loose vertices natively."""
    mesh, ids = _validate_object(ob, data, editable=editable,
                                 selectable=selectable, limit=limit)
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = _coordinate_counter(mesh)

    scratch_scene = bpy.data.scenes.new("Web Convex Hull Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Convex Hull Scratch", scratch_mesh)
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
            selected_ids, selected_coords = _check_scope(bm, ids)
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            for index in ids:
                bm.verts[index].select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.convex_hull(
                    "EXEC_DEFAULT",
                    delete_unused=False,
                    use_existing_faces=False,
                )
            _need("FINISHED" in result, "原生 Convex Hull 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                  "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges),
                 len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after == (4, 6, 4, 12),
              "原生结果应恰好生成四面体拓扑")
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        _need(all(len(face.vertices) == 3 for face in scratch_mesh.polygons),
              "原生结果面必须全部是三角形")
        _need(_coordinate_counter(scratch_mesh) == before_coords,
              "原生操作改变了已有点坐标")
        _need(set(range(len(scratch_mesh.vertices))) == selected_ids,
              "原生结果顶点集合不等于选择")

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
            "operator": "bpy.ops.mesh.convex_hull",
            "mode": "v",
            "sourceVertices": list(ids),
            "before": list(before),
            "after": list(after),
            "vertexCoordinates": [list(coord) for coord in selected_coords],
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)