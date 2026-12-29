"""MESH-151 isolated Blender-native Limited Dissolve adapter.

This is deliberately an operator adapter, not the BMesh implementation in
MESH-07. The caller supplies face IDs, a degree angle, boundary behavior, and
Blender's delimiter enum set; Blender owns all topology/attribute changes.
"""
import math

import bpy
import bmesh

_MAX_SELECTION = 2000
_ALLOWED_DELIMIT = frozenset({"NORMAL", "MATERIAL", "SEAM", "SHARP", "UV"})


def _need(value, message):
    if not value:
        raise ValueError("原生 Limited Dissolve：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _vertices(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertices(mesh)
    return [tuple(sorted((keys[int(edge.vertices[0])], keys[int(edge.vertices[1])])))
            for edge in mesh.edges]


def _face_key(mesh, polygon, vertices=None):
    keys = vertices if vertices is not None else _vertices(mesh)
    return tuple(sorted(keys[int(index)] for index in polygon.vertices))


def _hidden(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertices(mesh)
    edges = _edge_keys(mesh, keys)
    return {
        "v": [keys[element.index] for element in mesh.vertices if element.hide],
        "e": [edges[element.index] for element in mesh.edges if element.hide],
        "f": [_face_key(mesh, polygon, keys) for polygon in mesh.polygons
              if polygon.hide],
    }


def _uv_names(mesh):
    return [layer.name for layer in mesh.uv_layers]


def _material_slots(mesh):
    return [slot.name if slot else None for slot in mesh.materials]


def _validate(ob, data, *, editable, selectable, limit):
    _need(
        ob is not None and ob.type == "MESH" and ob.mode == "OBJECT"
        and not ob.data.is_editmode and editable(ob) and selectable
        and ob.visible_get() and not ob.hide_select,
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
    _need(isinstance(data, dict)
          and set(data) == {"face_ids", "angle_degrees",
                            "use_dissolve_boundaries", "delimit"},
          "需要 face_ids、angle_degrees、use_dissolve_boundaries、delimit")
    ids = data["face_ids"]
    _need(
        isinstance(ids, list) and 1 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.polygons)
                for index in ids),
        "面选择已失效",
    )
    angle = data["angle_degrees"]
    _need(type(angle) in (int, float) and math.isfinite(angle)
          and 0 <= angle <= 180,
          "角度必须在 0 到 180 度之间")
    use_boundaries = data["use_dissolve_boundaries"]
    _need(type(use_boundaries) is bool, "use_dissolve_boundaries 必须为布尔值")
    delimit = data["delimit"]
    _need(
        isinstance(delimit, list) and len(delimit) == len(set(delimit))
        and all(isinstance(value, str) and value in _ALLOWED_DELIMIT
                for value in delimit),
        "delimit 包含未知或重复项",
    )
    vertices = _vertices(mesh)
    _need(all(all(math.isfinite(value) for value in key) for key in vertices),
          "网格包含非有限顶点坐标")
    _need(len(set(vertices)) == len(vertices),
          "网格包含重合顶点，无法安全保留属性身份")
    _need(not any(_hidden(mesh, vertices).values()),
          "含隐藏元素的网格暂不支持")
    _need(all(not mesh.polygons[index].hide for index in ids), "选中面隐藏")
    return mesh, list(ids), float(angle), use_boundaries, tuple(delimit), vertices


def _select_faces(mesh, ids):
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


def apply_limited_dissolve(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Invoke Blender's native ``mesh.dissolve_limited`` exactly once."""
    mesh, ids, angle, use_boundaries, delimit, before_vertices = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_uv_names = _uv_names(mesh)
    before_material_slots = _material_slots(mesh)
    before_hidden = _hidden(mesh, before_vertices)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _select_faces(mesh, ids)
        result = bpy.ops.mesh.dissolve_limited(
            angle_limit=math.radians(angle),
            use_dissolve_boundaries=use_boundaries,
            delimit=set(delimit),
        )
        _need("FINISHED" in result,
              "Blender 原生 dissolve_limited 未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise
    mesh.update()
    after_counts = _counts(mesh)
    after_vertices = _vertices(mesh)
    _need(all(all(math.isfinite(value) for value in key)
              for key in after_vertices),
          "有限溶解产生了非有限顶点坐标")
    _need(_uv_names(mesh) == before_uv_names,
          "有限溶解意外改变了 UV 图层")
    _need(_material_slots(mesh) == before_material_slots,
          "有限溶解意外改变了材质槽")
    _need(_hidden(mesh, after_vertices) == before_hidden,
          "有限溶解意外改变了隐藏状态")
    return {
        "face_ids": ids,
        "angle_degrees": angle,
        "use_dissolve_boundaries": use_boundaries,
        "delimit": list(delimit),
        "before_counts": list(before_counts),
        "after_counts": list(after_counts),
        "uv_layers": _uv_names(mesh),
        "material_slots": _material_slots(mesh),
    }
