"""Disposable native Blender oracle and archive readback for UV-02."""
import json
import math
import sys

import bmesh
import bpy


ACTIVE = ' 主图 · 展开 '
OTHER = '图' * 21  # 63 UTF-8 bytes; native companions add four bytes.
ANGLE = 'Angle workpiece'
CONFORMAL = 'Conformal workpiece'
HIDDEN = 'Hidden face workpiece'
NO_MAP = 'No map workpiece'
COLLECTION_LOCKED = 'Visible unwrap target in locked collection'
OVERSIZED_SELECTION = 'Too many selected faces'
PINNED = 'Selected pin workpiece'
ALL_PINNED = 'All selected corners pinned'
MODIFIER = 'Modifier workpiece'
SHARED = 'Shared mesh workpiece'
SHAPE_KEYS = 'Shape-key workpiece'
ANIMATION = 'Animated workpiece'
NATIVE_ACTIVE = 'Native active control'


IS_53=bpy.app.version==(5,3,1)
SHARED_53={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}


def typed_flag(mesh,name,domain='CORNER'):
    flag=mesh.attributes.get(name)
    if flag is None:flag=mesh.attributes.new(name,'BOOLEAN',domain)
    assert flag.name==name and flag.domain==domain and flag.data_type=='BOOLEAN'
    assert len(flag.data)==(len(mesh.loops)if domain=='CORNER'else len(mesh.polygons))
    return flag


def clear_shared53(mesh):
    for name in SHARED_53:
        if a:=mesh.attributes.get(name):mesh.attributes.remove(a)


def add_shared53(mesh):
    # One actual global native selection on the third/unselected polygon.
    # Do not model different shared selections for different UV maps.
    for name,domain in SHARED_53.items():
        flag=typed_flag(mesh,name,domain)
        selected=set(mesh.polygons[2].loop_indices)if domain=='CORNER'else {2}
        for i,row in enumerate(flag.data):row.value=i in selected

def mesh_object(name, coords, faces, x=0):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    return ob


def folded(name, x, *, maps=True, hide=False, pin_selected=False, pin_all=False, missing_active_flags=False):
    coords = []
    for u, height, z in [(0, 1, 0), (1, 1.2, 0), (1.5, 1.4, 1), (2.4, .65, 1.7)]:
        coords.extend(((u, 0, z), (u, height, z)))
    faces = ((0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5))
    ob = mesh_object(name, coords, faces, x)
    mesh = ob.data
    mesh.materials.append(bpy.data.materials.new(name + ' front'))
    mesh.materials.append(bpy.data.materials.new(name + ' rear'))
    mesh.polygons[2].material_index = 1
    mesh.polygons[1].use_smooth = True
    seam = next(e for e in mesh.edges if set(e.vertices) == {2, 3})
    seam.use_seam = True
    seam.use_edge_sharp = True
    if hide:
        mesh.polygons[1].hide = True
    # Deliberately orthogonal to browser face selection [0, 1].
    original_edge = next(e for e in mesh.edges if set(e.vertices) == {6, 7})
    original_edge.select = True
    for index in original_edge.vertices:
        mesh.vertices[index].select = True
    ob.vertex_groups.new(name='Keep weights').add([2, 4], .75, 'REPLACE')
    locked = ob.vertex_groups.new(name='Keep locked weights')
    locked.add([1, 7], .25, 'REPLACE')
    locked.lock_weight = True
    ob.vertex_groups.active_index = locked.index
    if maps:
        for k, label in enumerate((ACTIVE, OTHER)):
            layer = mesh.uv_layers.new(name=label, do_init=False)
            assert layer.name == label
            for i in range(len(mesh.loops)):
                offset = 10 * k + 2 * (i // 4)
                corner = mesh.attributes[label if IS_53 else layer.name].data[i]
                corner.vector = (offset + (i % 4 in (1, 2)) * .29, 2 * k + (i % 4 in (2, 3)) * .43)
                if not missing_active_flags or k != 0:
                    if IS_53:
                        # Blender 5.3.1 layer.pin is not Boolean RNA, and older
                        # per-layer vertex_selection/edge_selection are absent.
                        # Use the actual typed per-map pin; the version's
                        # native selection is populated once globally below.
                        pinned=i == 10 or (pin_selected and k == 0 and i == 0)
                        typed_flag(mesh,'.pn.'+label).data[i].value=pinned
                        if pin_selected and k == 0 and i == 0:
                            mesh.attributes[label].data[i].vector=(.375,-.75)
                        if pin_all and k == 0 and i < 4:
                            mesh.attributes[label].data[i].vector=((0,0),(.5,0),(.5,.5),(0,.5))[i]
                            typed_flag(mesh,'.pn.'+label).data[i].value=True
                    else:
                        layer.pin[i].value = i == 10 or (pin_selected and k == 0 and i == 0)
                        if pin_selected and k == 0 and i == 0:
                            corner.vector = (.375, -.75)
                        if pin_all and k == 0 and i < 4:
                            corner.vector = ((0, 0), (.5, 0), (.5, .5), (0, .5))[i]
                            layer.pin[i].value = True
                        layer.vertex_selection[i].value = i in (0, 8)
                        layer.edge_selection[i].value = i in (2, 9)
        mesh.uv_layers.active_index = 0
        mesh.uv_layers[1].active_render = True
        if IS_53:
            clear_shared53(mesh)
            if not missing_active_flags:add_shared53(mesh)
    return ob


def large_selection():
    # 2,040 real planar quad faces and valid IDs [0..2000] to prove the
    # selected-count cap is distinct from an out-of-range ID check.
    width, length = 60, 34
    vertices = [(x, y, 0) for y in range(length + 1) for x in range(width + 1)]
    stride = width + 1
    faces = [(i, i+1, i+stride+1, i+stride)
             for y in range(length) for x in range(width) for i in (y*stride+x,)]
    ob = mesh_object(OVERSIZED_SELECTION, vertices, faces, 30)
    ob.data.uv_layers.new(name=ACTIVE)


def create(destination, guards=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bare = folded(ANGLE, 0, missing_active_flags=True)
    assert all(prefix + ACTIVE not in bare.data.attributes for prefix in ('.pn.', '.vs.', '.es.'))
    folded(CONFORMAL, 5)
    if guards:
        folded(HIDDEN, 10, hide=True)
        folded(NO_MAP, 15, maps=False)
        folded(PINNED, 20, pin_selected=True)
        folded(ALL_PINNED, 24, pin_all=True)
        modifier = folded(MODIFIER, 25).modifiers.new('Unapplied mirror', 'MIRROR')
        modifier.show_viewport = False  # Even disabled stack requires conservative proof.
        shared = folded(SHARED, 35)
        peer = shared.copy()
        peer.name = 'Shared mesh peer'
        peer.location.x += 5
        bpy.context.scene.collection.objects.link(peer)
        shaped = folded(SHAPE_KEYS, 45)
        shaped.shape_key_add(name='Basis')
        shaped.shape_key_add(name='Other')
        animation = folded(ANIMATION, 50)
        animation.keyframe_insert(data_path='location', frame=1)
        large_selection()
        locked = folded(COLLECTION_LOCKED, 55)
        hidden_selection = bpy.data.collections.new('Collection disallows selection')
        bpy.context.scene.collection.children.link(hidden_selection)
        hidden_selection.objects.link(locked)
        bpy.context.scene.collection.objects.unlink(locked)
        hidden_selection.hide_select = True
        bpy.context.view_layer.update()
        assert locked.visible_get() and not locked.hide_select and locked.data.users == 1
        assert locked not in bpy.context.selectable_objects
    control = mesh_object(NATIVE_ACTIVE, [(0, 0, 0), (1, 0, 0), (0, 1, 0)], [(0, 1, 2)], -3)
    bpy.context.view_layer.objects.active = control
    control.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    print('UV02_VERSION '+'.'.join(map(str,bpy.app.version)))
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def corners(layer):
    return [list(entry.vector) for entry in layer.uv]


def topology(mesh):
    return {
        'coords': [list(v.co) for v in mesh.vertices],
        'edges': [list(e.vertices) for e in mesh.edges],
        'faces': [[list(f.vertices), list(f.loop_indices)] for f in mesh.polygons],
        'loops': [[loop.vertex_index, loop.edge_index] for loop in mesh.loops],
    }


def attribute_values_snapshot(mesh):
    # Capture every existing RNA attribute (including hidden native UV flags)
    # before any mesh readback, without lazy MeshUVLoopLayer flag access.
    value_fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value',
                    'INT8': 'value', 'INT32_2D': 'value', 'FLOAT_VECTOR': 'vector', 'FLOAT2': 'vector',
                    'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}
    result = {}
    for attr in mesh.attributes:
        field = value_fields[attr.data_type]
        values = [getattr(item, field) for item in attr.data]
        result[attr.name] = {'domain': attr.domain, 'data_type': attr.data_type,
                             'values': [v if isinstance(v, (bool, int, float, str)) else list(v) for v in values]}
    return result


def uv_flag_values(mesh, attrs, name, prefix):
    full = prefix + name
    # Blender reserves four prefix bytes beyond the accepted 63-byte UV name.
    # Never guess a truncated companion name (could be another map's flags).
    existing = attrs.get(full) if len(full.encode('utf-8')) <= 67 else None
    if existing is None:
        return [False] * len(mesh.loops)
    assert (existing['domain'], existing['data_type']) == ('CORNER', 'BOOLEAN')
    return existing['values']


def inspect(ob):
    mesh = ob.data
    attrs = attribute_values_snapshot(mesh)
    return {
        'base': topology(mesh),
        'mesh_attributes': attrs,
        'attributes': {
            'seams': [e.use_seam for e in mesh.edges],
            'sharp': [e.use_edge_sharp for e in mesh.edges],
            'smooth': [f.use_smooth for f in mesh.polygons],
            'material': [m.name for m in mesh.materials],
            'material_index': [f.material_index for f in mesh.polygons],
            'groups': [[g.name, g.lock_weight] for g in ob.vertex_groups],
            'members': [[[g.group, g.weight] for g in v.groups] for v in mesh.vertices],
            'active_group': ob.vertex_groups.active.name,
        },
        'uv': {layer.name: corners(layer) for layer in mesh.uv_layers},
        'layer_state': {
            'names': [layer.name for layer in mesh.uv_layers],
            'active': mesh.uv_layers.active.name if mesh.uv_layers.active else None,
            'render': [layer.active_render for layer in mesh.uv_layers],
            'flags': {layer.name: {
                'pinned': uv_flag_values(mesh, attrs, layer.name, '.pn.'),
                'vertex_selection': uv_flag_values(mesh, attrs, layer.name, '.vs.'),
                'edge_selection': uv_flag_values(mesh, attrs, layer.name, '.es.'),
            } for layer in mesh.uv_layers},
        },
        'element_state': {
            key: [[item.index, item.select, item.hide] for item in seq]
            for key, seq in (('v', mesh.vertices), ('e', mesh.edges), ('f', mesh.polygons))
        },
        'native_state': {
            'active': bpy.context.view_layer.objects.active.name,
            'selected': sorted(o.name for o in bpy.context.selected_objects),
            'context_mode': bpy.context.mode, 'object_mode': ob.mode,
            'selection_mode': list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync': bpy.context.scene.tool_settings.use_uv_select_sync,
        },
    }


def oracle(ob, method, indices):
    """Independently use the live mesh within this disposable Blender process.

    Product must use its isolated scratch path; the oracle never imports
    product code and never writes any .blend or modifies the original archive.
    """
    mesh = ob.data
    original = topology(mesh)
    before = corners(mesh.uv_layers.active)
    keep = {loop_id for face_id in indices for loop_id in mesh.polygons[face_id].loop_indices}
    for other in bpy.context.selected_objects:
        other.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    assert bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}
    try:
        bm = bmesh.from_edit_mesh(mesh)
        bm.faces.ensure_lookup_table()
        for seq in (bm.faces, bm.edges, bm.verts):
            for elem in seq:
                elem.select_set(False)
        for index in indices:
            bm.faces[index].select_set(True)
        bm.select_flush_mode()
        assert sorted(f.index for f in bm.faces if f.select) == sorted(indices)
        bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.unwrap.poll()
        assert bpy.ops.uv.unwrap(method=method, correct_aspect=False, use_subsurf_data=False,
                                 use_weights=False, fill_holes=True,
                                 margin_method='SCALED', margin=.001) == {'FINISHED'}
    finally:
        assert bpy.ops.object.mode_set(mode='OBJECT') == {'FINISHED'}
    after = corners(mesh.uv_layers.active)
    assert topology(mesh) == original
    assert all(before[i] == after[i] for i in range(len(after)) if i not in keep)
    assert all(math.isfinite(value) for row in after for value in row)
    return {'before': before, 'after': after, 'changed': [i for i, value in enumerate(after) if value != before[i]]}


def emit(value):
    print('UV02_NATIVE ' + json.dumps(value, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    action = args[0]
    if action == 'create':
        create(args[1], 'guards' in args[2:])
    elif action == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif action == 'oracle':
        emit(oracle(bpy.data.objects[args[1]], args[2], [int(i) for i in args[3:]]))
    elif action == 'matrix':
        report = {}
        for name, method in ((ANGLE, 'ANGLE_BASED'), (CONFORMAL, 'CONFORMAL')):
            ob = bpy.data.objects[name]
            native = oracle(ob, method, [0, 1])
            no_op = oracle(ob, method, [0, 1])
            assert native['changed'] == list(range(8))
            assert not no_op['changed'], (method, no_op)
            report[method] = {'changed': native['changed'], 'repeat_changed': no_op['changed']}
        if bpy.data.objects.get(PINNED):
            pin = oracle(bpy.data.objects[PINNED], 'CONFORMAL', [0])
            assert abs(pin['after'][0][0] - pin['before'][0][0]) <= 2**-25
            assert pin['after'][0][1] == pin['before'][0][1]
            assert [i for i in pin['changed'] if i != 0] == [1, 2, 3]
            report['pinned'] = {'raw_changed': pin['changed'], 'raw_anchor': pin['after'][0],
                                'archived_anchor': pin['before'][0]}
            all_pinned = oracle(bpy.data.objects[ALL_PINNED], 'CONFORMAL', [0])
            assert not all_pinned['changed'], all_pinned
            report['all_pinned'] = {'changed': all_pinned['changed']}
        emit(report)
    else:
        raise ValueError(action)
