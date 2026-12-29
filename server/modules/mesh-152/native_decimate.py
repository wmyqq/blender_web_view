"""MESH-152 isolated Blender-native Decimate adapter."""
import math
import bmesh
import bpy

_MAX_SELECTION = 20000


def _need(value, message):
    if not value:
        raise ValueError("原生 Decimate：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _vertices(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices=None):
    keys = vertices if vertices is not None else _vertices(mesh)
    return [tuple(sorted((keys[int(edge.vertices[0])],
                          keys[int(edge.vertices[1])])))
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


def _assert_uv_material_data(mesh):
    _need(all(len(layer.data) == len(mesh.loops) for layer in mesh.uv_layers),
          "UV 层与循环数量不一致")
    for layer in mesh.uv_layers:
        for item in layer.data:
            _need(all(math.isfinite(float(value)) for value in item.uv),
                  "UV 含非有限值")
    slots = len(mesh.materials)
    _need(all(0 <= int(poly.material_index) < slots for poly in mesh.polygons)
          if slots else not mesh.polygons,
          "面材质索引超出稳定材质槽")


def _validate(ob, data, *, editable, selectable, limit):
    _need(ob is not None and ob.type == "MESH" and ob.mode == "OBJECT"
          and not ob.data.is_editmode and editable(ob) and selectable
          and ob.visible_get() and not ob.hide_select,
          "需要可见、可选的本地网格对象")
    mesh = ob.data
    _need(mesh.users == 1, "共享网格暂不支持")
    _need(not mesh.has_custom_normals and not mesh.shape_keys,
          "自定义法线或形态键尚不支持")
    _need(not any(mod.show_viewport for mod in ob.modifiers),
          "带活动视口修改器暂不支持")
    _need(max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
          and len(mesh.loops) <= limit * 4, "网格超过编辑上限")
    _need(isinstance(data, dict) and set(data) == {"face_ids", "ratio"},
          "需要 face_ids、ratio")
    ids = data["face_ids"]
    _need(isinstance(ids, list) and 1 <= len(ids) <= _MAX_SELECTION
          and len(ids) == len(set(ids))
          and all(type(index) is int and 0 <= index < len(mesh.polygons)
                  for index in ids), "面选择已失效")
    ratio = data["ratio"]
    _need(type(ratio) in (int, float) and not isinstance(ratio, bool)
          and math.isfinite(float(ratio)) and 0 < float(ratio) <= 1,
          "ratio 必须是大于 0 且不超过 1 的有限数")
    vertices = _vertices(mesh)
    _need(all(all(math.isfinite(value) for value in key) for key in vertices),
          "网格包含非有限顶点坐标")
    _need(len(set(vertices)) == len(vertices),
          "网格包含重合顶点，无法安全保留属性身份")
    _need(not any(_hidden(mesh, vertices).values()), "含隐藏元素的网格暂不支持")
    _need(all(not mesh.polygons[index].hide for index in ids), "选中面隐藏")
    _assert_uv_material_data(mesh)
    return mesh, list(ids), float(ratio), vertices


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


def apply_decimate(ob, data, *, editable=lambda _: True,
                   selectable=True, limit=30000):
    """Invoke Blender's native mesh.decimate exactly once."""
    mesh, ids, ratio, before_vertices = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit)
    before_counts = _counts(mesh)
    before_uv_names = _uv_names(mesh)
    before_material_slots = _material_slots(mesh)
    before_hidden = _hidden(mesh, before_vertices)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _select_faces(mesh, ids)
        result = bpy.ops.mesh.decimate(ratio=ratio)
        _need("FINISHED" in result, "Blender 原生 decimate 未完成")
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
              for key in after_vertices), "简化产生了非有限顶点坐标")
    _need(len(set(after_vertices)) == len(after_vertices), "简化产生了重合顶点")
    _need(all(after_counts[index] <= before_counts[index] for index in range(4)),
          "简化意外增加了拓扑数量")
    _need(_uv_names(mesh) == before_uv_names, "简化意外改变了 UV 层身份")
    _need(_material_slots(mesh) == before_material_slots,
          "简化意外改变了材质槽身份")
    _need(_hidden(mesh, after_vertices) == before_hidden,
          "简化意外改变了隐藏状态")
    _assert_uv_material_data(mesh)
    if ratio == 1:
        _need(after_counts == before_counts, "ratio=1 不是稳定 no-op")
    return {"face_ids": ids, "ratio": ratio,
            "before_counts": list(before_counts),
            "after_counts": list(after_counts),
            "uv_layers": _uv_names(mesh),
            "material_slots": _material_slots(mesh)}
