"""Independent native RNA/evaluation witness for MOD-17 Bevel group bindings."""
import json
import math
import sys

import bpy


EDGE = 'Group-limited edges'
VERTEX = 'Group-limited vertices'
INVERTED = 'Imported inverted group bevel'
OVER_CAP = 'Too many deform groups'
TARGET = 'Target group bevel'
CORNER = 'Corner · 组'
LOCKED = 'Locked · 锁'
EMPTY = 'Empty · 空'
KEEP = 'Imported · 其他组'


def group(obj, name, ids=(), weight=0, locked=False):
    vg = obj.vertex_groups.new(name=name)
    if ids:
        vg.add(list(ids), weight, 'REPLACE')
    vg.lock_weight = locked
    return vg


def cube(name, x, affect):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(x, 0, 0))
    obj = bpy.context.object
    obj.name = name
    mesh = obj.data
    group(obj, CORNER, (0, 1, 2, 4), .75)
    group(obj, LOCKED, (5, 7), .875, locked=True)
    group(obj, EMPTY)
    keep = group(obj, KEEP, (3, 6), .59375)
    keep.add([0], 0, 'REPLACE')
    obj.vertex_groups.active_index = keep.index

    attr = mesh.attributes.new('Imported edge weight', 'FLOAT', 'EDGE')
    attr.data[0].value = .75
    attr = mesh.attributes.new('Imported point weight', 'FLOAT', 'POINT')
    attr.data[0].value = .625
    mesh.edges[0].use_seam = True
    mesh.edges[1].use_edge_sharp = True
    mesh.materials.append(bpy.data.materials.new(name + ' Base'))
    mesh.materials.append(bpy.data.materials.new(name + ' Other'))
    mesh.polygons[2].material_index = 1
    for seq in (mesh.vertices, mesh.edges, mesh.polygons):
        for elem in seq:
            elem.select = False

    sibling = obj.modifiers.new('Keep original percent bevel', 'BEVEL')
    sibling.offset_type = 'PERCENT'
    sibling.width_pct = 12
    sibling.segments = 3
    sibling.limit_method = 'VGROUP'
    sibling.vertex_group = KEEP
    sibling.invert_vertex_group = True
    sibling.show_viewport = sibling.show_render = False

    mod = obj.modifiers.new(TARGET, 'BEVEL')
    mod.affect = affect
    mod.width = .18
    mod.segments = 2
    mod.profile = .63
    mod.limit_method = 'ANGLE' if affect == 'EDGES' else 'NONE'
    mod.angle_limit = math.radians(37)
    # Blender may store a remembered group even when using another limit mode.
    mod.vertex_group = KEEP
    mod.edge_weight = 'Imported edge weight'
    mod.vertex_weight = 'Imported point weight'
    mod.mark_seam = True
    mod.mark_sharp = True
    mod.show_render = False
    return obj


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    edge = cube(EDGE, 0, 'EDGES')
    cube(VERTEX, 4, 'VERTICES')
    inverse = cube(INVERTED, 12, 'EDGES')
    inverse.modifiers[TARGET].limit_method = 'VGROUP'
    inverse.modifiers[TARGET].vertex_group = CORNER
    inverse.modifiers[TARGET].invert_vertex_group = True
    capped = cube(OVER_CAP, 8, 'EDGES')
    # Group count is 65, with a valid existing nonempty target included.
    for index in range(61):
        group(capped, f'Imported extra {index:02d}')
    capped.select_set(False)
    edge.select_set(True)
    bpy.context.view_layer.objects.active = edge
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def counts(mesh):
    return [len(collection) for collection in (mesh.vertices, mesh.edges, mesh.polygons)]


def inspect(obj):
    mesh = obj.data
    bpy.context.view_layer.update()
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    fields = (
        'affect', 'limit_method', 'angle_limit', 'width', 'width_pct', 'offset_type', 'segments',
        'profile', 'profile_type', 'mark_seam', 'mark_sharp', 'harden_normals',
        'use_clamp_overlap', 'edge_weight', 'vertex_weight', 'vertex_group',
        'invert_vertex_group', 'show_viewport', 'show_render', 'show_on_cage', 'show_in_editmode',
    )
    return {
        'base': {
            'counts': counts(mesh),
            'coordinates': [list(v.co) for v in mesh.vertices],
            'edges': [list(e.vertices) for e in mesh.edges],
            'faces': [list(p.vertices) for p in mesh.polygons],
            'seams': [e.use_seam for e in mesh.edges],
            'sharp': [e.use_edge_sharp for e in mesh.edges],
            'materials': [m.name for m in mesh.materials],
            'indices': [p.material_index for p in mesh.polygons],
            'uv': {layer.name: [list(x.uv) for x in layer.data] for layer in mesh.uv_layers},
            'groups': [[g.name, g.lock_weight] for g in obj.vertex_groups],
            'weights': [[[g.group, g.weight] for g in v.groups] for v in mesh.vertices],
            'active_group': obj.vertex_groups.active.name,
            'attributes': [[a.name, a.domain, a.data_type, [x.value for x in a.data]]
                           for a in sorted(mesh.attributes, key=lambda a: a.name)
                           if a.name in {'Imported edge weight', 'Imported point weight'}],
        },
        'mods': [{'name': mod.name, **{field: getattr(mod, field) for field in fields}}
                 for mod in obj.modifiers],
        'evaluated': {
            'counts': counts(evaluated),
            'coords': sorted([round(value, 6) for value in v.co] for v in evaluated.vertices),
        },
    }


def native_group(obj, name):
    mod = obj.modifiers[TARGET]
    mod.limit_method = 'VGROUP'
    mod.vertex_group = name
    return inspect(obj)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        obj = bpy.data.objects[args[1]]
        if len(args) == 2:
            result = inspect(obj)
        elif args[2] == '--width':
            obj.modifiers[TARGET].width = float(args[3])
            result = inspect(obj)
        else:
            result = native_group(obj, args[2])
        print('MOD17_NATIVE ' + json.dumps(result, ensure_ascii=True, separators=(',', ':')))
    elif args[0] == 'matrix':
        result = {}
        for key in (EDGE, VERTEX):
            obj = bpy.data.objects[key]
            deltas = {name: native_group(obj, name) for name in (CORNER, LOCKED, EMPTY)}
            assert deltas[EMPTY]['evaluated']['counts'] == [8, 12, 6]
            assert deltas[LOCKED]['evaluated']['counts'][2] > 6
            assert deltas[CORNER]['evaluated']['counts'][2] > 6
            assert deltas[LOCKED]['evaluated']['coords'] != deltas[CORNER]['evaluated']['coords']
            assert all(item['base'] == deltas[EMPTY]['base'] for item in deltas.values())
            result[key] = {name: scene['evaluated']['counts'] for name, scene in deltas.items()}
        inverse = bpy.data.objects[INVERTED]
        inverse_empty = native_group(inverse, EMPTY)
        assert inverse_empty['mods'][-1]['invert_vertex_group']
        assert inverse_empty['evaluated']['counts'][2] > 6
        result[INVERTED] = {EMPTY: inverse_empty['evaluated']['counts']}
        print('MOD17_MATRIX ' + json.dumps(result, ensure_ascii=True, separators=(',', ':')))
    else:
        raise ValueError(args[0])
