"""Independent Blender oracle for native Average Islands Scale."""
import json
import math
import sys

import bmesh
import bpy


ACTIVE = ' 活动 UV · 平均缩放 '
OTHER = '渲染与其它 UV +%'
SAME = 'Average UV density on equal 3D areas'
DIFFERENT = 'Average UV density on 1 and 4 square-unit islands'
PINNED = 'Pinned active UV'
DEGENERATE = 'One zero-area UV face'
DEGENERATE_3D = 'One zero-area physical face'
TOO_FAR = 'UV input beyond the finite coordinate cap'
NO_MAP = 'Scale target without UV'
HIDDEN = 'Scale target has hidden face'
SHARED = 'Scale target shared mesh'
LOCKED = 'Scale target with collection select lock'
BUDGET = 'Scale target exceeds face budget'
FIXED = 'Equal UV density exact fixed point'
HIDDEN_OBJECT = 'Hidden scaling object'
ROOT = 'Native active outside the scaling target'
FOCUS = 'Preserved generic attribute'
POINT_COLOR = 'Preserved point color'
CORNER_COLOR = 'Preserved corner color'

def rectangle(left, bottom, width, height):
    return ((left, bottom), (left + width, bottom),
            (left + width, bottom + height), (left, bottom + height))


RAW_EQUAL_AREA = rectangle(-2, -.5, .1, .15) + rectangle(2, 1.5, .3, .45)
RAW_DIFFERENT_AREA = rectangle(-2, -.5, .375, .125) + rectangle(2, 1.5, .125, .25)
RAW_FIXED = rectangle(-2, -.5, .25, .375) + rectangle(2, 1.5, .25, .375)


def mesh_object(name, xyz, faces, offset):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata(xyz, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location.x = offset
    return obj


def make_quad_pair(name, x, *, uv=True, pin=False, false_flags=False, degenerate=False,
                   large_area=False, fixed=False, degenerate_3d=False, too_far=False):
    # Physically disconnected islands; the second square is physically larger
    # in the area-ratio fixture, while the authored UV rectangles vary separately.
    size = 2 if large_area else 1
    xyz = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
           (4, 0, 1), (4+size, 0, 1), (4+size, size, 1), (4, size, 1)]
    if degenerate_3d:
        xyz[:4] = [(i, 0, 0) for i in range(4)]
    raw = RAW_FIXED if fixed else RAW_DIFFERENT_AREA if large_area else RAW_EQUAL_AREA
    ob = mesh_object(name, xyz, [(0, 1, 2, 3), (4, 5, 6, 7)], x)
    me = ob.data
    me.materials.append(bpy.data.materials.new(name + ' base'))
    me.materials.append(bpy.data.materials.new(name + ' accent'))
    me.polygons[1].material_index = 1
    me.polygons[1].use_smooth = True
    me.edges[0].use_seam = True
    me.edges[0].use_edge_sharp = True
    me.edges[0].select = True
    for i in me.edges[0].vertices:
        me.vertices[i].select = True
    group = ob.vertex_groups.new(name='Native source group')
    group.add([0, 3], .75, 'REPLACE')
    group.lock_weight = True

    if uv:
        for k, layer_name in enumerate((ACTIVE, OTHER)):
            uv = me.uv_layers.new(name=layer_name, do_init=False)
            assert uv.name == layer_name
            for i, (u, v) in enumerate(raw):
                raw_u = u + (1_000_010 if too_far and k == 0 and i < 4 else 0)
                me.attributes[layer_name].data[i].vector = (0, 0) if degenerate and k == 0 and i < 4 else (raw_u + 4*k, v + 7*k)
            # Create deliberate native UV flags through exact generic CORNER
            # BOOLEAN attributes only; absent flags stay absent on the first map.
            if k == 1 or false_flags or pin:
                pinned = me.attributes.new('.pn.'+layer_name, 'BOOLEAN', 'CORNER')
                pinned.data[0].value = bool(k == 1 or pin)
                vs = me.attributes.new('.vs.'+layer_name, 'BOOLEAN', 'CORNER')
                vs.data[2].value = True
                es = me.attributes.new('.es.'+layer_name, 'BOOLEAN', 'CORNER')
                es.data[3].value = True
        me.uv_layers.active_index = 0
        me.uv_layers[0].active_clone = True
        me.uv_layers[1].active_render = True

    focus = me.attributes.new(FOCUS, 'BOOLEAN', 'CORNER')
    focus.data[0].value = True
    me.color_attributes.new(name=POINT_COLOR, type='FLOAT_COLOR', domain='POINT').data[0].color = (.2, .4, .6, 1)
    me.color_attributes.new(name=CORNER_COLOR, type='BYTE_COLOR', domain='CORNER').data[0].color = (.5, .25, .75, 1)
    me.color_attributes.active_color = me.color_attributes[CORNER_COLOR]
    me.color_attributes.default_color_name = POINT_COLOR
    me.color_attributes.render_color_index = 0
    me.attributes.active = me.attributes[FOCUS]
    return ob


def over_budget():
    width, height = 50, 41  # 2,050 original quad faces, 8,200 original loops.
    xyz = [(x, y, 0) for y in range(height + 1) for x in range(width + 1)]
    stride = width + 1
    faces = [(i, i+1, i+stride+1, i+stride)
             for y in range(height) for x in range(width) for i in (y*stride+x,)]
    ob = mesh_object(BUDGET, xyz, faces, 35)
    ob.data.uv_layers.new(name=ACTIVE, do_init=False)
    # Non-degenerate faces, so a budget error cannot be confused with UV area.
    for i, item in enumerate(ob.data.attributes[ACTIVE].data):
        item.vector = ((0, 0), (.5, 0), (.5, .5), (0, .5))[i % 4]


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    make_quad_pair(SAME, 0)
    make_quad_pair(DIFFERENT, 10, false_flags=True, large_area=True)
    make_quad_pair(PINNED, 20, pin=True)
    make_quad_pair(DEGENERATE, 30, degenerate=True)
    make_quad_pair(DEGENERATE_3D, 32, degenerate_3d=True)
    make_quad_pair(TOO_FAR, 34, too_far=True)
    make_quad_pair(NO_MAP, 40, uv=False)
    make_quad_pair(HIDDEN, 50).data.polygons[1].hide = True
    make_quad_pair(HIDDEN_OBJECT, 55).hide_set(True)
    shared = make_quad_pair(SHARED, 60)
    peer = shared.copy()
    peer.name = 'Other actual shared object'
    peer.location.x = 70
    bpy.context.scene.collection.objects.link(peer)
    assert shared.data.users == 2
    locked = make_quad_pair(LOCKED, 80)
    collection = bpy.data.collections.new('Disallow selection only')
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select = True
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    over_budget()
    make_quad_pair(FIXED, 100, fixed=True)
    root = make_quad_pair(ROOT, -8, uv=False)
    bpy.context.view_layer.objects.active = root
    root.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bpy.context.scene.tool_settings.use_uv_select_sync = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def raw_attributes(me):
    fields = {'BOOLEAN': 'value', 'FLOAT': 'value', 'INT': 'value', 'INT8': 'value',
              'FLOAT_VECTOR': 'vector', 'FLOAT2': 'vector', 'INT32_2D': 'value',
              'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}
    result = {}
    for a in me.attributes:
        v = [getattr(item, fields[a.data_type]) for item in a.data]
        result[a.name] = {'type': a.data_type, 'domain': a.domain,
                          'values': [x if isinstance(x, (bool, int, float, str)) else list(x) for x in v]}
    return result


def topology(me):
    return {
        'verts': [list(v.co) for v in me.vertices],
        'edges': [list(e.vertices) for e in me.edges],
        'faces': [[list(f.vertices), list(f.loop_indices)] for f in me.polygons],
        'loops': [[l.vertex_index, l.edge_index] for l in me.loops],
    }


def inspect(ob):
    me = ob.data
    return {
        'attributes': raw_attributes(me),
        'topology': topology(me),
        'uv_layers': [[layer.name, layer.active, layer.active_render, layer.active_clone] for layer in me.uv_layers],
        'attribute_active': me.attributes.active.name if me.attributes.active else None,
        'active_color': me.color_attributes.active_color.name if me.color_attributes.active_color else None,
        'default_color': me.color_attributes.default_color_name,
        'render_color_index': me.color_attributes.render_color_index,
        'flags': {
            'seam': [e.use_seam for e in me.edges],
            'sharp': [e.use_edge_sharp for e in me.edges],
            'smooth': [f.use_smooth for f in me.polygons],
            'material_indices': [f.material_index for f in me.polygons],
            'materials': [material.name for material in me.materials],
            'groups': [[group.name, group.lock_weight] for group in ob.vertex_groups],
            'members': [[[g.group, g.weight] for g in v.groups] for v in me.vertices],
            'selection': [[[item.select, item.hide] for item in seq] for seq in (me.vertices, me.edges, me.polygons)],
            'native_active': bpy.context.view_layer.objects.active.name,
            'native_selected': sorted(obj.name for obj in bpy.context.selected_objects),
            'context_mode': bpy.context.mode,
            'object_mode': ob.mode,
            'selection_mode': list(bpy.context.scene.tool_settings.mesh_select_mode),
            'uv_sync': bpy.context.scene.tool_settings.use_uv_select_sync,
        }
    }


def coords(me):
    # Reading the ordinary UV FLOAT2 attribute never creates companion flags.
    return [list(item.vector) for item in me.attributes[ACTIVE].data]


def direct_average(ob):
    """Use actual Edit Mode on a disposable opened mesh, not product scratch code."""
    me = ob.data
    assert me.uv_layers.active.name == ACTIVE
    before = coords(me)
    signature = topology(me)
    for other in bpy.context.selected_objects:
        other.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    assert bpy.ops.object.mode_set(mode='EDIT') == {'FINISHED'}
    try:
        bm = bmesh.from_edit_mesh(me)
        for seq in (bm.faces, bm.edges, bm.verts):
            for item in seq:
                item.select_set(False)
        for face in bm.faces:
            face.select_set(True)
        bm.select_flush_mode()
        assert all(face.select for face in bm.faces)
        bmesh.update_edit_mesh(me, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.average_islands_scale.poll()
        result = bpy.ops.uv.average_islands_scale(scale_uv=False, shear=False)
    finally:
        assert bpy.ops.object.mode_set(mode='OBJECT') == {'FINISHED'}
    assert result == {'FINISHED'}, result
    assert topology(me) == signature
    after = coords(me)
    assert all(math.isfinite(value) for pair in after for value in pair)
    areas = [f.area for f in me.polygons]
    return {'before': before, 'after': after, 'areas_3d': areas,
            'changed': [i for i, uv in enumerate(after) if uv != before[i]]}


def extent(points):
    return [[min(uv[j] for uv in points), max(uv[j] for uv in points)] for j in (0, 1)]


def uv_area(corners):
    return abs(sum(a[0]*b[1] - b[0]*a[1] for a, b in zip(corners, corners[1:] + corners[:1]))) / 2


def density(corners, areas):
    return [math.sqrt(uv_area(corners[i*4:i*4+4])/area) for i, area in enumerate(areas)]


def assert_average(report):
    before, after = report['before'], report['after']
    assert any(v < 0 for uv in after for v in uv) and any(v > 1 for uv in after for v in uv), extent(after)
    old = density(before, report['areas_3d'])
    new = density(after, report['areas_3d'])
    assert not math.isclose(old[0], old[1], rel_tol=.02), old
    assert math.isclose(new[0], new[1], rel_tol=1e-5), new
    for indices in (range(4), range(4, 8)):
        ratios = [math.dist(after[i], after[j]) / math.dist(before[i], before[j])
                  for i in indices for j in indices if i < j]
        assert min(ratios) > 0 and math.isclose(min(ratios), max(ratios), rel_tol=2e-5), ratios
    return old, new


def emit(result):
    print('UV06_AVERAGE_NATIVE ' + json.dumps(result, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        emit({name: inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0] == 'oracle':
        emit(direct_average(bpy.data.objects[args[1]]))
    elif args[0] == 'matrix':
        report = {}
        for name in (SAME, DIFFERENT):
            obj = bpy.data.objects[name]
            averaged = direct_average(obj)
            old, new = assert_average(averaged)
            assert len(averaged['changed']) == 8
            repeat = direct_average(obj)
            drift = max(abs(x-y) for first, second in zip(averaged['after'], repeat['after'])
                        for x, y in zip(first, second))
            report[name] = {'areas_3d': averaged['areas_3d'], 'density_before': old, 'density_after': new,
                            'extent': extent(averaged['after']), 'changed': averaged['changed'],
                            'repeat_changed': repeat['changed'], 'repeat_max_abs_drift': drift,
                            'uv': averaged['after']}
        fixed = direct_average(bpy.data.objects[FIXED])
        assert not fixed['changed']
        report['fixed_point'] = {'changed': fixed['changed'], 'extent': extent(fixed['after'])}
        uv_bad = bpy.data.objects[DEGENERATE].data
        xyz_bad = bpy.data.objects[DEGENERATE_3D].data
        assert uv_area(coords(uv_bad)[:4]) == 0 and uv_area(coords(uv_bad)[4:]) > 0
        assert uv_bad.polygons[0].area > 0
        assert xyz_bad.polygons[0].area == 0 and xyz_bad.polygons[1].area > 0
        assert uv_area(coords(xyz_bad)[:4]) > 0
        assert bpy.data.objects[PINNED].data.attributes['.pn.'+ACTIVE].data[0].value
        assert max(abs(v) for uv in coords(bpy.data.objects[TOO_FAR].data) for v in uv) > 1_000_000
        report['guards'] = {'zero_uv_face': uv_area(coords(uv_bad)[:4]),
                            'zero_physical_face': xyz_bad.polygons[0].area,
                            'uv_area_of_flattened_3d_face': uv_area(coords(xyz_bad)[:4])}
        emit(report)
    else:
        raise ValueError(args[0])
