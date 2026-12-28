"""MESH-108 strict native edge rotate adapter.

This is intentionally a separate operation from the existing BMesh rotate_edge
path so the public behavior is not narrowed while native parity is verified.
"""
import bpy
import bmesh
import math


def _need(value, message):
    if not value:
        raise ValueError("原生旋转边：" + message)


def _validate(ob, data, *, editable, selectable, limit):
    _need(ob and ob.type == 'MESH' and ob.mode == 'OBJECT' and
          not ob.data.is_editmode and editable(ob) and selectable and
          ob.visible_get() and not ob.hide_select, "需要可见可选本地网格")
    mesh = ob.data
    _need(not mesh.has_custom_normals and not mesh.shape_keys,
          "自定义法线或形态键尚不支持")
    _need(not any(mod.show_viewport for mod in ob.modifiers),
          "带活动视口修改器暂不支持")
    _need(max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit and
          len(mesh.loops) <= limit * 4, "网格超过编辑上限")
    _need(isinstance(data, dict) and set(data) == {'mode', 'ids', 'ccw'} and
          data['mode'] == 'e' and type(data['ccw']) is bool,
          "需要边模式和布尔旋转方向")
    ids = data['ids']
    _need(isinstance(ids, list) and len(ids) == 1 and type(ids[0]) is int and
          0 <= ids[0] < len(mesh.edges), "仅支持一个有效边")
    edge = mesh.edges[ids[0]]
    _need(not edge.hide and all(not mesh.vertices[v].hide for v in edge.vertices),
          "选择含隐藏边或顶点")
    _need(len(edge.vertices) == 2, "边数据无效")
    return mesh, ids[0]


def _counts(mesh):
    return (len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops))


def _coords(mesh):
    return [tuple(vertex.co) for vertex in mesh.vertices]


def apply_edge_rotate_native(ob, data, *, editable=lambda _: True,
                             selectable=True, limit=30000):
    mesh, edge_id = _validate(ob, data, editable=editable, selectable=selectable,
                              limit=limit)
    before_counts = _counts(mesh)
    before_coords = _coords(mesh)
    scratch_scene = bpy.data.scenes.new('Web Edge Rotate Scratch')
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new('Web Edge Rotate Scratch', scratch_mesh)
    scratch_scene.collection.objects.link(scratch_object)
    view_layer = scratch_scene.view_layers[0]
    view_layer.objects.active = scratch_object
    scratch_object.select_set(True, view_layer=view_layer)
    try:
        with bpy.context.temp_override(scene=scratch_scene,
                                       view_layer=view_layer,
                                       active_object=scratch_object,
                                       object=scratch_object):
            _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),
                  "无法进入隔离编辑模式")
            bm = bmesh.from_edit_mesh(scratch_mesh)
            bm.edges.ensure_lookup_table()
            bm.edges.index_update()
            edge = bm.edges[edge_id]
            _need(edge.is_valid and edge.is_manifold and edge.is_contiguous,
                  "需要一条内部流形边及两侧同向面")
            faces = list(edge.link_faces)
            _need(len(faces) == 2 and all(len(face.verts) in (3, 4) for face in faces),
                  "仅支持相邻三角面或四边面")
            _need(len(faces[0].verts) == len(faces[1].verts),
                  "两侧面的边数必须一致")
            face_size = len(faces[0].verts)
            region = {vertex for face in faces for vertex in face.verts}
            _need(len(region) == 2 * len(faces[0].verts) - 2,
                  "局部区域不是可旋转的完整相邻面")
            _need(all(not face.hide and all(not item.hide for item in face.edges)
                      for face in faces) and all(not vertex.hide for vertex in region),
                  "局部区域含隐藏元素")
            _need(all(face.material_index == faces[0].material_index and
                      face.smooth == faces[0].smooth for face in faces),
                  "材质或平滑状态不一致")
            _need(not edge.seam, "不能旋转 UV 接缝分界")
            for sequence in (bm.verts, bm.edges, bm.faces):
                for element in sequence:
                    element.select_set(False)
            edge.select_set(True)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.edge_rotate(use_ccw=data['ccw'])
            _need('FINISHED' in result, "原生旋转边未完成")
            _need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),
                  "无法结束隔离编辑模式")
        scratch_mesh.update()
        after_counts = _counts(scratch_mesh)
        _need(after_counts == before_counts, "旋转改变了网格计数")
        _need(_coords(scratch_mesh) == before_coords, "旋转改变了顶点坐标")
        _need(all(len(face.vertices) == face_size
                  for face in scratch_mesh.polygons if face.index in (0, 1)),
              "原生结果不是受限面类型")
        selected = [edge.index for edge in scratch_mesh.edges if edge.select]
        _need(len(selected) == 1, "原生结果未返回唯一旋转边")
        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        _need(_counts(mesh) == before_counts and _coords(mesh) == before_coords,
              "回写改变了受保护数据")
        return {'mode': 'e', 'ccw': data['ccw'], 'source': [edge_id],
                'selected': selected, 'before': list(before_counts),
                'after': list(after_counts)}
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
