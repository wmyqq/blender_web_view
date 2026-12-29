"""MESH-141 strict native Edge Ring Select leaf.

Blender's headless-safe ring operation is ``loop_multi_select(ring=True)``;
``edgering_select`` is an event/modal operator and cannot provide a stable
headless contract.  The adapter supplies one explicit edge seed as active
BMesh selection history and copies only native selection flags back.
"""
import bpy
import bmesh


_MAX_SELECTION = 2000


def _need(value, message):
    if not value:
        raise ValueError("边环选区：" + message)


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
    _need(isinstance(data, dict) and set(data) == {"ids"},
          "需要 edge ids")
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and len(ids) == 1
        and len(ids) <= _MAX_SELECTION
        and all(type(index) is int and 0 <= index < len(mesh.edges)
                for index in ids),
        "只接受一个有效边种子",
    )
    hidden = _hidden(mesh)
    _need(not any(hidden.values()), "含隐藏元素的网格暂不支持")
    _need(not mesh.edges[ids[0]].hide, "边种子隐藏")
    _need(all(not mesh.vertices[vertex].hide
              for vertex in mesh.edges[ids[0]].vertices), "边种子端点隐藏")
    return mesh, ids[0], hidden


def apply_edge_ring(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply native ``loop_multi_select(ring=True)`` from active edge history."""
    mesh, seed, before_hidden = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    scratch_scene = bpy.data.scenes.new("Web Edge Ring Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Edge Ring Scratch", scratch_mesh)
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
            scratch_scene.tool_settings.mesh_select_mode = (False, True, False)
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
            edge = bm.edges[seed]
            edge.select_set(True)
            bm.select_history.clear()
            bm.select_history.add(edge)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.loop_multi_select(ring=True)
            _need("FINISHED" in result, "Blender 原生边环选择未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "边环选择改变了网格拓扑")
        selected = _selection(scratch_mesh)
        hidden = _hidden(scratch_mesh)
        _need(hidden == before_hidden, "原生选择改变了隐藏状态")
        _need(seed in selected["e"] and len(selected["e"]) > 1,
             "原生边环结果为空或丢失种子")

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
            "ids": [seed],
            "ring": True,
            "selected": selected,
            "hidden": hidden,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
