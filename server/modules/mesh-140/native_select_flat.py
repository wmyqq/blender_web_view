"""MESH-140 strict native Select Linked Flat Faces leaf.

Blender's faces_select_linked_flat expands selected faces through linked faces
whose normal angle is within ``sharpness``.  The operation runs on an isolated
mesh copy; only native selection flags are copied back.
"""
import bpy
import bmesh
import math


_MAX_SELECTION = 2000
_MIN_SHARPNESS = 0.00017453292093705386  # Blender RNA hard minimum, radians.
_MAX_SHARPNESS = 3.1415927410125732      # Blender RNA hard maximum, radians.


def _need(value, message):
    if not value:
        raise ValueError("平面连通选区：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _selection(mesh):
    return {
        "v": [element.index for element in mesh.vertices if element.select],
        "e": [element.index for element in mesh.edges if element.select],
        "f": [element.index for element in mesh.polygons if element.select],
    }


def _hidden(mesh):
    return {
        "v": [element.index for element in mesh.vertices if element.hide],
        "e": [element.index for element in mesh.edges if element.hide],
        "f": [element.index for element in mesh.polygons if element.hide],
    }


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
    _need(isinstance(data, dict) and set(data) == {"ids", "sharpness"},
          "需要 ids 和 sharpness")
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.polygons)
                for index in ids),
        "面种子选择已失效",
    )
    sharpness = data["sharpness"]
    _need(
        type(sharpness) in (int, float)
        and math.isfinite(float(sharpness))
        and _MIN_SHARPNESS <= float(sharpness) <= _MAX_SHARPNESS,
        "sharpness 必须在 Blender 原生弧度范围内",
    )
    _need(not any(_hidden(mesh).values()), "含隐藏元素的网格暂不支持")
    _need(all(not mesh.polygons[index].hide for index in ids), "种子含隐藏面")
    return mesh, list(ids), float(sharpness)


def apply_select_flat(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply native ``faces_select_linked_flat`` and copy selection state."""
    mesh, ids, sharpness = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_hidden = _hidden(mesh)
    scratch_scene = bpy.data.scenes.new("Web Select Flat Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Select Flat Scratch", scratch_mesh)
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
            scratch_scene.tool_settings.mesh_select_mode = (False, False, True)
            bm = bmesh.from_edit_mesh(scratch_mesh)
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
                bm.faces[index].select_set(True)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.faces_select_linked_flat(
                    sharpness=sharpness,
                )
            _need("FINISHED" in result, "Blender 原生平面连通选择未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "选择操作改变了网格拓扑")
        selected = _selection(scratch_mesh)
        hidden = _hidden(scratch_mesh)
        _need(hidden == before_hidden, "原生选择改变了隐藏状态")
        _need(set(ids).issubset(selected["f"]), "原生选择结果丢失面种子")

        for target, source in zip(mesh.vertices, scratch_mesh.vertices):
            target.select = source.select
        for target, source in zip(mesh.edges, scratch_mesh.edges):
            target.select = source.select
        for target, source in zip(mesh.polygons, scratch_mesh.polygons):
            target.select = source.select
        mesh.update()
        _need(_counts(mesh) == before_counts, "回写选择改变了网格拓扑")
        _need(_selection(mesh) == selected, "回写选择不一致")
        _need(_hidden(mesh) == before_hidden, "回写隐藏状态不一致")
        return {
            "ids": ids,
            "sharpness": sharpness,
            "selected": selected,
            "hidden": hidden,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
