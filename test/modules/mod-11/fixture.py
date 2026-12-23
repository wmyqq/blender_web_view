"""Two independent witnesses: unmarked ninety-degree fold; marked flat seam."""
import json
import sys

import bpy


def create_panel(name, flat):
    high = (1, 0) if flat else (0, 1)
    coords = [(-1, -1, 0), (0, -1, 0), (0, 1, 0), (-1, 1, 0),
              (high[0], -1, high[1]), (high[0], 1, high[1])]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], [(0, 1, 2, 3), (1, 4, 5, 2)])
    mesh.update()
    seam = next(e for e in mesh.edges if set(e.vertices) == {1, 2})
    seam.use_edge_sharp = flat
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(bpy.data.materials.new('Witness Paint'))
    return obj


def inspect(obj):
    mesh = obj.data
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    counts = lambda m: list(map(len, (m.vertices, m.edges, m.polygons)))
    seam = lambda m: [sorted(edge.vertices[:]) for edge in m.edges
                      if all(abs(m.vertices[i].co.x) < 1e-7 and abs(m.vertices[i].co.z) < 1e-7
                             for i in edge.vertices)]
    source_seam = next(e for e in mesh.edges if set(e.vertices) == {1, 2})
    return {
        'cage': counts(mesh),
        'evaluated': counts(evaluated),
        'cageMarked': bool(source_seam.use_edge_sharp),
        'seamPairs': seam(evaluated),
        'material': evaluated.materials[0].name,
        'viewport': [m.show_viewport for m in obj.modifiers],
        'render': [m.show_render for m in obj.modifiers],
    }


mode, *args = sys.argv[sys.argv.index('--') + 1:]
if mode == 'create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fold = create_panel('Fold Only', False)
    flat = create_panel('Sharp Only', True)
    flat.location.x = 3
    mixed = create_panel('Mixed Fold', False)
    mixed.location.x = 12
    mixed.modifiers.new('Keep Array', 'ARRAY')
    bpy.context.view_layer.objects.active = fold
    fold.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=args[0], compress=True)
elif mode == 'inspect':
    print('MOD11 ' + json.dumps({name: inspect(bpy.data.objects[name]) for name in args}))
elif mode == 'probe':
    bpy.ops.wm.open_mainfile(filepath=args[0])
    fold, flat = [bpy.data.objects[x] for x in ('Fold Only', 'Sharp Only')]
    mods = [o.modifiers.new('Probe', 'EDGE_SPLIT') for o in (fold, flat)]
    import math
    for angle, by_angle, by_mark, expected in [
        (30, True, False, (True, False)),
        (120, True, False, (False, False)),
        (120, False, True, (False, True)),
        (30, True, True, (True, True)),
        (30, False, False, (False, False)),
    ]:
        for m in mods:
            m.split_angle = math.radians(angle)
            m.use_edge_angle, m.use_edge_sharp = by_angle, by_mark
        bpy.context.view_layer.update()
        rows = [inspect(o) for o in (fold, flat)]
        for i, (row, split) in enumerate(zip(rows, expected)):
            assert row['cage'] == [6, 7, 2]
            assert row['cageMarked'] == bool(i)
            assert row['evaluated'] == ([8, 8, 2] if split else [6, 7, 2]), row
            assert len({tuple(x) for x in row['seamPairs']}) == (2 if split else 1), row
            assert row['material'].startswith('Witness Paint')
        print('MOD11', angle, by_angle, by_mark, [r['seamPairs'] for r in rows])
    print('PASS')
