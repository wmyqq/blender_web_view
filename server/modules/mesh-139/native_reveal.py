"""MESH-139 strict native Reveal Hidden leaf.

Blender reveals every hidden element in the active edit mesh.  The operation
runs on an isolated mesh copy; only native hidden/selection state is copied
back, so geometry, topology, and custom data never come from the scratch op.
"""
import bpy


_MAX_ELEMENTS = 30000


def _need(value, message):
    if not value:
        raise ValueError("显示隐藏网格：" + message)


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
    _need(isinstance(data, dict) and set(data) == {"select"}
          and type(data["select"]) is bool,
          "需要严格布尔 select 参数")
    hidden = _hidden(mesh)
    _need(any(hidden.values()), "网格没有可显示的隐藏元素")
    return mesh, hidden


def apply_reveal(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=_MAX_ELEMENTS,
):
    """Apply Blender's native ``reveal`` and copy hidden/selection state."""
    mesh, before_hidden = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_selection = _selection(mesh)

    scratch_scene = bpy.data.scenes.new("Web Reveal Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Reveal Scratch", scratch_mesh)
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
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.reveal(select=data["select"])
            _need("FINISHED" in result, "Blender 原生 Reveal Hidden 未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "显示隐藏元素改变了网格拓扑")
        selected = _selection(scratch_mesh)
        hidden = _hidden(scratch_mesh)
        _need(not any(hidden.values()), "原生显示后仍有隐藏元素")

        # Copy only native visibility and selection state.  Geometry and all
        # attributes remain owned by the source datablock.
        for target, source in zip(mesh.vertices, scratch_mesh.vertices):
            target.hide = source.hide
            target.select = source.select
        for target, source in zip(mesh.edges, scratch_mesh.edges):
            target.hide = source.hide
            target.select = source.select
        for target, source in zip(mesh.polygons, scratch_mesh.polygons):
            target.hide = source.hide
            target.select = source.select
        mesh.update()
        _need(_counts(mesh) == before_counts, "回写显示隐藏改变了网格拓扑")
        _need(_selection(mesh) == selected, "回写选择不一致")
        _need(_hidden(mesh) == hidden, "回写隐藏标记不一致")
        return {
            "select": data["select"],
            "before_hidden": before_hidden,
            "before_selected": before_selection,
            "selected": selected,
            "hidden": hidden,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
