"""MESH-143 strict native Flip Quad Tessellation leaf.

The Blender operator changes selected quad loop winding in-place.  This leaf
intentionally performs no reconstruction or custom-data migration: validation
runs before the native edit and fingerprints UV/material state around it.
"""
import bpy
import bmesh


_MAX_SELECTION = 2000


def _need(value, message):
    if not value:
        raise ValueError("四边面三角化翻转：" + message)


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


def _faces(mesh):
    return [tuple(int(index) for index in polygon.vertices) for polygon in mesh.polygons]


def _coords(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _uv_state(mesh):
    """Canonicalize UVs by face and vertex, not mutable loop order.

    Blender's native tessellation flip rotates the polygon loop order and
    rotates the associated UV loop records with it.  The meaningful contract
    is therefore the per-face/per-vertex UV mapping, while raw loop indices
    are intentionally allowed to follow the native winding operation.
    """
    state = {}
    for layer in mesh.uv_layers:
        entries = []
        for polygon in mesh.polygons:
            for loop_index in polygon.loop_indices:
                vertex_index = mesh.loops[loop_index].vertex_index
                uv = tuple(float(value) for value in layer.data[loop_index].uv)
                entries.append((int(polygon.index), int(vertex_index), uv))
        state[layer.name] = sorted(entries, key=lambda item: (item[0], item[1]))
    return state


def _material_state(mesh):
    return {
        "slots": [slot.name if slot else None for slot in mesh.materials],
        "indices": [int(poly.material_index) for poly in mesh.polygons],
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
    _need(isinstance(data, dict) and set(data) == {"ids"}, "需要 face ids")
    ids = data["ids"]
    _need(
        isinstance(ids, list)
        and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.polygons)
                for index in ids),
        "面选择已失效",
    )
    hidden = _hidden(mesh)
    _need(not any(hidden.values()), "含隐藏元素的网格暂不支持")
    _need(all(not mesh.polygons[index].hide for index in ids), "种子面隐藏")
    _need(all(len(mesh.polygons[index].vertices) == 4 for index in ids),
          "只接受四边面")
    return mesh, list(ids), hidden


def apply_flip_quad(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Apply native ``flip_quad_tessellation`` directly without data migration."""
    mesh, ids, before_hidden = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_faces = _faces(mesh)
    before_coords = _coords(mesh)
    before_selection = _selection(mesh)
    before_uv = _uv_state(mesh)
    before_material = _material_state(mesh)

    # Only now enter Edit Mode and call the one native operator.  There is no
    # scratch reconstruction because changing polygon winding must remain
    # Blender's own data operation, including its loop/custom-data semantics.
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
              "无法进入编辑模式")
        bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
        bm = bmesh.from_edit_mesh(mesh)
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
        bmesh.update_edit_mesh(mesh, destructive=False)
        result = bpy.ops.mesh.flip_quad_tessellation("EXEC_DEFAULT")
        _need("FINISHED" in result, "Blender 原生四边面三角化翻转未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise

    mesh.update()
    after_counts = _counts(mesh)
    after_faces = _faces(mesh)
    after_coords = _coords(mesh)
    after_selection = _selection(mesh)
    after_hidden = _hidden(mesh)
    after_uv = _uv_state(mesh)
    after_material = _material_state(mesh)
    _need(after_counts == before_counts, "翻转改变了网格计数")
    _need(after_coords == before_coords, "翻转意外改变了顶点坐标")
    _need(after_hidden == before_hidden, "翻转意外改变了隐藏状态")
    _need(after_uv == before_uv, "翻转意外改变了 UV")
    _need(after_material == before_material, "翻转意外改变了材质")
    _need(after_faces != before_faces, "原生翻转没有改变四边面绕序")
    _need(all(after_faces[index] != before_faces[index] for index in ids),
          "原生翻转没有改变指定面绕序")
    _need(after_selection == _selection(mesh), "选择回读不一致")
    return {
        "ids": ids,
        "before_counts": list(before_counts),
        "after_counts": list(after_counts),
        "before_faces": before_faces,
        "after_faces": after_faces,
        "selection": after_selection,
        "hidden": after_hidden,
        "uv_layers": sorted(before_uv),
        "material_slots": before_material["slots"],
    }
