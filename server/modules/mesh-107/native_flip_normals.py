"""MESH-107 strict native face-normal flip adapter."""
import bpy
import bmesh


def _need(value, message):
    if not value:
        raise ValueError("翻转法线：" + message)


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
    _need(isinstance(data, dict) and set(data) == {'mode', 'ids', 'method'} and
          data['mode'] == 'f' and data['method'] == 'FLIP',
          "需要面模式和 FLIP 方法")
    ids = data['ids']
    _need(isinstance(ids, list) and 1 <= len(ids) <= 2000 and
          len(ids) == len(set(ids)) and
          all(type(i) is int and 0 <= i < len(mesh.polygons) for i in ids),
          "面选择已失效")
    _need(all(not mesh.polygons[i].hide and
              all(not mesh.vertices[v].hide for v in mesh.polygons[i].vertices)
              for i in ids), "选择含隐藏面或顶点")
    return mesh


def _winding(mesh):
    return [tuple(poly.vertices) for poly in mesh.polygons]


def _directed_cycle(row):
    return frozenset((row[index], row[(index + 1) % len(row)])
                     for index in range(len(row)))


def _reversed_cycle(row):
    return frozenset((row[(index + 1) % len(row)], row[index])
                     for index in range(len(row)))


def apply_flip_normals(ob, data, *, editable=lambda _: True,
                       selectable=True, limit=30000):
    mesh = _validate(ob, data, editable=editable, selectable=selectable,
                     limit=limit)
    ids = list(data['ids'])
    before = _winding(mesh)
    scratch_scene = bpy.data.scenes.new('Web Flip Normals Scratch')
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new('Web Flip Normals Scratch', scratch_mesh)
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
            bm.faces.ensure_lookup_table()
            bm.faces.index_update()
            # A copied mesh may carry its source selection state. Clear every
            # domain before selecting exactly the requested faces so the native
            # operator cannot widen the edit through stale selection bits.
            for sequence in (bm.verts, bm.edges, bm.faces):
                for element in sequence:
                    element.select_set(False)
            for face in bm.faces:
                face.select_set(face.index in ids)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.flip_normals()
            _need('FINISHED' in result, "原生翻转法线未完成")
            _need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),
                  "无法结束隔离编辑模式")
        scratch_mesh.update()
        after = _winding(scratch_mesh)
        selected = set(ids)
        _need(all((_directed_cycle(after[index]) ==
                   (_reversed_cycle(before[index]) if index in selected
                    else _directed_cycle(before[index])))
                  for index in range(len(before))), "原生绕向回读不一致")
        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        _need(all((_directed_cycle(_winding(mesh)[index]) ==
                   (_reversed_cycle(before[index]) if index in selected
                    else _directed_cycle(before[index])))
                  for index in range(len(before))), "回写绕向不一致")
        return {'method': 'FLIP', 'mode': 'f', 'selected': ids,
                'changed': ids, 'count': [len(mesh.vertices), len(mesh.edges),
                                          len(mesh.polygons), len(mesh.loops)]}
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
