"""MESH-155 isolated Blender-native Faces Mirror UV adapter."""
import math
import bmesh
import bpy

_MAX_SELECTION = 20000
_DIRECTIONS = frozenset({"POSITIVE", "NEGATIVE"})


def _need(value, message):
    if not value:
        raise ValueError("原生 Faces Mirror UV：" + message)


def _vertices(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_keys(mesh, vertices):
    return [tuple(sorted((vertices[int(edge.vertices[0])],
                          vertices[int(edge.vertices[1])])))
            for edge in mesh.edges]


def _face_keys(mesh, vertices):
    return [tuple(sorted(vertices[int(index)] for index in poly.vertices))
            for poly in mesh.polygons]


def _topology(mesh):
    vertices = _vertices(mesh)
    return {"counts": [len(mesh.vertices), len(mesh.edges),
                       len(mesh.polygons), len(mesh.loops)],
            "vertices": vertices, "edges": _edge_keys(mesh, vertices),
            "faces": _face_keys(mesh, vertices)}


def _hidden(mesh, vertices):
    edges = _edge_keys(mesh, vertices)
    faces = _face_keys(mesh, vertices)
    return {"v": [vertices[x.index] for x in mesh.vertices if x.hide],
            "e": [edges[x.index] for x in mesh.edges if x.hide],
            "f": [faces[x.index] for x in mesh.polygons if x.hide]}


def _uv_names(mesh):
    return [layer.name for layer in mesh.uv_layers]


def _material_slots(mesh):
    return [slot.name if slot else None for slot in mesh.materials]


def _assert_uv_data(mesh):
    _need(mesh.uv_layers.active is not None, "需要活动 UV 层")
    _need(all(len(layer.data) == len(mesh.loops) for layer in mesh.uv_layers),
          "UV 层与循环数量不一致")
    for layer in mesh.uv_layers:
        for item in layer.data:
            _need(all(math.isfinite(float(value)) for value in item.uv),
                  "UV 含非有限值")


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
    _need(isinstance(data, dict)
          and set(data) == {"face_ids", "direction", "precision"},
          "需要 face_ids、direction、precision")
    ids = data["face_ids"]
    _need(isinstance(ids, list) and 1 <= len(ids) <= _MAX_SELECTION
          and len(ids) == len(set(ids))
          and all(type(index) is int and 0 <= index < len(mesh.polygons)
                  for index in ids), "面选择已失效")
    direction = data["direction"]
    _need(isinstance(direction, str) and direction in _DIRECTIONS,
          "direction 必须是 POSITIVE 或 NEGATIVE")
    precision = data["precision"]
    _need(type(precision) is int and 1 <= precision <= 16,
          "precision 必须是 1 到 16 的整数")
    vertices = _vertices(mesh)
    _need(all(all(math.isfinite(value) for value in key) for key in vertices),
          "网格包含非有限顶点坐标")
    _need(len(set(vertices)) == len(vertices),
          "网格包含重合顶点，无法安全保留拓扑身份")
    _need(not any(_hidden(mesh, vertices).values()), "含隐藏元素的网格暂不支持")
    _need(all(not mesh.polygons[index].hide for index in ids), "选中面隐藏")
    _assert_uv_data(mesh)
    return mesh, list(ids), direction, precision


def _select_faces(mesh, ids):
    _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
          "无法进入编辑模式")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    for index in ids: bm.faces[index].select_set(True)
    bmesh.update_edit_mesh(mesh, destructive=False)


def apply_faces_mirror_uv(ob, data, *, editable=lambda _: True,
                          selectable=True, limit=30000):
    """Invoke Blender's native mesh.faces_mirror_uv exactly once."""
    mesh, ids, direction, precision = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit)
    before_topology = _topology(mesh)
    before_names = _uv_names(mesh)
    before_active = mesh.uv_layers.active_index
    before_materials = _material_slots(mesh)
    before_hidden = _hidden(mesh, before_topology["vertices"])
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _select_faces(mesh, ids)
        result = bpy.ops.mesh.faces_mirror_uv(direction=direction,
                                              precision=precision)
        _need("FINISHED" in result, "Blender 原生 faces_mirror_uv 未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise
    mesh.update()
    after_topology = _topology(mesh)
    _need(after_topology == before_topology,
          "UV 镜像意外改变了拓扑或坐标")
    _need(_uv_names(mesh) == before_names, "UV 层身份被意外改变")
    _need(mesh.uv_layers.active_index == before_active,
          "活动 UV 层被意外切换")
    _need(_material_slots(mesh) == before_materials,
          "材质槽身份被意外改变")
    _need(_hidden(mesh, after_topology["vertices"]) == before_hidden,
          "隐藏状态被意外改变")
    _assert_uv_data(mesh)
    return {"face_ids": ids, "direction": direction, "precision": precision,
            "active_uv_layer": mesh.uv_layers.active.name,
            "uv_layers": _uv_names(mesh),
            "material_slots": _material_slots(mesh),
            "topology_counts": list(after_topology["counts"])}
