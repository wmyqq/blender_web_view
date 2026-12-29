"""MESH-142 strict native Symmetry Snap vertex leaf.

The native operator moves selected vertices toward mirrored counterparts.  It
runs on a disposable mesh copy; coordinates and native selection flags are the
only source state returned to the original datablock.
"""
import bpy
import bmesh
import math


_MAX_SELECTION = 2000
_DIRECTIONS = {
    "NEGATIVE_X", "POSITIVE_X", "NEGATIVE_Y", "POSITIVE_Y",
    "NEGATIVE_Z", "POSITIVE_Z",
}


def _need(value, message):
    if not value:
        raise ValueError("对称吸附：" + message)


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


def _coords(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _faces(mesh):
    return [tuple(int(index) for index in polygon.vertices) for polygon in mesh.polygons]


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
    _need(
        isinstance(data, dict)
        and set(data) == {"ids", "direction", "threshold", "factor", "use_center"},
        "需要 ids、direction、threshold、factor 和 use_center",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.vertices)
                for index in ids),
        "顶点种子选择已失效",
    )
    direction = data["direction"]
    _need(direction in _DIRECTIONS, "direction 必须为 Blender 原生六方向")
    threshold = data["threshold"]
    factor = data["factor"]
    _need(
        type(threshold) in (int, float)
        and math.isfinite(float(threshold))
        and 0.0 <= float(threshold) <= 10.0,
        "threshold 必须在 0 到 10 之间",
    )
    _need(
        type(factor) in (int, float)
        and math.isfinite(float(factor))
        and 0.0 <= float(factor) <= 1.0,
        "factor 必须在 0 到 1 之间",
    )
    _need(type(data["use_center"]) is bool, "use_center 必须为布尔值")
    hidden = _hidden(mesh)
    _need(not any(hidden.values()), "含隐藏元素的网格暂不支持")
    return mesh, list(ids), direction, float(threshold), float(factor), data["use_center"], hidden


def apply_symmetry_snap(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply native ``symmetry_snap`` and copy coordinates/selection state."""
    mesh, ids, direction, threshold, factor, use_center, before_hidden = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_faces = _faces(mesh)
    before_coords = _coords(mesh)
    scratch_scene = bpy.data.scenes.new("Web Symmetry Snap Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Symmetry Snap Scratch", scratch_mesh)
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
            scratch_scene.tool_settings.mesh_select_mode = (True, False, False)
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
                bm.verts[index].select_set(True)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.symmetry_snap(
                    direction=direction,
                    threshold=threshold,
                    factor=factor,
                    use_center=use_center,
                )
            _need("FINISHED" in result, "Blender 原生对称吸附未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        after_faces = _faces(scratch_mesh)
        after_coords = _coords(scratch_mesh)
        _need(after_counts == before_counts, "对称吸附改变了网格拓扑")
        _need(after_faces == before_faces, "对称吸附改变了面连接")
        _need(all(all(math.isfinite(value) for value in coord) for coord in after_coords),
              "原生结果含非有限坐标")
        selected = _selection(scratch_mesh)
        hidden = _hidden(scratch_mesh)
        _need(hidden == before_hidden, "原生吸附改变了隐藏状态")
        _need(set(ids).issubset(selected["v"]), "原生选择结果丢失顶点种子")
        _need(after_coords != before_coords or factor == 0.0,
              "原生对称吸附没有产生可验证坐标结果")

        for target, source in zip(mesh.vertices, scratch_mesh.vertices):
            target.co = source.co
            target.select = source.select
        for target, source in zip(mesh.edges, scratch_mesh.edges):
            target.select = source.select
        for target, source in zip(mesh.polygons, scratch_mesh.polygons):
            target.select = source.select
        mesh.update()
        _need(_counts(mesh) == before_counts, "回写坐标改变了网格拓扑")
        _need(_faces(mesh) == before_faces, "回写坐标改变了面连接")
        _need(_coords(mesh) == after_coords, "回写坐标不一致")
        _need(_selection(mesh) == selected, "回写选择不一致")
        _need(_hidden(mesh) == before_hidden, "回写隐藏状态不一致")
        return {
            "ids": ids,
            "direction": direction,
            "threshold": threshold,
            "factor": factor,
            "use_center": use_center,
            "selected": selected,
            "hidden": hidden,
            "before_counts": list(before_counts),
            "after_counts": list(after_counts),
            "before_coords": before_coords,
            "after_coords": after_coords,
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
