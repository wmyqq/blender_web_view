"""MESH-128 strict native Merge by Distance (``remove_doubles``) leaf.

The production route is intentionally isolated from the shared worker.  It
validates an explicit vertex selection, applies Blender's native operator to a
throw-away copy, verifies the copy, and only then writes the result back.
"""
import math

import bmesh
import bpy


_MAX_THRESHOLD = 50.0  # Blender 4.3.2 RNA hard maximum for this operator.
_MAX_SELECTION = 2000


def _need(value, message):
    if not value:
        raise ValueError("合并按距离：" + message)


def _attribute_signature(mesh):
    """Return the copyback-relevant attribute layout without reading values."""
    uv = tuple(layer.name for layer in mesh.uv_layers)
    attrs = tuple(
        (attr.name, attr.domain, attr.data_type)
        for attr in mesh.attributes
        if not attr.name.startswith(".")
    )
    return uv, attrs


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
        and set(data)
        == {"mode", "ids", "threshold", "use_unselected", "use_sharp_edge_from_normals"}
        and data["mode"] == "v",
        "需要顶点模式、顶点选择和原生参数",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.vertices) for index in ids),
        "顶点选择已失效",
    )
    selected = set(ids)
    _need(all(not mesh.vertices[index].hide for index in ids),
          "选择含隐藏顶点")
    _need(
        all(not edge.hide or not any(vertex in selected for vertex in edge.vertices)
            for edge in mesh.edges),
        "选择含隐藏边",
    )
    threshold = data["threshold"]
    _need(
        isinstance(threshold, (int, float))
        and not isinstance(threshold, bool)
        and math.isfinite(float(threshold))
        and 0.0 <= float(threshold) <= _MAX_THRESHOLD,
        "距离阈值必须是 0–50 的有限数",
    )
    for key in ("use_unselected", "use_sharp_edge_from_normals"):
        _need(type(data[key]) is bool, f"{key} 必须是布尔值")
    return mesh


def apply_merge_by_distance(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply native ``remove_doubles`` after isolated validation."""
    mesh = _validate(ob, data, editable=editable, selectable=selectable, limit=limit)
    ids = list(data["ids"])
    threshold = float(data["threshold"])
    use_unselected = data["use_unselected"]
    use_sharp = data["use_sharp_edge_from_normals"]
    before = (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
    attrs_before = _attribute_signature(mesh)

    scratch_scene = bpy.data.scenes.new("Web Merge by Distance Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Merge by Distance Scratch", scratch_mesh)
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
            bm.verts.ensure_lookup_table()
            bm.verts.index_update()
            for vert in bm.verts:
                vert.select_set(vert.index in ids)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.remove_doubles(
                    "EXEC_DEFAULT",
                    threshold=threshold,
                    use_unselected=use_unselected,
                    use_sharp_edge_from_normals=use_sharp,
                )
            _need("FINISHED" in result, "Blender 原生合并未完成")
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
        _need(after[0] <= before[0] and after[1] <= before[1],
              "原生结果不能增加拓扑")
        _need(_attribute_signature(scratch_mesh) == attrs_before,
              "原生结果改变了 UV 或属性布局")

        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        _need(
            (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))
            == after,
            "原生结果回写计数不一致",
        )
        _need(_attribute_signature(mesh) == attrs_before,
              "回写改变了 UV 或属性布局")
        return {
            "mode": "v",
            "sourceVertices": ids,
            "threshold": threshold,
            "useUnselected": use_unselected,
            "useSharpEdgeFromNormals": use_sharp,
            "before": list(before),
            "after": list(after),
            "selected": [vert.index for vert in mesh.vertices if vert.select],
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
