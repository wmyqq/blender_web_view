"""Independent background Blender UV Reset witness; never imports app code."""
import json
import math
import sys

import bmesh
import bpy


ACTIVE = '图' * 21
OTHER = ' 原生活动以外 · UV '
PIN = '.pn.' + ACTIVE
TARGET = 'Reset mixed triangle quad pentagon'
PEER = 'Independent mesh copy of reset target'
PINNED = 'True pin on selected quad'
UNSELECTED_PIN = 'True pins only on unselected quad'
COLLAPSED = 'Finite zero UV on valid 3D faces'
DEGENERATE = 'Finite collapsed UV and collinear geometry'
NONFINITE = 'Nonfinite imported active UV'
BAD_PIN = 'Malformed pin companion'
HIDDEN = 'UV reset target with hidden element'
SHARED = 'UV reset target with shared mesh'
LOCKED = 'UV reset target in unselectable collection'
READONLY = 'Directly unselectable UV reset target'
NO_MAP = 'UV reset mesh without UV maps'
MODIFIED = 'UV reset target with modifier'
KEYED = 'UV reset target with shape key'
ANIMATED = 'UV reset target with animation'
BUDGET = 'UV reset target over selected face budget'
CONTROL = 'Native original third active object'
FOCUS = 'Original generic active'
VEDGES = (
    (0, 0, 0), (1, 0, 0), (0, .7, 0),
    (2, 0, 0), (2.2, 1, 0), (1, 1, 0),
    (3, 0, 0), (3.25, .5, 0), (3, 1, 0),
)
FACES = ((0, 1, 5), (1, 3, 4, 5), (3, 6, 7, 8, 4))
RAW = (
    (-2.25, -.5), (.125, -1.25), (-.25, .5),  # Triangle
    (.125, -1.25), (2.25, -.875), (2.5, 1.25), (-.25, .5),  # Shared edge UV continuous with triangle
    (3.5, 2.25), (4.5, 2.5), (5.125, 3.375), (4.25, 4.5), (3.25, 3.125),  # Shared mesh edge, split UV
)


def companion(me, key, true_ids):
    a = me.attributes.new(key, 'BOOLEAN', 'CORNER')
    assert a.name == key
    for i in true_ids:
        a.data[i].value = True


def mesh_object(name, x, *, pins=(), maps=True, collapsed=False, degenerate=False, nonfinite=False, rich=True):
    me = bpy.data.meshes.new(name + ' mesh')
    verts = [(i, 0, 0) for i in range(9)] if degenerate else VEDGES
    me.from_pydata(verts, [], FACES)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    native_edge = next(e for e in me.edges if set(e.vertices) == {6, 7})
    native_edge.select = True
    for i in native_edge.vertices:
        me.vertices[i].select = True
    seam = next(e for e in me.edges if set(e.vertices) == {3, 4})
    seam.use_seam = True
    seam.use_edge_sharp = True
    me.polygons[0].use_smooth = True
    if maps:
        for k, label in enumerate((ACTIVE, OTHER)):
            uv = me.uv_layers.new(name=label, do_init=False)
            assert uv is not None and uv.name == label
            for i, (u, v) in enumerate(RAW):
                me.attributes[label].data[i].vector = (
                    (0., 0.) if collapsed and k == 0 else (u + k * 5, v - k * 8))
        if nonfinite:
            me.attributes[ACTIVE].data[0].vector = (float('nan'), float('inf'))
            assert not all(math.isfinite(v) for v in me.attributes[ACTIVE].data[0].vector)
        if pins:
            companion(me, PIN, pins)
            companion(me, '.vs.' + ACTIVE, [2, 7, 11])
            companion(me, '.es.' + ACTIVE, [0, 6])
        if rich:
            companion(me, '.pn.' + OTHER, [1, 9])
            companion(me, '.vs.' + OTHER, [])
            companion(me, '.es.' + OTHER, [3, 8])
            me.uv_layers.active_index = 0
            me.uv_layers[0].active_clone = True
            me.uv_layers[1].active_render = True
    if rich:
        focus = me.attributes.new(FOCUS, 'BOOLEAN', 'CORNER')
        focus.data[0].value = True
        me.color_attributes.new(name='Point color', type='FLOAT_COLOR', domain='POINT').data[0].color = (.125,.25,.5,1)
        paint = me.color_attributes.new(name='Corner color', type='BYTE_COLOR', domain='CORNER')
        paint.data[0].color = (.5,.125,.75,1)
        me.color_attributes.active_color = paint
        me.color_attributes.default_color_name = 'Point color'
        me.attributes.active = me.attributes[FOCUS]
        group = ob.vertex_groups.new(name='Imported source weights')
        group.add([1,4],.375,'REPLACE')
        group.lock_weight = True
    return ob


def create(filename):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = mesh_object(TARGET, 0)
    m = bpy.data.materials.new('Named UV reference still valid after reset')
    m.use_nodes = True
    m.node_tree.nodes.new('ShaderNodeUVMap').uv_map = ACTIVE
    ob.data.materials.append(m)
    peer = ob.copy()
    peer.name = PEER
    peer.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    peer.location.x = 4
    assert ob.data != peer.data and ob.data.users == peer.data.users == 1
    mesh_object(PINNED, 8, pins=[4, 9])
    mesh_object(UNSELECTED_PIN, 12, pins=[4, 5])
    mesh_object(COLLAPSED, 16, collapsed=True)
    mesh_object(DEGENERATE, 18, collapsed=True, degenerate=True)
    mesh_object(NONFINITE, 20, nonfinite=True, rich=False)
    malformed = mesh_object(BAD_PIN, 24, rich=False).data.attributes.new(PIN, 'FLOAT', 'POINT')
    assert malformed.name == PIN
    malformed.data[0].value = .25
    mesh_object(HIDDEN, 28, rich=False).data.polygons[1].hide = True
    shared = mesh_object(SHARED, 32, rich=False)
    shared_peer = shared.copy()
    shared_peer.name = 'Actually shared reset peer'
    bpy.context.scene.collection.objects.link(shared_peer)
    shared_peer.location.x = 36
    assert shared.data.users == 2
    locked = mesh_object(LOCKED, 40, rich=False)
    collection = bpy.data.collections.new('Collection disallows selection')
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select = True
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    mesh_object(READONLY, 44, rich=False).hide_select = True
    mesh_object(NO_MAP, 48, maps=False, rich=False)
    mesh_object(MODIFIED, 52, rich=False).modifiers.new('Disabled mirror', 'MIRROR').show_viewport = False
    keyed = mesh_object(KEYED, 56, rich=False)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Morph')
    mesh_object(ANIMATED, 60, rich=False).keyframe_insert(data_path='location', frame=1)
    columns, rows = 60, 34
    budget = bpy.data.meshes.new(BUDGET + ' mesh')
    vertices = [(x, y, 0) for y in range(rows + 1) for x in range(columns + 1)]
    s = columns + 1
    faces = [(i, i+1, i+s+1, i+s)
             for y in range(rows) for x in range(columns) for i in (y*s+x,)]
    budget.from_pydata(vertices, [], faces)
    budget.update()
    big = bpy.data.objects.new(BUDGET, budget)
    bpy.context.scene.collection.objects.link(big)
    big.location.x = 64
    assert len(budget.polygons) == 2040
    budget.uv_layers.new(name=ACTIVE, do_init=False)
    control = mesh_object(CONTROL, -4, maps=False, rich=False)
    control.select_set(True)
    bpy.context.view_layer.objects.active = control
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=filename, compress=True)


def attrs(me):
    fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value', 'INT8': 'value',
              'FLOAT_VECTOR':'vector', 'FLOAT2':'vector', 'INT32_2D':'value',
              'FLOAT_COLOR':'color','BYTE_COLOR':'color'}
    def scalar(v):
        # Preserve real malformed inputs as JSON strings without making them eligible for mutation.
        return str(v) if isinstance(v,float) and not math.isfinite(v) else v
    result = {}
    for attr in me.attributes:
        values = [getattr(item, fields[attr.data_type]) for item in attr.data]
        result[attr.name] = {'domain': attr.domain, 'type': attr.data_type,
                             'values': [scalar(v) if isinstance(v,(bool,int,float,str))
                                        else [scalar(c) for c in v] for v in values]}
    return result


def topology(me):
    return {'coords':[list(v.co) for v in me.vertices],
            'edges':[list(e.vertices) for e in me.edges],
            'faces':[[list(p.vertices),list(p.loop_indices)] for p in me.polygons],
            'loops':[[l.vertex_index,l.edge_index] for l in me.loops]}


def inspect(ob):
    me = ob.data
    return {
        'attributes':attrs(me),
        'topology':topology(me),
        'uv_roles':[[layer.name,layer.active,layer.active_render,layer.active_clone] for layer in me.uv_layers],
        'attribute_active':me.attributes.active.name if me.attributes.active else None,
        'active_color':me.color_attributes.active_color.name if me.color_attributes.active_color else None,
        'default_color':me.color_attributes.default_color_name,
        'render_color_index':me.color_attributes.render_color_index,
        'mesh_state':{
            'seam':[e.use_seam for e in me.edges],
            'sharp':[e.use_edge_sharp for e in me.edges],
            'material_indices':[f.material_index for f in me.polygons],
            'material_slots':[slot.material.name if slot.material else None for slot in ob.material_slots],
            'groups':[[g.name,g.lock_weight] for g in ob.vertex_groups],
            'members':[[[g.group,g.weight] for g in v.groups] for v in me.vertices],
            'selection':[[[e.select,e.hide] for e in seq] for seq in (me.vertices,me.edges,me.polygons)],
            'active_object':bpy.context.view_layer.objects.active.name,
            'selected_objects':sorted(o.name for o in bpy.context.selected_objects),
            'context_mode':bpy.context.mode,
            'object_mode':ob.mode,
            'selection_mode':list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync':bpy.context.scene.tool_settings.use_uv_select_sync,
        },
    }


def active_values(me):
    return [list(item.vector) for item in me.attributes[ACTIVE].data]


def real_reset(ob, face_ids):
    """Disposable direct native invocation, no product code, no archive saved."""
    me = ob.data
    old_topology = topology(me)
    before = active_values(me)
    pin = me.attributes.get(PIN)
    pinned = [i for i,d in enumerate(pin.data) if d.value] if pin is not None else []
    old_keys = set(a.name for a in me.attributes)
    assert me.uv_layers.active.name == ACTIVE
    for other in bpy.context.selected_objects:
        other.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False,False,True)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    assert bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}
    try:
        bm = bmesh.from_edit_mesh(me)
        bm.faces.ensure_lookup_table()
        for seq in (bm.faces,bm.edges,bm.verts):
            for e in seq:
                e.select_set(False)
        for i in face_ids:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert [f.index for f in bm.faces if f.select] == sorted(face_ids)
        bmesh.update_edit_mesh(me,loop_triangles=False,destructive=False)
        assert bpy.ops.uv.reset.poll(), 'UV Reset must poll headless in actual Edit FACE+SYNC'
        result = bpy.ops.uv.reset()
    finally:
        assert bpy.ops.object.mode_set(mode='OBJECT') == {'FINISHED'}
    assert result == {'FINISHED'},result
    assert topology(me) == old_topology
    after = active_values(me)
    changes = [i for i,(a,b) in enumerate(zip(before,after)) if a!=b]
    expected_corners = {i for fi in face_ids for i in old_topology['faces'][fi][1]}
    assert set(changes) <= expected_corners
    return {'before':before, 'after':after, 'changed':changes, 'pinnedMoved':[i for i in changes if i in pinned],
            'nativeNewAttributes':sorted(set(a.name for a in me.attributes)-old_keys),
            'nativeRemovedAttributes':sorted(old_keys-set(a.name for a in me.attributes))}


def emit(result):
    print('UV09_NATIVE ' + json.dumps(result,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name:inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(real_reset(bpy.data.objects[args[1]],[int(i) for i in args[2:]]))
    elif args[0] == 'matrix':
        mixed = bpy.data.objects[TARGET]
        tri = real_reset(mixed,[0])
        assert tri['changed'] == [0,1,2],tri
        quad_pent = real_reset(mixed,[1,2])
        assert quad_pent['changed'] == list(range(3,12)),quad_pent
        repeat = real_reset(mixed,[0,1,2])
        assert repeat['changed'] == [],repeat
        pin = real_reset(bpy.data.objects[PINNED],[1])
        assert pin['pinnedMoved'] == [4],pin
        untouched = real_reset(bpy.data.objects[UNSELECTED_PIN],[0,2])
        assert untouched['pinnedMoved'] == [] and untouched['changed'] == [0,1,2,7,8,9,10,11],untouched
        collapse = real_reset(bpy.data.objects[COLLAPSED],[0,1,2])
        degenerate = real_reset(bpy.data.objects[DEGENERATE],[0,1,2])
        # The triangle and quad first corner were already (0,0).
        assert collapse['changed'] == [1,2,4,5,6,7,8,9,10,11],collapse
        assert collapse['after'] == quad_pent['after'] == degenerate['after'],collapse
        emit({'runtime':list(bpy.app.version),'triangle':tri,'quad_pentagon':quad_pent,'native_exact_repeat':repeat,'selected_pin_moves':pin,
              'unselected_pin_unchanged':untouched,'finite_zero_uv':collapse,'native_degenerate_geometry':degenerate})
    else:
        raise ValueError(args[0])
