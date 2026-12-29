"""MESH-115 strict native face-boundary split adapter.

``bpy.ops.mesh.split`` is deliberately kept behind a small, isolated leaf
adapter.  Blender's operator duplicates the boundary of the selected face
without changing the face itself; this module only accepts one visible,
manifold triangle or quad and verifies the resulting topology before writing
it back.  It does not add an HTTP route or a CORE/UI capability entry.
"""
from __future__ import annotations

import bpy
import bmesh
import math


def _need(value: bool, message: str) -> None:
    if not value:
        raise ValueError("原生拆分面边界：" + message)


def _validate(ob, data, *, editable, selectable, limit):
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
        isinstance(data, dict)
        and set(data) == {"mode", "ids"}
        and data["mode"] == "f",
        "需要面模式",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and len(ids) == 1
        and type(ids[0]) is int
        and 0 <= ids[0] < len(mesh.polygons),
        "仅支持一个有效面",
    )
    face = mesh.polygons[ids[0]]
    _need(not face.hide and len(face.vertices) in (3, 4), "仅支持可见三角面或四边面")
    _need(
        all(not mesh.vertices[index].hide for index in face.vertices),
        "选择含隐藏顶点",
    )
    return mesh, ids[0]


def apply_split_native(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Split one selected manifold triangle/quad with Blender's native op.

    The operation is evaluated on a scratch copy so validation failures and
    Blender poll/runtime errors cannot partially mutate the caller's mesh.
    The scratch result is copied back only after topology and coordinate
    invariants pass.
    """

    mesh, face_id = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    before_coords = [tuple(vertex.co) for vertex in mesh.vertices]
    scratch_scene = bpy.data.scenes.new("Web Face Split Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Face Split Scratch", scratch_mesh)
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
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
                "无法进入隔离编辑模式",
            )
            bm = bmesh.from_edit_mesh(scratch_mesh)
            bm.faces.ensure_lookup_table()
            bm.faces.index_update()
            _need(face_id < len(bm.faces), "面索引在编辑模式中失效")
            target = bm.faces[face_id]
            _need(target.is_valid and len(target.verts) in (3, 4), "目标面类型已失效")
            _need(
                all(len(edge.link_faces) == 2 for edge in target.edges),
                "目标面必须是内部流形面",
            )
            for sequence in (bm.verts, bm.edges, bm.faces):
                for element in sequence:
                    element.select_set(False)
            target.select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.split("EXEC_DEFAULT")
            _need("FINISHED" in result, "原生拆分面边界未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after = (
            len(scratch_mesh.vertices),
            len(scratch_mesh.edges),
            len(scratch_mesh.polygons),
            len(scratch_mesh.loops),
        )
        side_count = len(mesh.polygons[face_id].vertices)
        _need(after[0] == before[0] + side_count, "原生结果顶点计数不符合边界拆分")
        _need(after[1] == before[1] + side_count, "原生结果边计数不符合边界拆分")
        _need(after[2:] == before[2:], "拆分改变了面或循环计数")
        _need(
            all(
                coordinate == before_coords[index]
                for index, vertex in enumerate(scratch_mesh.vertices[: len(before_coords)])
                for coordinate in [tuple(vertex.co)]
            ),
            "原生拆分改变了已有顶点坐标",
        )
        _need(
            all(
                math.isfinite(float(value)) and abs(float(value)) < 1e12
                for vertex in scratch_mesh.vertices
                for value in vertex.co
            ),
            "原生结果含非有限或异常坐标",
        )
        selected_faces = [face.index for face in scratch_mesh.polygons if face.select]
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
            "mode": "f",
            "sourceFaces": [face_id],
            "boundarySize": side_count,
            "before": list(before),
            "after": list(after),
            "selectedFaces": selected_faces,
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
