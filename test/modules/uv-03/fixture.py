"""UV-03 independent native Blender RNA oracle and archive inspector."""
import json
import sys

import bpy


ZERO = 'First UV in blank mesh'
COPY = 'Copy native active UV'
PEER = 'Independent mesh ID peer'
CAPPED = 'Native UV capacity boundary'
HIDDEN_OBJECT = 'Hidden UV target'
HIDDEN_ELEMENT = 'Hidden UV element'
SHARED = 'Shared UV datablock'
MODIFIER = 'UV target with modifier'
KEYED = 'UV target with shape keys'
ANIMATED = 'UV target with animation'
NO_FACES = 'UV target without faces'
COLLECTION_LOCKED = 'Visible UV create target in locked collection'
NATIVE_ACTIVE = 'Native active control'
RENDER = '渲染图 + #%'
ACTIVE = ' 当前图 · 原生 '
CONFLICT = 'Existing non-UV attribute'
ATTR_FOCUS = 'Attribute focus · 角点'
LONG_CONFLICT = '限' * 21
COMPANIONS = {
    'Pin collision': '.pn.',
    'Vertex selection collision': '.vs.',
    'Edge selection collision': '.es.',
    LONG_CONFLICT: '.pn.',
}


def strip(name, x=0):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata([(i, j, 0) for j in (0, 1) for i in range(3)], [], [(4, 3, 0, 1), (4, 1, 2, 5)])
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    seam = next(edge for edge in mesh.edges if set(edge.vertices) == {1, 4})
    seam.use_seam = True
    seam.use_edge_sharp = True
    mesh.materials.append(bpy.data.materials.new(name + ' front'))
    mesh.materials.append(bpy.data.materials.new(name + ' other'))
    mesh.polygons[1].material_index = 1
    mesh.polygons[1].use_smooth = True
    seam.select = True
    for vi in seam.vertices:
        mesh.vertices[vi].select = True
    vg = ob.vertex_groups.new(name='Imported selection weights')
    vg.add([1, 4], .375, 'REPLACE')
    vg.lock_weight = True
    return ob


def layer(mesh, name, layer_id):
    uv = mesh.uv_layers.new(name=name, do_init=False)
    assert uv is not None and uv.name == name
    values = mesh.attributes[name]
    for i, data in enumerate(values.data):
        data.vector = (layer_id * 7 + (i - 2) * .375, layer_id * -3 + (i % 4 - 2) * .625)
        uv.pin[i].value = i in (0, 7)
        uv.vertex_selection[i].value = i in (1, 5)
        uv.edge_selection[i].value = i in (2, 6)
    return uv


def focus_attribute(mesh):
    # An ordinary CORNER BOOLEAN is distinct from the native active UV map,
    # and is ordered after a newly inserted FLOAT2 in Blender 4.3.2.
    attr = mesh.attributes.new(ATTR_FOCUS, 'BOOLEAN', 'CORNER')
    attr.data[0].value = True
    mesh.attributes.active = attr
    assert mesh.attributes.active.name == ATTR_FOCUS


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    zero = strip(ZERO).data
    focus_attribute(zero)
    zero.attributes.active = None
    assert zero.attributes.active is None
    copy = strip(COPY, 4)
    layer(copy.data, RENDER, 0)
    layer(copy.data, ACTIVE, 1)
    copy.data.uv_layers.active_index = 1
    render = copy.data.uv_layers[0]
    render.active_render = True
    render.active_clone = True
    extra = copy.data.attributes.new(CONFLICT, 'FLOAT', 'POINT')
    extra.data[1].value = .125
    for name, prefix in COMPANIONS.items():
        key = prefix + name
        attr = copy.data.attributes.new(key, 'BOOLEAN', 'CORNER')
        assert attr.name == key
        attr.data[0].value = True
    focus_attribute(copy.data)
    # Blender may share the underlying CustomData storage until a write;
    # target and peer are distinct mesh IDs and should remain independent.
    peer = copy.copy()
    peer.data = copy.data.copy()
    peer.name = PEER
    peer.location.x = 8
    bpy.context.scene.collection.objects.link(peer)
    assert peer.data != copy.data and peer.data.users == copy.data.users == 1

    capped = strip(CAPPED, 12)
    for i in range(7):
        uv = capped.data.uv_layers.new(name='Layer %d' % (i + 1), do_init=False)
        assert uv is not None
    assert len(capped.data.uv_layers) == 7
    focus_attribute(capped.data)
    strip(HIDDEN_OBJECT, 16).hide_set(True)
    strip(HIDDEN_ELEMENT, 20).data.polygons[1].hide = True
    shared = strip(SHARED, 24)
    shared_peer = shared.copy()
    shared_peer.name = 'Actually shared UV peer'
    shared_peer.location.x = 28
    bpy.context.scene.collection.objects.link(shared_peer)
    assert shared.data.users == 2
    strip(MODIFIER, 32).modifiers.new('Disabled but present', 'MIRROR').show_viewport = False
    keyed = strip(KEYED, 36)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Shape')
    strip(ANIMATED, 40).keyframe_insert(data_path='location', frame=1)
    no_faces = bpy.data.meshes.new(NO_FACES + ' mesh')
    no_faces.from_pydata([(0, 0, 0), (1, 0, 0)], [(0, 1)], [])
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(NO_FACES, no_faces))

    locked = strip(COLLECTION_LOCKED, 44)
    layer(locked.data, RENDER, 0)
    hidden_selection = bpy.data.collections.new('Collection disallows selection')
    bpy.context.scene.collection.children.link(hidden_selection)
    hidden_selection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    hidden_selection.hide_select = True
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked.data.users == 1
    assert locked not in bpy.context.selectable_objects

    control = strip(NATIVE_ACTIVE, -4)
    bpy.context.view_layer.objects.active = control
    control.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def attributes_snapshot(mesh):
    fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value', 'INT8': 'value',
              'FLOAT_VECTOR': 'vector', 'FLOAT2': 'vector', 'INT32_2D': 'value',
              'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}
    result = {}
    for attr in mesh.attributes:
        values = [getattr(item, fields[attr.data_type]) for item in attr.data]
        result[attr.name] = {'domain': attr.domain, 'type': attr.data_type,
                             'values': [v if isinstance(v, (bool, int, float, str)) else list(v) for v in values]}
    return result


def flags(attrs, name, prefix, loop_count):
    key = prefix + name
    # The native prefix budget adds four bytes to the accepted 63-byte name.
    # Never guess a truncated key or invoke the lazily creating flag getter.
    attr = attrs.get(key) if len(key.encode('utf-8')) <= 67 else None
    if attr is None:
        return [False] * loop_count
    assert (attr['domain'], attr['type']) == ('CORNER', 'BOOLEAN')
    return attr['values']


def inspect(ob):
    mesh = ob.data
    attrs = attributes_snapshot(mesh)
    return {
        'attributes': attrs,
        'topology': {
            'coords': [list(v.co) for v in mesh.vertices],
            'edges': [list(e.vertices) for e in mesh.edges],
            'faces': [[list(p.vertices), list(p.loop_indices)] for p in mesh.polygons],
            'loops': [[loop.vertex_index, loop.edge_index] for loop in mesh.loops],
        },
        'base': {
            'seams': [e.use_seam for e in mesh.edges],
            'sharp': [e.use_edge_sharp for e in mesh.edges],
            'smooth': [f.use_smooth for f in mesh.polygons],
            'material': [m.name for m in mesh.materials],
            'material_indices': [p.material_index for p in mesh.polygons],
            'groups': [[g.name, g.lock_weight] for g in ob.vertex_groups],
            'weights': [[[g.group, g.weight] for g in v.groups] for v in mesh.vertices],
            'ordinary_attribute': [a.value for a in mesh.attributes[CONFLICT].data] if CONFLICT in mesh.attributes else None,
            'selection': [[[item.select, item.hide] for item in seq] for seq in (mesh.vertices, mesh.edges, mesh.polygons)],
            'mode': ob.mode,
            'users': mesh.users,
        },
        'active': mesh.uv_layers.active.name if mesh.uv_layers.active else None,
        'attribute_active': mesh.attributes.active.name if mesh.attributes.active else None,
        'uv': [{
            'name': uv.name,
            'render': uv.active_render,
            'clone': uv.active_clone,
            'coords': [list(item.vector) for item in uv.uv],
            'pins': flags(attrs, uv.name, '.pn.', len(mesh.loops)),
            'vertices': flags(attrs, uv.name, '.vs.', len(mesh.loops)),
            'edges': flags(attrs, uv.name, '.es.', len(mesh.loops)),
        } for uv in mesh.uv_layers],
        'native': {
            'active': bpy.context.view_layer.objects.active.name,
            'selected': sorted(obj.name for obj in bpy.context.selected_objects),
            'selection_mode': list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync': bpy.context.scene.tool_settings.use_uv_select_sync,
        },
    }


def oracle(obj, name, method):
    """Use Blender's direct native operations on a disposable process/file."""
    attributes = obj.data.attributes
    generic_focus = attributes.active.name if attributes.active else None
    layers = obj.data.uv_layers
    before = layers.active
    if method == 'COPY_ACTIVE':
        assert before is not None
    new = layers.new(name=name, do_init=method == 'COPY_ACTIVE')
    assert new is not None and new.name == name
    layers.active_index = len(layers) - 1
    # The product's contract preserves the general attribute by identity
    # rather than Blender's unstable active index after adding a FLOAT2.
    attributes.active = attributes[generic_focus] if generic_focus is not None else None
    return inspect(obj)


def emit(value):
    print('UV03_NATIVE ' + json.dumps(value, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(oracle(bpy.data.objects[args[1]], args[2], args[3]))
    elif args[0] == 'matrix':
        empty = oracle(bpy.data.objects[ZERO], 'First 组', 'EMPTY')
        copy = bpy.data.objects[COPY]
        peer = bpy.data.objects[PEER]
        source = inspect(copy)
        unchanged_peer = inspect(peer)
        copied = oracle(copy, 'New 组', 'COPY_ACTIVE')
        assert empty['uv'][0]['render'] and empty['uv'][0]['clone']
        assert all(uv == [0, 0] for uv in empty['uv'][0]['coords'])
        assert copied['uv'][:2] == source['uv']
        assert copied['uv'][2]['coords'] == source['uv'][1]['coords']
        assert not any(flag for key in ('pins', 'vertices', 'edges') for flag in copied['uv'][2][key])
        assert not copied['uv'][2]['render'] and not copied['uv'][2]['clone']
        copy.data.attributes['New 组'].data[0].vector = (69.5, -7.0)
        assert inspect(copy)['uv'][:2] == source['uv']
        assert inspect(peer) == unchanged_peer
        for scene, name in [(empty, 'First 组'), (copied, 'New 组')]:
            assert all(prefix + name not in scene['attributes'] for prefix in ('.pn.', '.vs.', '.es.'))
        layers = bpy.data.objects[CAPPED].data.uv_layers
        assert layers.new(name='Eighth actual map', do_init=False) is not None
        assert layers.new(name='Ninth actual map', do_init=False) is None
        assert len(layers) == 8
        emit({'first_all_zero': True, 'copied_layers': len(copied['uv']), 'new_uv_no_alias': True,
              'native_at_cap': len(layers), 'oversize_companion_bytes': len(('.pn.' + LONG_CONFLICT).encode('utf-8'))})
    else:
        raise ValueError(args[0])
