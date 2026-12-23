"""Independent Blender RNA oracle and readback for changing the active UV map."""
import json
import sys

import bpy


MAIN = 'Native active UV workpiece'
PEER = 'Independent UV peer'
LIMIT = '64 imported UV layers'
OVER = '65 imported UV layers'
NO_MAP = 'No UV target'
HIDDEN = 'Hidden UV target'
HIDDEN_ELEMENT = 'Hidden-element UV target'
READONLY = 'Unselectable UV target'
COLLECTION_LOCKED = 'Visible UV activate target in locked collection'
SHARED = 'Shared UV target'
MODIFIER = 'Modified UV target'
KEYED = 'Shape-key UV target'
ANIMATED = 'Animated UV target'
NO_FACE = 'UV target without face'
ROOT = 'Native active root'
OLD = ' 旧活动UV · 原生 '
TARGET = '图' * 21
RENDER = '渲染 UV +%&#'
FOCUS = '原生通用属性 · 角点'
POINT_COLOR = '颜色 · 点'
CORNER_COLOR = '颜色 · 角'
L_LIMIT_FIRST = 'Imported layer 00'
L_LIMIT_LAST = 'Imported layer 63'


def strip(name, x=0, maps=True):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata([(i, j, 0) for j in (0, 1) for i in range(3)], [], [(4, 3, 0, 1), (4, 1, 2, 5)])
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    seam = next(e for e in mesh.edges if set(e.vertices) == {1, 4})
    seam.use_seam = True
    seam.use_edge_sharp = True
    for i in seam.vertices:
        mesh.vertices[i].select = True
    seam.select = True
    mesh.materials.append(bpy.data.materials.new(name + ' front'))
    mesh.materials.append(bpy.data.materials.new(name + ' other'))
    mesh.polygons[1].material_index = 1
    mesh.polygons[1].use_smooth = True
    group = ob.vertex_groups.new(name='Source group')
    group.add([1, 4], .75, 'REPLACE')
    group.lock_weight = True
    if maps:
        for k, name in enumerate((OLD, TARGET, RENDER)):
            uv = mesh.uv_layers.new(name=name, do_init=False)
            assert uv.name == name
            for i, item in enumerate(mesh.attributes[name].data):
                item.vector = (k * 5 + (i - 2) * .375, k * -5 + (i % 4 - 2) * .625)
                # RENDER has no companion flag attributes at all.
                if k < 2:
                    uv.pin[i].value = i in (0, 7)
                    uv.vertex_selection[i].value = i in (1, 5)
                    uv.edge_selection[i].value = i in (2, 6)
        mesh.uv_layers.active_index = 0
        mesh.uv_layers[0].active_clone = True
        mesh.uv_layers[2].active_render = True
    focus = mesh.attributes.new(FOCUS, 'BOOLEAN', 'CORNER')
    focus.data[0].value = True
    mesh.color_attributes.new(name=POINT_COLOR, type='FLOAT_COLOR', domain='POINT')
    paint = mesh.color_attributes.new(name=CORNER_COLOR, type='BYTE_COLOR', domain='CORNER')
    paint.data[0].color = (.5, .25, .75, 1)
    mesh.color_attributes.active_color = paint
    mesh.color_attributes.default_color_name = POINT_COLOR
    mesh.color_attributes.render_color_index = 0
    mesh.attributes.active = mesh.attributes[FOCUS]
    return ob


def many_layers(name, count, x):
    ob = strip(name, x, maps=False)
    mesh = ob.data
    for i in range(count):
        label = f'Imported layer {i:02d}'
        attribute = mesh.attributes.new(label, 'FLOAT2', 'CORNER')
        assert attribute.name == label
        attribute.data[0].vector = (.25 + i, -.75 - i)
    assert len(mesh.uv_layers) == count
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_clone = True
    mesh.uv_layers[2].active_render = True
    mesh.attributes.active = None
    return ob


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    main = strip(MAIN)
    peer = main.copy()
    peer.name = PEER
    peer.location.x = 4
    peer.data = main.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    assert peer.data != main.data and peer.data.users == main.data.users == 1
    many_layers(LIMIT, 64, 8)
    many_layers(OVER, 65, 12)
    strip(NO_MAP, 16, maps=False)
    strip(HIDDEN, 20).hide_set(True)
    strip(HIDDEN_ELEMENT, 24).data.polygons[1].hide = True
    strip(READONLY, 28).hide_select = True
    locked = strip(COLLECTION_LOCKED, 30)
    collection = bpy.data.collections.new('Collection disallows selection')
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select = True
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked.data.users == 1
    assert locked not in bpy.context.selectable_objects
    shared = strip(SHARED, 32)
    shared_peer = shared.copy()
    shared_peer.name = 'Actually shared peer'
    shared_peer.location.x = 36
    bpy.context.scene.collection.objects.link(shared_peer)
    assert shared.data.users == 2
    strip(MODIFIER, 40).modifiers.new('Disabled mirror', 'MIRROR').show_viewport = False
    shape = strip(KEYED, 44)
    shape.shape_key_add(name='Basis')
    shape.shape_key_add(name='Shape')
    strip(ANIMATED, 48).keyframe_insert(data_path='location', frame=1)
    no_face = bpy.data.meshes.new(NO_FACE)
    no_face.from_pydata([(0, 0, 0), (1, 0, 0)], [(0, 1)], [])
    no_face.uv_layers.new(name=OLD, do_init=False)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(NO_FACE, no_face))
    root = strip(ROOT, -4, maps=False)
    root.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def attrs(mesh):
    fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value', 'INT8': 'value',
              'FLOAT_VECTOR': 'vector', 'FLOAT2': 'vector', 'INT32_2D': 'value',
              'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}
    result = {}
    for attr in mesh.attributes:
        values = [getattr(item, fields[attr.data_type]) for item in attr.data]
        result[attr.name] = {'domain': attr.domain, 'type': attr.data_type,
                             'values': [v if isinstance(v, (bool, int, float, str)) else list(v) for v in values]}
    return result


def inspect(ob):
    mesh = ob.data
    all_attrs = attrs(mesh)
    palette = mesh.color_attributes
    layer = mesh.uv_layers.active
    return {
        'uv_active': layer.name if layer else None,
        'uv_maps': [uv.name for uv in mesh.uv_layers],
        'uv_render': next((uv.name for uv in mesh.uv_layers if uv.active_render), None),
        'uv_clone': next((uv.name for uv in mesh.uv_layers if uv.active_clone), None),
        'mesh_attributes': all_attrs,
        'attribute_active': mesh.attributes.active.name if mesh.attributes.active else None,
        'color_active': palette.active_color.name if palette.active_color else None,
        'color_default': palette.default_color_name,
        'color_render_index': palette.render_color_index,
        'base': {
            'coords': [list(v.co) for v in mesh.vertices],
            'edges': [list(e.vertices) for e in mesh.edges],
            'faces': [[list(p.vertices), list(p.loop_indices)] for p in mesh.polygons],
            'loops': [[item.vertex_index, item.edge_index] for item in mesh.loops],
            'smooth': [p.use_smooth for p in mesh.polygons],
            'seams': [e.use_seam for e in mesh.edges],
            'sharp': [e.use_edge_sharp for e in mesh.edges],
            'materials': [m.name for m in mesh.materials],
            'material_indices': [f.material_index for f in mesh.polygons],
            'groups': [[g.name, g.lock_weight] for g in ob.vertex_groups],
            'weights': [[[g.group, g.weight] for g in v.groups] for v in mesh.vertices],
            'selection': [[[item.select, item.hide] for item in seq] for seq in (mesh.vertices, mesh.edges, mesh.polygons)],
            'object_mode': ob.mode,
            'users': mesh.users,
        },
        'native': {
            'active': bpy.context.view_layer.objects.active.name,
            'selected': sorted(item.name for item in bpy.context.selected_objects),
            'mode': bpy.context.mode,
            'mesh_select_mode': list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync': bpy.context.scene.tool_settings.use_uv_select_sync,
        },
    }


def oracle(ob, to):
    before = inspect(ob)
    idx = before['uv_maps'].index(to)
    # The only native mutation in this independent oracle is the editing UV
    # layer index. The disposable Blender process never saves this change.
    ob.data.uv_layers.active_index = idx
    after = inspect(ob)
    assert after == {**before, 'uv_active': to}
    return after


def emit(value):
    print('UV04_NATIVE ' + json.dumps(value, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(oracle(bpy.data.objects[args[1]], args[2]))
    elif args[0] == 'matrix':
        main, peer = bpy.data.objects[MAIN], bpy.data.objects[PEER]
        original = inspect(main)
        original_peer = inspect(peer)
        assert original == original_peer
        assert original['uv_active'] == OLD
        assert original['uv_render'] == RENDER and original['uv_clone'] == OLD
        assert original['attribute_active'] == FOCUS
        assert original['color_active'] == CORNER_COLOR and original['color_default'] == POINT_COLOR
        assert all(prefix + RENDER not in original['mesh_attributes'] for prefix in ('.pn.', '.es.', '.vs.'))
        assert all(len((prefix + TARGET).encode('utf-8')) == 67
                   and prefix + TARGET in original['mesh_attributes'] for prefix in ('.pn.', '.es.', '.vs.'))
        main_result = oracle(main, TARGET)
        assert inspect(peer) == original_peer
        many = bpy.data.objects[LIMIT]
        original_many = inspect(many)
        assert original_many['uv_active'] == L_LIMIT_FIRST and original_many['attribute_active'] is None
        top = oracle(many, L_LIMIT_LAST)
        assert top['uv_active'] == L_LIMIT_LAST and top['attribute_active'] is None
        assert len(bpy.data.objects[OVER].data.uv_layers) == 65
        emit({'uv_active': main_result['uv_active'], 'render': main_result['uv_render'],
              'clone': main_result['uv_clone'], 'attribute': main_result['attribute_active'],
              'color': main_result['color_active'], 'legacy_map_count': len(top['uv_maps']),
              'legacy_last_active': top['uv_active']})
    else:
        raise ValueError(args[0])
