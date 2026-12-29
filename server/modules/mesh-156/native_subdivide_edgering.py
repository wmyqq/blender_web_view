"""MESH-156 isolated Blender-native Subdivide Edge Ring adapter."""
import math
import bmesh
import bpy

_MAX_SELECTION = 20000
_INTERPOLATIONS = frozenset({"LINEAR", "PATH", "SURFACE"})
_PROFILES = frozenset({"SMOOTH", "SPHERE", "ROOT", "INVERSE_SQUARE",
                       "SHARP", "LINEAR"})


def _need(value, message):
    if not value:
        raise ValueError("原生 Subdivide Edge Ring：" + message)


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
    _need(isinstance(data, dict)
          and set(data) == {"edge_ids", "number_cuts", "interpolation",
                            "smoothness", "profile_shape_factor",
                            "profile_shape"}, "参数字段不完整")
    edge_ids = data["edge_ids"]
    _need(isinstance(edge_ids, list) and len(edge_ids) == 1
          and type(edge_ids[0]) is int and 0 <= edge_ids[0] < len(mesh.edges),
          "需要一个有效 edge seed")
    number_cuts = data["number_cuts"]
    _need(type(number_cuts) is int and 1 <= number_cuts <= 100,
          "number_cuts 必须是 1 到 100 的整数")
    interpolation = data["interpolation"]
    _need(isinstance(interpolation, str) and interpolation in _INTERPOLATIONS,
          "interpolation 无效")
    smoothness = data["smoothness"]
    _need(type(smoothness) in (int, float) and not isinstance(smoothness, bool)
          and math.isfinite(float(smoothness)) and 0 <= float(smoothness) <= 1,
          "smoothness 必须是 0 到 1 的有限数")
    profile_factor = data["profile_shape_factor"]
    _need(type(profile_factor) in (int, float)
          and not isinstance(profile_factor, bool)
          and math.isfinite(float(profile_factor))
          and -1 <= float(profile_factor) <= 1,
          "profile_shape_factor 必须在 -1 到 1")
    profile = data["profile_shape"]
    _need(isinstance(profile, str) and profile in _PROFILES,
          "profile_shape 无效")
    vertices = _vertices(mesh)
    _need(all(all(math.isfinite(value) for value in key) for key in vertices),
          "网格包含非有限顶点坐标")
    _need(len(set(vertices)) == len(vertices),
          "网格包含重合顶点，无法安全保留几何身份")
    _need(not any(_hidden(mesh, vertices).values()), "含隐藏元素的网格暂不支持")
    _assert_uv_material_data(mesh)
    return (mesh, int(edge_ids[0]), number_cuts, interpolation,
            float(smoothness), float(profile_factor), profile, vertices)


def _select_seed(mesh, edge_id):
    _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
          "无法进入编辑模式")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    seed = bm.edges[edge_id]
    seed.select_set(True)
    bm.select_history.clear()
    bm.select_history.add(seed)
    bmesh.update_edit_mesh(mesh, destructive=False)
    _need("FINISHED" in bpy.ops.mesh.loop_multi_select(ring=True),
          "无法建立原生 edge ring")


def apply_subdivide_edgering(ob, data, *, editable=lambda _: True,
                             selectable=True, limit=30000):
    """Invoke native loop selection then mesh.subdivide_edgering exactly once."""
    (mesh, edge_id, number_cuts, interpolation, smoothness,
     profile_factor, profile, before_vertices) = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit)
    before_topology = _topology(mesh)
    before_uv_names = _uv_names(mesh)
    before_materials = _material_slots(mesh)
    before_hidden = _hidden(mesh, before_vertices)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _select_seed(mesh, edge_id)
        result = bpy.ops.mesh.subdivide_edgering(
            number_cuts=number_cuts,
            interpolation=interpolation,
            smoothness=smoothness,
            profile_shape_factor=profile_factor,
            profile_shape=profile,
        )
        _need("FINISHED" in result,
              "Blender 原生 subdivide_edgering 未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise
    mesh.update()
    after_topology = _topology(mesh)
    after_vertices = after_topology["vertices"]
    _need(all(all(math.isfinite(value) for value in key)
              for key in after_vertices),
          "细分产生了非有限顶点坐标")
    _need(len(set(after_vertices)) == len(after_vertices),
          "细分产生了重合顶点")
    _need(all(before_topology["counts"][index]
              <= after_topology["counts"][index] for index in range(4)),
          "细分意外减少了拓扑数量")
    _need(set(before_vertices).issubset(set(after_vertices)),
          "细分意外移动了已有顶点")
    _need(_uv_names(mesh) == before_uv_names,
          "细分意外改变了 UV 层身份")
    _need(_material_slots(mesh) == before_materials,
          "细分意外改变了材质槽身份")
    _need(_hidden(mesh, after_vertices) == before_hidden,
          "细分意外改变了隐藏状态")
    _assert_uv_material_data(mesh)
    return {
        "edge_ids": [edge_id],
        "number_cuts": number_cuts,
        "interpolation": interpolation,
        "smoothness": smoothness,
        "profile_shape_factor": profile_factor,
        "profile_shape": profile,
        "before_counts": list(before_topology["counts"]),
        "after_counts": list(after_topology["counts"]),
        "uv_layers": _uv_names(mesh),
        "material_slots": _material_slots(mesh),
    }
