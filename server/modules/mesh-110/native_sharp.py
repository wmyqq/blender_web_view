"""MESH-110 strict native sharp mark/clear adapter."""
import bpy
import bmesh


def _need(value, message):
    if not value:
        raise ValueError("原生 锐边：" + message)


def _validate(ob, data, *, editable, selectable, limit):
    _need(ob and ob.type == 'MESH' and ob.mode == 'OBJECT' and
          not ob.data.is_editmode and editable(ob) and selectable and
          ob.visible_get() and not ob.hide_select, "需要可见可选本地网格")
    mesh = ob.data
    _need(not any(mod.show_viewport for mod in ob.modifiers),
          "带活动视口修改器暂不支持")
    _need(max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit and
          len(mesh.loops) <= limit * 4, "网格超过编辑上限")
    _need(isinstance(data, dict) and set(data) == {'mode', 'ids', 'clear'} and
          data['mode'] == 'e' and type(data['clear']) is bool,
          "需要边模式和布尔清除开关")
    ids = data['ids']
    _need(isinstance(ids, list) and 1 <= len(ids) <= 2000 and
          len(ids) == len(set(ids)) and
          all(type(i) is int and 0 <= i < len(mesh.edges) for i in ids),
          "边选择已失效")
    _need(all(not mesh.edges[i].hide and
              all(not mesh.vertices[v].hide for v in mesh.edges[i].vertices)
              for i in ids), "选择含隐藏边或顶点")
    return mesh


def apply_sharp_native(ob, data, *, editable=lambda _: True,
                      selectable=True, limit=30000):
    mesh = _validate(ob, data, editable=editable, selectable=selectable,
                     limit=limit)
    ids = list(data['ids'])
    clear = data['clear']
    before = [bool(edge.use_edge_sharp) for edge in mesh.edges]
    scratch_scene = bpy.data.scenes.new('Web Sharp Scratch')
    scratch_mesh = mesh.copy()
    scratch_object = bpy.data.objects.new('Web Sharp Scratch', scratch_mesh)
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
            for sequence in (bm.verts, bm.edges, bm.faces):
                for element in sequence:
                    element.select_set(False)
            for edge in bm.edges:
                edge.select_set(edge.index in ids)
            bmesh.update_edit_mesh(scratch_mesh, destructive=False)
            with bpy.context.temp_override(edit_object=scratch_object):
                result = bpy.ops.mesh.mark_sharp(clear=clear)
            _need('FINISHED' in result, "原生 Sharp 操作未完成")
            _need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),
                  "无法结束隔离编辑模式")
        scratch_mesh.update()
        after = [bool(edge.use_edge_sharp) for edge in scratch_mesh.edges]
        expected = before[:]
        for index in ids:
            expected[index] = not clear
        _need(after == expected, "原生 Sharp 回读不一致")
        out = bmesh.new(use_operators=True)
        try:
            out.from_mesh(scratch_mesh)
            out.to_mesh(mesh)
        finally:
            out.free()
        mesh.update()
        _need([bool(edge.use_edge_sharp) for edge in mesh.edges] == expected,
              "回写 Sharp 不一致")
        return {'mode': 'e', 'clear': clear, 'selected': ids,
                'marked': [index for index, value in enumerate(expected) if value]}
    finally:
        bpy.data.objects.remove(scratch_object, do_unlink=True)
        bpy.data.meshes.remove(scratch_mesh)
        bpy.data.scenes.remove(scratch_scene)
