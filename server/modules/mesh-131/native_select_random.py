"""MESH-131 strict native Select Random leaf.

Selection is evaluated by Blender on an isolated mesh copy.  Only the native
selection state is copied back; topology, geometry, and custom data never come
from an unverified operation.
"""
import math

import bpy
import bmesh


_MAX_SELECTION = 2000
_MAX_SEED = 2_147_483_647
_MODE_TYPES = {"v": "VERT", "e": "EDGE", "f": "FACE"}
_MODE_FLAGS = {"v": (True, False, False), "e": (False, True, False), "f": (False, False, True)}
_ACTIONS = {"SELECT", "DESELECT"}


def _need(value, message):
    if not value:
        raise ValueError("随机选择：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _selection(mesh, mode):
    table = {"v": mesh.vertices, "e": mesh.edges, "f": mesh.polygons}[mode]
    return [element.index for element in table if element.select]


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
        and set(data) == {"mode", "ids", "ratio", "seed", "action"}
        and data["mode"] in _MODE_TYPES
        and data["action"] in _ACTIONS,
        "需要 mode、ids、ratio、seed 和原生 action",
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
    ratio = data["ratio"]
    _need(
        isinstance(ratio, (int, float))
        and not isinstance(ratio, bool)
        and math.isfinite(float(ratio))
        and 0.0 <= float(ratio) <= 1.0,
        "ratio 必须是 0–1 的有限数",
    )
    seed = data["seed"]
    _need(type(seed) is int and 0 <= seed <= _MAX_SEED,
          "seed 必须是 0–2147483647 的整数")
    return mesh


def apply_select_random(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply Blender's native ``select_random`` and copy only its selection."""
    mesh = _validate(ob, data, editable=editable, selectable=selectable, limit=limit)
    mode = data["mode"]
    ids = list(data["ids"])
    ratio = float(data["ratio"])
    seed = data["seed"]
    action = data["action"]
    before_counts = _counts(mesh)

    scratch_scene = bpy.data.scenes.new("Web Select Random Scratch")
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new("Web Select Random Scratch", scratch_mesh)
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
                result = bpy.ops.mesh.select_random(
                    ratio=ratio,
                    seed=seed,
                    action=action,
                )
            _need("FINISHED" in result, "Blender 原生 Select Random 未完成")
            _need(
                "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
                "无法结束隔离编辑模式",
            )

        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "选择操作改变了网格拓扑")
        selected = _selection(scratch_mesh, mode)
        selected_table = {"v": scratch_mesh.vertices,
                          "e": scratch_mesh.edges,
                          "f": scratch_mesh.polygons}[mode]
        _need(all(not selected_table[index].hide for index in selected),
              "原生结果选中了隐藏元素")
        if mode == "e":
            _need(all(not scratch_mesh.vertices[vertex].hide
                      for index in selected for vertex in scratch_mesh.edges[index].vertices),
                  "原生结果选中了隐藏边端点")
        elif mode == "f":
            _need(all(not scratch_mesh.vertices[vertex].hide
                      for index in selected for vertex in scratch_mesh.polygons[index].vertices),
                  "原生结果选中了隐藏面顶点")

        # Selection-only copyback: no geometry or attributes are copied.
        for element in mesh.vertices:
            element.select = False
        for element in mesh.edges:
            element.select = False
        for element in mesh.polygons:
            element.select = False
        target = {"v": mesh.vertices, "e": mesh.edges, "f": mesh.polygons}[mode]
        for index in selected:
            target[index].select = True
        mesh.update()
        _need(_counts(mesh) == before_counts, "回写选择改变了网格拓扑")
        _need(_selection(mesh, mode) == selected, "回写选择不一致")
        return {
            "mode": mode,
            "seeds": ids,
            "ratio": ratio,
            "seed": seed,
            "action": action,
            "selected": selected,
            "counts": list(before_counts),
        }
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
