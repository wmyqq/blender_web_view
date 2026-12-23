"""Independent Blender RNA oracle and readback for renaming an existing UV layer."""
import json
import sys

import bpy


MAIN = 'UV layer rename workpiece'
PEER = 'Independent UV peer'
LIMIT = '64 imported UV layers'
OVER = '65 imported UV layers'
NO_MAP = 'No UV target'
HIDDEN = 'Hidden UV target'
HIDDEN_ELEMENT = 'Hidden-element UV target'
READONLY = 'Unselectable UV target'
COLLECTION_LOCKED = 'Visible rename UV target in locked collection'
SHARED = 'Shared UV target'
MODIFIER = 'Modified UV target'
KEYED = 'Shape-key UV target'
ANIMATED = 'Animated UV target'
NO_FACE = 'UV target without face'
ROOT = 'Native active root'
OLD = ' 旧活动UV · 原生 '
TARGET = '其它UV +%#'
LONG_NAME = '图' * 21
RENAMED_RENDER = '新的渲染图 · 精确命名'
GENERIC_CONFLICT = 'Ordinary attribute conflict'
MALFORMED_FLAGS = 'UV source with a malformed companion'
BOUND_MATERIAL = 'UV target with a plain bound material'
DEPENDENCY = 'Material explicitly reads old UV'
DATA_SOURCE = 'UV target referenced by a different object'
DATA_OWNER = 'Outside Data Transfer consumer'
OLD_RESERVED = 'UV target with legacy reserved name'
OLD_RESERVED_NAME = '.pn.Legacy UV name'
NESTED_DEPENDENCY = 'Nested shader explicitly reads old UV'
COLLISIONS = {'.pn.': 'Pin companion taken', '.vs.': 'Vertex flag taken', '.es.': '限' * 21}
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


def named_dependency(obj, nested=False):
    material = bpy.data.materials.new(obj.name + ' material')
    obj.data.materials.append(material)
    material.use_nodes = True
    tree = material.node_tree
    texture = tree.nodes.new('ShaderNodeTexImage')
    shader = next(node for node in tree.nodes if node.type == 'BSDF_PRINCIPLED')
    tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    if not nested:
        node = tree.nodes.new('ShaderNodeUVMap')
        node.uv_map = OLD
        tree.links.new(node.outputs['UV'], texture.inputs['Vector'])
        return
    group = bpy.data.node_groups.new('Nested named UV consumer', 'ShaderNodeTree')
    group.interface.new_socket(name='UV', in_out='OUTPUT', socket_type='NodeSocketVector')
    reader = group.nodes.new('ShaderNodeUVMap')
    reader.uv_map = OLD
    endpoint = group.nodes.new('NodeGroupOutput')
    group.links.new(reader.outputs['UV'], endpoint.inputs['UV'])
    wrapper = tree.nodes.new('ShaderNodeGroup')
    wrapper.node_tree = group
    tree.links.new(wrapper.outputs['UV'], texture.inputs['Vector'])



def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    main = strip(MAIN)
    main.data.attributes.new(GENERIC_CONFLICT, 'FLOAT', 'POINT').data[1].value = .5
    for prefix, name in COLLISIONS.items():
        key = prefix + name
        flag = main.data.attributes.new(key, 'BOOLEAN', 'CORNER')
        assert flag.name == key
        flag.data[0].value = True
    main.data.attributes.active = main.data.attributes[OLD]
    peer = main.copy()
    peer.name = PEER
    peer.location.x = 4
    peer.data = main.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    assert peer.data != main.data and peer.data.users == main.data.users == 1
    many_layers(LIMIT, 64, 8)
    many_layers(OVER, 65, 12)
    strip(NO_MAP, 16, maps=False)
    legacy = strip(OLD_RESERVED, 18).data
    legacy_map = legacy.uv_layers.new(name=OLD_RESERVED_NAME, do_init=False)
    assert legacy_map is not None and legacy_map.name == OLD_RESERVED_NAME
    wrong = strip(MALFORMED_FLAGS, 23).data
    wrong.attributes.remove(wrong.attributes['.pn.'+OLD])
    bogus = wrong.attributes.new('.pn.'+OLD, 'FLOAT', 'POINT')
    assert bogus.name == '.pn.'+OLD
    bogus.data[0].value = .25
    bare = strip(BOUND_MATERIAL, 17)
    bare.data.materials.append(bpy.data.materials.new('Unconfigured attached material'))
    named_dependency(strip(DEPENDENCY, 19))
    named_dependency(strip(NESTED_DEPENDENCY, 21), True)
    data_source = strip(DATA_SOURCE, 46)
    data_owner = strip(DATA_OWNER, 47)
    transfer = data_owner.modifiers.new('External original mesh UV reference', 'DATA_TRANSFER')
    transfer.object = data_source
    transfer.use_loop_data = True
    transfer.data_types_loops = {'UV'}
    assert data_source.data.users == 1 and len(data_source.modifiers) == 0
    assert data_owner in bpy.data.user_map(subset={data_source})[data_source]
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


def oracle(ob, old_name, new_name):
    before = inspect(ob)
    layer = ob.data.uv_layers.get(old_name)
    assert layer is not None and layer.name == old_name
    layer.name = new_name
    assert layer.name == new_name, "Blender adjusted the requested UV name"
    after = inspect(ob)
    expected = dict(before)
    expected['uv_maps'] = [new_name if name == old_name else name for name in before['uv_maps']]
    for key in ('uv_active', 'uv_render', 'uv_clone', 'attribute_active'):
        if before[key] == old_name:
            expected[key] = new_name
    rename = {old_name: new_name, **{prefix+old_name: prefix+new_name for prefix in ('.pn.', '.vs.', '.es.')}}
    expected['mesh_attributes'] = {rename.get(key, key): value for key, value in before['mesh_attributes'].items()}
    assert after == expected
    return after


def emit(value):
    print('UV07_NATIVE ' + json.dumps(value, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(oracle(bpy.data.objects[args[1]], args[2], args[3]))
    elif args[0] == 'matrix':
        main, peer = bpy.data.objects[MAIN], bpy.data.objects[PEER]
        original, original_peer = inspect(main), inspect(peer)
        assert original == original_peer
        assert original['uv_active'] == OLD
        assert original['uv_render'] == RENDER and original['uv_clone'] == OLD
        assert original['attribute_active'] == OLD
        assert original['color_active'] == CORNER_COLOR and original['color_default'] == POINT_COLOR
        assert all(prefix + RENDER not in original['mesh_attributes'] for prefix in ('.pn.', '.es.', '.vs.'))
        first = oracle(main, OLD, LONG_NAME)
        second = oracle(main, RENDER, RENAMED_RENDER)
        assert first['uv_active'] == first['uv_clone'] == first['attribute_active'] == LONG_NAME
        assert first['uv_render'] == RENDER
        assert second['uv_active'] == second['uv_clone'] == second['attribute_active'] == LONG_NAME
        assert second['uv_render'] == RENAMED_RENDER
        assert all(len((prefix + LONG_NAME).encode('utf-8')) == 67
                   and prefix + LONG_NAME in first['mesh_attributes'] for prefix in ('.pn.', '.es.', '.vs.'))
        assert inspect(peer) == original_peer
        limited = bpy.data.objects[LIMIT]
        limit_result = oracle(limited, L_LIMIT_LAST, 'Renamed imported layer 63')
        assert len(limit_result['uv_maps']) == 64 and limit_result['attribute_active'] is None
        for key in (DEPENDENCY, NESTED_DEPENDENCY):
            material = bpy.data.objects[key].data.materials[0]
            tree = material.node_tree
            if key == NESTED_DEPENDENCY:
                tree = next(node for node in tree.nodes if node.type == 'GROUP').node_tree
            reader = next(node for node in tree.nodes if node.bl_idname == 'ShaderNodeUVMap')
            assert reader.uv_map == OLD
        data_source = bpy.data.objects[DATA_SOURCE]
        owners = sorted(owner.name for owner in bpy.data.user_map(subset={data_source})[data_source])
        assert DATA_OWNER in owners
        emit({'target_utf8': len(LONG_NAME.encode('utf-8')), 'native_markers': [first['uv_active'], first['uv_clone'], second['uv_render']],
              'other_native_focus': second['attribute_active'], 'peer_exact': True,
              'existing_layers': len(limit_result['uv_maps']), 'external_user_map': owners})
    else:
        raise ValueError(args[0])
