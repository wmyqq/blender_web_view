"""MESH-132 strict native Select Axis leaf.

Blender's Select Axis operator is a vertex-domain operation in Blender 4.3.2.
The adapter therefore accepts a non-empty vertex selection and executes the
actual ``bpy.ops.mesh.select_axis`` operator on a disposable copy.  Only the
native vertex selection is copied back; topology, geometry, and custom data
never come from the scratch operation.
"""
import bpy
import bmesh


_MAX_SELECTION = 2000
_MODE_TYPES = {"v": "VERT"}
_MODE_FLAGS = {"v": (True, False, False)}
_ORIENTATIONS = {
    "GLOBAL", "LOCAL", "NORMAL", "GIMBAL", "VIEW", "CURSOR", "PARENT",
}
_SIGNS = {"POS", "NEG", "ALIGN"}
_AXES = {"X", "Y", "Z"}


def _need(value, message):
    if not value:
        raise ValueError("按轴选择：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _selection(mesh):
    return [vertex.index for vertex in mesh.vertices if vertex.select]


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
        and set(data) == {"mode", "ids", "orientation", "sign", "axis"}
        and data["mode"] in _MODE_TYPES
        and data["orientation"] in _ORIENTATIONS
        and data["sign"] in _SIGNS
        and data["axis"] in _AXES,
        "需要 mode、ids、orientation、sign 和 axis",
    )
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.vertices) for index in ids),
        "顶点选择已失效；Select Axis 需要非空顶点选择",
    )
    _need(all(not mesh.vertices[index].hide for index in ids), "种子含隐藏顶点")
    return mesh


def apply_select_axis(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply Blender's native ``select_axis`` and copy only its vertex selection."""
    mesh = _validate(ob, data, editable=editable, selectable=selectable, limit=limit)
    ids = list(data["ids"])
    orientation = data["orientation"]
    sign = data["sign"]
    axis = data["axis"]
    before_counts = _counts(mesh)

    scratch_scene = bpy.data.scenes.new("Web Select Axis Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Select Axis Scratch", scratch_mesh)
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
            scratch_scene.tool_settings.mesh_select_mode = _MODE_FLAGS["v"]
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
            bm.select_history.clear()
            for index in ids:
                bm.verts[index].select_set(True)
            # Blender's native Select Axis polls the active vertex.  The last
            # supplied ID is the deterministic active seed for this request.
            bm.select_history.add(bm.verts[ids[-1]])
            bm.select_flush_mode()
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.select_axis(
                    orientation=orientation,
                    sign=sign,
                    axis=axis,
                )
            _need("FINISHED" in result, "Blender 原生 Select Axis 未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "选择操作改变了网格拓扑")
        selected = _selection(scratch_mesh)
        _need(selected, "原生结果为空")
        _need(all(not scratch_mesh.vertices[index].hide for index in selected),
              "原生结果选中了隐藏顶点")

        # Selection-only copyback: no geometry or attributes are copied.
        for element in mesh.vertices:
            element.select = False
        for element in mesh.edges:
            element.select = False
        for element in mesh.polygons:
            element.select = False
        for index in selected:
            mesh.vertices[index].select = True
        mesh.update()
        _need(_counts(mesh) == before_counts, "回写选择改变了网格拓扑")
        _need(_selection(mesh) == selected, "回写选择不一致")
        return {
            "mode": "v",
            "seeds": ids,
            "orientation": orientation,
            "sign": sign,
            "axis": axis,
            "selected": selected,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
