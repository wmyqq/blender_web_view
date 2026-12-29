"""MESH-119 strict Blender-native Dissolve Faces adapter.

This leaf intentionally starts with one narrow, deterministic capability:
two adjacent triangles sharing one interior edge may be dissolved by
``bpy.ops.mesh.dissolve_faces``.  The operation runs on an isolated copy and
the original mesh is updated only after the native result satisfies the
quad/topology and coordinate contract.  No HTTP route or shared CORE file is
changed by this module.
"""
from __future__ import annotations

import math

import bmesh
import bpy


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生溶解面：" + message)


def _finite(mesh) -> bool:
    return all(math.isfinite(float(value)) and abs(float(value)) < 1e12
               for vertex in mesh.vertices for value in vertex.co)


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
    _need(isinstance(data, dict) and set(data) == {"mode", "ids"}
          and data["mode"] == "f", "需要面模式")
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and len(ids) == 2
        and len(set(ids)) == 2
        and all(type(index) is int and 0 <= index < len(mesh.polygons)
                for index in ids),
        "MESH-119 S0 只接受两个有效面",
    )
    for index in ids:
        face = mesh.polygons[index]
        _need(not face.hide, "选择含隐藏面")
        _need(all(not mesh.vertices[vertex_index].hide
                   for vertex_index in face.vertices),
              "选择含隐藏顶点")
    _need(_finite(mesh), "网格含非有限或异常坐标")
    return mesh, ids


def _validate_native_scope(bm, face_indices):
    bm.faces.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.verts.ensure_lookup_table()
    faces = [bm.faces[index] for index in face_indices]
    _need(all(face.is_valid and not face.hide for face in faces),
          "选择含无效或隐藏面")
    _need(all(len(face.verts) == 3 for face in faces),
          "当前叶只接受两个三角面")
    shared_edges = set(edge.index for edge in faces[0].edges) & set(
        edge.index for edge in faces[1].edges)
    _need(len(shared_edges) == 1,
          "两个面必须共享且只共享一条内部边")
    _need(len(set(faces[0].verts) | set(faces[1].verts)) == 4,
          "两个三角面必须组成四边面边界")
    _need(faces[0].material_index == faces[1].material_index
          and faces[0].smooth == faces[1].smooth,
          "相邻面材质或平滑状态不同")
    edge = bm.edges[next(iter(shared_edges))]
    _need(edge.is_valid and not edge.hide and len(edge.link_faces) == 2,
          "共享边必须是可见内部边")
    return faces, edge


def apply_dissolve_faces_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Dissolve two adjacent triangle faces using Blender's native operator."""
    mesh, ids = _validate_object(ob, data, editable=editable,
                                 selectable=selectable, limit=limit)
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = [tuple(vertex.co) for vertex in mesh.vertices]

    scratch_scene = bpy.data.scenes.new("Web Dissolve Face Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Dissolve Face Scratch", scratch_mesh)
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
            faces, _edge = _validate_native_scope(bm, ids)
            for element in (*bm.verts, *bm.edges, *bm.faces):
                element.select_set(False)
            for face in faces:
                face.select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.dissolve_faces(
                    "EXEC_DEFAULT", use_verts=False
                )
            _need("FINISHED" in result, "原生 Dissolve Faces 未完成")
            _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                  "无法结束隔离编辑模式")

        scratch_mesh.update()
        after = (len(scratch_mesh.vertices), len(scratch_mesh.edges),
                 len(scratch_mesh.polygons), len(scratch_mesh.loops))
        _need(after == (before[0], before[1] - 1, before[2] - 1, before[3] - 2),
              "原生结果应仅移除共享边并合并两个三角面")
        _need(all(tuple(vertex.co) == before_coords[index]
                  for index, vertex in enumerate(scratch_mesh.vertices)),
              "原生操作改变了已有点坐标")
        _need(_finite(scratch_mesh), "原生结果含非有限或异常坐标")
        _need(len(scratch_mesh.polygons) == 1
              and len(scratch_mesh.polygons[0].vertices) == 4,
              "原生结果不是一个四边面")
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
            "operator": "bpy.ops.mesh.dissolve_faces",
            "mode": "f",
            "sourceFaces": list(ids),
            "before": list(before),
            "after": list(after),
            "faceVertices": list(scratch_mesh.polygons[0].vertices),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
