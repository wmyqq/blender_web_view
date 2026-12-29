"""MESH-144 strict native Fill leaf for one closed boundary edge ring.

This adapter intentionally delegates topology creation to Blender's native
``bpy.ops.mesh.fill``.  It only accepts an unhidden, single connected cycle of
selected boundary edges on a mesh with no existing faces; no custom topology
or attribute reconstruction is performed.
"""
import bpy
import bmesh

_MAX_SELECTION = 2000


def _need(value, message):
    if not value:
        raise ValueError("原生 Fill：" + message)


def _counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)


def _coords(mesh):
    return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]


def _edge_pairs(mesh):
    return [tuple(sorted(int(index) for index in edge.vertices)) for edge in mesh.edges]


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


def _material_slots(mesh):
    return [slot.name if slot else None for slot in mesh.materials]


def _uv_names(mesh):
    return [layer.name for layer in mesh.uv_layers]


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
    _need(not mesh.polygons,
          "当前叶卡只接受尚未有面的边界环")
    _need(isinstance(data, dict) and set(data) == {"edge_ids"},
          "需要 edge_ids")
    ids = data["edge_ids"]
    _need(
        isinstance(ids, list)
        and 3 <= len(ids) <= _MAX_SELECTION
        and len(ids) == len(set(ids))
        and all(type(index) is int and 0 <= index < len(mesh.edges)
                for index in ids),
        "边选择已失效",
    )
    _need(not any(_hidden(mesh).values()), "含隐藏元素的网格暂不支持")

    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        bm.verts.ensure_lookup_table()
        bm.edges.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        adjacency = {}
        selected_vertices = set()
        for index in ids:
            edge = bm.edges[index]
            _need(len(edge.verts) == 2, "边拓扑无效")
            _need(not edge.link_faces, "边已连接面")
            first, second = (int(vertex.index) for vertex in edge.verts)
            _need(first != second, "边不能连接自身")
            selected_vertices.update((first, second))
            adjacency.setdefault(first, set()).add(second)
            adjacency.setdefault(second, set()).add(first)
        _need(len(selected_vertices) == len(ids),
              "边界环不能包含重复/分支顶点")
        _need(all(len(neighbors) == 2 for neighbors in adjacency.values()),
              "需要每个顶点度数均为 2 的闭合边界环")
        start = next(iter(selected_vertices))
        visited = {start}
        stack = [start]
        while stack:
            vertex = stack.pop()
            for neighbor in adjacency[vertex]:
                if neighbor not in visited:
                    visited.add(neighbor)
                    stack.append(neighbor)
        _need(visited == selected_vertices, "边界环必须单一连通")
    finally:
        bm.free()
    return mesh, list(ids)


def apply_fill(
    ob,
    data,
    *,
    editable=lambda _: True,
    selectable=True,
    limit=30000,
):
    """Create faces with native ``mesh.fill`` for one validated edge cycle."""
    mesh, ids = _validate(
        ob, data, editable=editable, selectable=selectable, limit=limit
    )
    before_counts = _counts(mesh)
    before_coords = _coords(mesh)
    before_edges = _edge_pairs(mesh)
    before_hidden = _hidden(mesh)
    before_material_slots = _material_slots(mesh)
    before_uv_names = _uv_names(mesh)

    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),
              "无法进入编辑模式")
        bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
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
        selected_vertices = set()
        for index in ids:
            edge = bm.edges[index]
            edge.select_set(True)
            selected_vertices.update(vertex.index for vertex in edge.verts)
        for index in selected_vertices:
            bm.verts[index].select_set(True)
        bmesh.update_edit_mesh(mesh, destructive=False)
        result = bpy.ops.mesh.fill()
        _need("FINISHED" in result, "Blender 原生 Fill 未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),
              "无法结束编辑模式")
    except Exception:
        if ob.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        raise

    mesh.update()
    after_counts = _counts(mesh)
    after_coords = _coords(mesh)
    after_edges = _edge_pairs(mesh)
    after_hidden = _hidden(mesh)
    after_material_slots = _material_slots(mesh)
    after_uv_names = _uv_names(mesh)
    _need(after_counts[0] == before_counts[0], "Fill 改变了顶点计数")
    _need(after_counts[1] >= before_counts[1], "Fill 删除了原有边")
    _need(after_counts[2] >= 1, "Fill 未创建面")
    _need(after_counts[3] == sum(len(poly.vertices) for poly in mesh.polygons),
          "Fill 产生了无效循环计数")
    _need(after_coords == before_coords, "Fill 意外改变了顶点坐标")
    _need(set(before_edges).issubset(set(after_edges)),
          "Fill 意外改变了原有边")
    _need(after_hidden == before_hidden, "Fill 意外改变了隐藏状态")
    _need(after_material_slots == before_material_slots,
          "Fill 意外改变了材质槽")
    _need(after_uv_names == before_uv_names,
          "Fill 意外改变了 UV 图层")
    return {
        "edge_ids": ids,
        "before_counts": list(before_counts),
        "after_counts": list(after_counts),
        "before_edges": before_edges,
        "after_edges": after_edges,
        "selection": _selection(mesh),
        "material_slots": after_material_slots,
        "uv_layers": after_uv_names,
    }
