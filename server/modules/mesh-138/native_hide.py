"""MESH-138 strict native Hide Selected leaf.

Blender evaluates hidden-element propagation on an isolated mesh copy. Hidden
flags and native selection state are copied back deliberately; geometry,
topology, and custom data never come from the scratch operation.
"""
import bpy
import bmesh


_MAX_SELECTION = 2000
_MODE_TYPES = {"v": "VERT", "e": "EDGE", "f": "FACE"}
_MODE_FLAGS = {"v": (True, False, False), "e": (False, True, False), "f": (False, False, True)}


def _need(value, message):
    if not value:
        raise ValueError("隐藏选区：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _selection(mesh, mode):
    table = {"v": mesh.vertices, "e": mesh.edges, "f": mesh.polygons}[mode]
    return [element.index for element in table if element.select]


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
    _need(
        isinstance(data, dict)
        and set(data) == {"mode", "ids", "unselected"}
        and data["mode"] in _MODE_TYPES
        and type(data["unselected"]) is bool,
        "需要 mode、ids 和布尔 unselected",
    )
    mode = data["mode"]
    ids = data["ids"]
    upper = {"v": len(mesh.vertices), "e": len(mesh.edges), "f": len(mesh.polygons)}[mode]
    _need(
        isinstance(ids, list)
        and len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < upper for index in ids),
        "顶点、边或面选择已失效",
    )
    table = {"v": mesh.vertices, "e": mesh.edges, "f": mesh.polygons}[mode]
    _need(all(not table[index].hide for index in ids), "种子含隐藏元素")
    if mode == "e":
        _need(
            all(not mesh.vertices[vertex].hide
                for index in ids for vertex in mesh.edges[index].vertices),
            "边种子端点隐藏",
        )
    elif mode == "f":
        _need(
            all(not mesh.vertices[vertex].hide
                for index in ids for vertex in mesh.polygons[index].vertices),
            "面种子顶点隐藏",
        )
    return mesh


def apply_hide(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply Blender's native ``hide`` and copy hidden/selection state."""
    mesh = _validate(ob, data, editable=editable, selectable=selectable, limit=limit)
    mode = data["mode"]
    ids = list(data["ids"])
    unselected = data["unselected"]
    before_counts = _counts(mesh)

    scratch_scene = bpy.data.scenes.new("Web Hide Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Hide Scratch", scratch_mesh)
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
            scratch_scene.tool_settings.mesh_select_mode = _MODE_FLAGS[mode]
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
            table = {"v": bm.verts, "e": bm.edges, "f": bm.faces}[mode]
            for index in ids:
                table[index].select_set(True)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.hide(unselected=unselected)
            _need("FINISHED" in result, "Blender 原生 Hide Selected 未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "隐藏操作改变了网格拓扑")
        selected = {key: _selection(scratch_mesh, key) for key in ("v", "e", "f")}
        hidden = _hidden(scratch_mesh)

        # Native hide may propagate flags across domains and clear selected
        # hidden elements; copy both state families exactly, not geometry.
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
        _need(_counts(mesh) == before_counts, "回写隐藏改变了网格拓扑")
        _need({key: _selection(mesh, key) for key in ("v", "e", "f")} == selected,
              "回写选择不一致")
        _need(_hidden(mesh) == hidden, "回写隐藏标记不一致")
        return {
            "mode": mode,
            "seeds": ids,
            "unselected": unselected,
            "selected": selected,
            "hidden": hidden,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
