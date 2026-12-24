"""Independent headless Blender witness for selected-face UV Pin/Unpin."""
import json
import sys

import bmesh
import bpy


ACTIVE = '图' * 21  # Real 63-byte layer name, 67-byte flag companion.
OTHER = ' 原生活动以外 · UV '
EMPTY = 'UV pin target without pin attribute'
MIXED = 'UV pin target with mixed pin flags'
NO_MAP = 'UV pin target without maps'
HIDDEN = 'UV pin target with hidden elements'
SHARED = 'UV pin target shared mesh'
COLLECTION_LOCKED = 'Visible UV pin target in unselectable collection'
READONLY = 'Directly unselectable UV pin target'
BAD_PIN = 'UV pin target with malformed companion'
MODIFIED = 'UV pin target with modifier'
KEYED = 'UV pin target with shape key'
ANIMATED = 'UV pin target with animation'
FALSE_PIN = 'Dormant all-false pin attribute'
BUDGET = 'UV pin target over selected face budget'
CROSS = 'Cross UV pin, unwrap and pack'
CONTROL = 'Original third active object'
PEER = 'Independent native mesh copy of empty pin target'
FOCUS = 'Original compare attribute'
RAW = (
    (-.5, -.25), (.5, -.25), (.5, .75), (-.5, .75),  # Face 0
    (.5, -.25), (1.5, -.25), (1.5, .75), (.5, .75),  # Face 1, same UV along the edge with face 0.
    (-.5, -.25), (.5, -.25), (.5, .75), (-.5, .75),  # Face 2, different indexed corners and UV seam to face 1.
)
PIN_KEY = '.pn.' + ACTIVE


def companion(me, key, true_ids):
    a = me.attributes.new(key, 'BOOLEAN', 'CORNER')
    assert a.name == key
    for i in true_ids:
        a.data[i].value = True


def strip(name, x, pins=(), *, map=True):
    me = bpy.data.meshes.new(name + ' mesh')
    me.from_pydata([(i, y, 0) for i in range(4) for y in (0, 1)], [],
                   [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5)])
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    native_edge = next(e for e in me.edges if set(e.vertices) == {6, 7})
    native_edge.select = True
    for i in native_edge.vertices:
        me.vertices[i].select = True
    seam = next(e for e in me.edges if set(e.vertices) == {4, 5})
    seam.use_seam = True
    seam.use_edge_sharp = True
    me.polygons[0].use_smooth = True
    group = ob.vertex_groups.new(name='Imported source weights')
    group.add([1, 4], .375, 'REPLACE')
    group.lock_weight = True
    if map:
        for k, label in enumerate((ACTIVE, OTHER)):
            uv = me.uv_layers.new(name=label, do_init=False)
            assert uv is not None and uv.name == label
            for i, (u, v) in enumerate(RAW):
                me.attributes[label].data[i].vector = (u + k * 5, v - k * 8)
        if pins:
            companion(me, PIN_KEY, pins)
            companion(me, '.vs.'+ACTIVE, [2, 7, 11])
            companion(me, '.es.'+ACTIVE, [0, 6])
        companion(me, '.pn.'+OTHER, [1, 9])
        companion(me, '.vs.'+OTHER, [])
        companion(me, '.es.'+OTHER, [3, 8])
        me.uv_layers.active_index = 0
        me.uv_layers[0].active_clone = True
        me.uv_layers[1].active_render = True
    focus = me.attributes.new(FOCUS, 'BOOLEAN', 'CORNER')
    focus.data[0].value = True
    me.color_attributes.new(name='Point color', type='FLOAT_COLOR', domain='POINT').data[0].color = (.125, .25, .5, 1)
    paint = me.color_attributes.new(name='Corner color', type='BYTE_COLOR', domain='CORNER')
    paint.data[0].color = (.5, .125, .75, 1)
    me.color_attributes.active_color = paint
    me.color_attributes.default_color_name = 'Point color'
    me.attributes.active = me.attributes[FOCUS]
    return ob


def make_budget_target():
    columns, rows = 60, 34
    mesh = bpy.data.meshes.new(BUDGET + ' mesh')
    verts = [(x, y, 0) for y in range(rows + 1) for x in range(columns + 1)]
    stride = columns + 1
    faces = [(i, i+1, i+stride+1, i+stride)
             for y in range(rows) for x in range(columns) for i in (y*stride+x,)]
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(BUDGET, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = 54
    assert len(mesh.polygons) == 2040
    mesh.uv_layers.new(name=ACTIVE, do_init=False)
    return ob


def create(filename):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    empty = strip(EMPTY, 0)
    peer = empty.copy()
    peer.name = PEER
    peer.data = empty.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    peer.location.x = 4
    assert empty.data != peer.data and empty.data.users == peer.data.users == 1
    mixed = strip(MIXED, 8, pins=[0, 3, 4, 9])
    material = bpy.data.materials.new('Named UV material remains valid after pin')
    material.use_nodes = True
    material.node_tree.nodes.new('ShaderNodeUVMap').uv_map = ACTIVE
    mixed.data.materials.append(material)
    dormant = strip(FALSE_PIN, 10).data
    companion(dormant, PIN_KEY, [])
    assert PIN_KEY in dormant.attributes
    strip(NO_MAP, 12, map=False)
    strip(HIDDEN, 16).data.polygons[1].hide = True
    shared = strip(SHARED, 20)
    shared_peer = shared.copy()
    shared_peer.name = 'Actually shared UV pin peer'
    bpy.context.scene.collection.objects.link(shared_peer)
    shared_peer.location.x = 24
    assert shared.data.users == 2
    locked = strip(COLLECTION_LOCKED, 28)
    collection = bpy.data.collections.new('Collection disallows selection')
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select = True
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    strip(READONLY, 32).hide_select = True
    bad = strip(BAD_PIN, 36).data.attributes.new(PIN_KEY, 'FLOAT', 'POINT')
    assert bad.name == PIN_KEY
    bad.data[0].value = .25
    strip(MODIFIED, 40).modifiers.new('Disabled mirror', 'MIRROR').show_viewport = False
    keyed = strip(KEYED, 44)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Morph')
    strip(ANIMATED, 48).keyframe_insert(data_path='location', frame=1)
    make_budget_target()
    cross = strip(CROSS, 60)
    # Original UVs of faces 0 and 1 are continuous; 3D face 1 is deliberately
    # distorted so unwrap can move its unpinned corners while face 0 is fixed.
    cross.data.vertices[4].co = (2.75, .15, .15)
    cross.data.vertices[5].co = (2.4, 1.15, .15)
    cross.data.update()
    control = strip(CONTROL, -4, map=False)
    control.select_set(True)
    bpy.context.view_layer.objects.active = control
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=filename, compress=True)


def attrs(me):
    fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value', 'INT8': 'value',
              'FLOAT_VECTOR': 'vector', 'FLOAT2': 'vector', 'INT32_2D': 'value',
              'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}
    result = {}
    for attr in me.attributes:
        values = [getattr(item, fields[attr.data_type]) for item in attr.data]
        result[attr.name] = {'domain': attr.domain, 'type': attr.data_type,
                             'values': [v if isinstance(v, (bool, int, float, str)) else list(v) for v in values]}
    return result


def flag_values(me, key):
    raw = me.attributes.get(key)
    if raw is None:
        return [False] * len(me.loops)
    assert raw.name == key and raw.data_type == 'BOOLEAN' and raw.domain == 'CORNER'
    return [item.value for item in raw.data]


def topology(me):
    return {'coords': [list(v.co) for v in me.vertices],
            'edges': [list(e.vertices) for e in me.edges],
            'faces': [[list(p.vertices), list(p.loop_indices)] for p in me.polygons],
            'loops': [[l.vertex_index, l.edge_index] for l in me.loops]}


def inspect(ob):
    me = ob.data
    attributes = attrs(me)
    return {
        'attributes': attributes,
        'topology': topology(me),
        'uv_layers': [[layer.name, layer.active, layer.active_render, layer.active_clone] for layer in me.uv_layers],
        'uv_names': [layer.name for layer in me.uv_layers],
        'attribute_active': me.attributes.active.name if me.attributes.active else None,
        'active_color': me.color_attributes.active_color.name if me.color_attributes.active_color else None,
        'default_color': me.color_attributes.default_color_name,
        'render_color_index': me.color_attributes.render_color_index,
        'mesh_state': {
            'seam': [e.use_seam for e in me.edges],
            'sharp': [e.use_edge_sharp for e in me.edges],
            'material_indices': [f.material_index for f in me.polygons],
            'material_slots': [slot.material.name if slot.material else None for slot in ob.material_slots],
            'groups': [[g.name, g.lock_weight] for g in ob.vertex_groups],
            'members': [[[g.group, g.weight] for g in v.groups] for v in me.vertices],
            'selection': [[[e.select, e.hide] for e in seq] for seq in (me.vertices, me.edges, me.polygons)],
            'active_object': bpy.context.view_layer.objects.active.name,
            'selected_objects': sorted(o.name for o in bpy.context.selected_objects),
            'context_mode': bpy.context.mode,
            'object_mode': ob.mode,
            'selection_mode': list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync': bpy.context.scene.tool_settings.use_uv_select_sync,
            'uv_sticky': bpy.context.scene.tool_settings.uv_sticky_select_mode,
        },
    }


def direct_pin(ob, face_ids, pin, *, sticky=None):
    """Real native operation on disposable file, never product logic or save."""
    me = ob.data
    source_topology = topology(me)
    assert me.uv_layers.active.name == ACTIVE
    before = flag_values(me, PIN_KEY)
    source_keys = set(attr.name for attr in me.attributes)
    for other in bpy.context.selected_objects:
        other.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    if sticky is not None:
        bpy.context.scene.tool_settings.uv_sticky_select_mode = sticky
    elif bpy.app.version >= (5, 0, 0):
        bpy.context.scene.tool_settings.uv_sticky_select_mode = 'DISABLED'
    assert bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}
    try:
        bm = bmesh.from_edit_mesh(me)
        bm.faces.ensure_lookup_table()
        for seq in (bm.faces, bm.edges, bm.verts):
            for elem in seq:
                elem.select_set(False)
        for i in face_ids:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert [face.index for face in bm.faces if face.select] == sorted(face_ids)
        bmesh.update_edit_mesh(me, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.pin.poll(), 'native UV pin operator is unavailable in actual background context'
        status = bpy.ops.uv.pin(clear=not pin)
    finally:
        assert bpy.ops.object.mode_set(mode='OBJECT') == {'FINISHED'}
    assert status == {'FINISHED'}, status
    assert topology(me) == source_topology
    after = flag_values(me, PIN_KEY)
    return {'before': before, 'after': after, 'changed': [i for i, flag in enumerate(after) if flag != before[i]],
            'target_present_before': PIN_KEY in source_keys, 'target_present_after': PIN_KEY in me.attributes,
            'materialized_by_native': sorted(set(attr.name for attr in me.attributes) - source_keys)}


def emit(result):
    print('UV08_NATIVE ' + json.dumps(result, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(direct_pin(bpy.data.objects[args[1]], [int(i) for i in args[3:]], args[2] == 'pin'))
    elif args[0] == 'sticky-oracle':
        # Independent positive and negative native controls on the same continuous shared seam.
        # Reset the pin data between probes; this process never saves the loaded fixture.
        ob = bpy.data.objects[EMPTY]
        shared = direct_pin(ob, [0], True, sticky='SHARED_LOCATION')
        attr = ob.data.attributes.get(PIN_KEY)
        if attr is not None:
            ob.data.attributes.remove(attr)
        disabled = direct_pin(ob, [0], True, sticky='DISABLED')
        emit({'version': list(bpy.app.version),
              'shared': shared['changed'], 'disabled': disabled['changed']})
    elif args[0] == 'matrix':
        empty, mixed = bpy.data.objects[EMPTY], bpy.data.objects[MIXED]
        no_op = direct_pin(empty, [0], False)
        assert no_op['changed'] == [] and not no_op['target_present_after']
        single = direct_pin(empty, [0], True)
        assert single['changed'] == [0, 1, 2, 3] and single['target_present_after'], single
        clear = direct_pin(empty, [0], False)
        assert clear['changed'] == [0, 1, 2, 3] and not clear['target_present_after'], clear
        multi = direct_pin(mixed, [1, 2], True)
        assert multi['changed'] == [5, 6, 7, 8, 10, 11], multi
        dormant = direct_pin(bpy.data.objects[FALSE_PIN], [0], False)
        assert dormant['changed'] == [] and dormant['target_present_before']
        emit({'unpin_without_flag':no_op, 'single_continuous_and_overlapping_pin':single,
              'single_clear':clear, 'two_faces_pin':multi, 'unpin_dormant_all_false':dormant})
    else:
        raise ValueError(args[0])
