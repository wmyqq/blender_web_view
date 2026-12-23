"""Native Weight-limited bevel witness for an edge-domain weight."""
import json
import sys

import bpy

TARGET = {(0, 1), (0, 2), (0, 4)}


def cube(name, x=0):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(x, 0, 0))
    ob = bpy.context.object
    ob.name = name
    mod = ob.modifiers.new('Inspection Weighted Bevel', 'BEVEL')
    mod.affect = 'EDGES'
    mod.limit_method = 'WEIGHT'
    mod.width = .18
    mod.segments = 2
    mod.show_in_editmode = True
    return ob


def inspect(ob):
    m = ob.data
    o = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    ev = o.to_mesh()
    weight = m.attributes.get('bevel_weight_edge')
    crease = m.attributes.get('crease_edge')
    try:
        return dict(
            base=[len(x) for x in (m.vertices, m.edges, m.polygons)],
            evaluated=[len(x) for x in (ev.vertices, ev.edges, ev.polygons)],
            minsum=min(sum(v.co) for v in ev.vertices),
            target=[e.index for e in m.edges if tuple(sorted(e.vertices)) in TARGET],
            selected=[e.index for e in m.edges if e.select],
            weight=[x.value for x in weight.data] if weight else None,
            attribute=[weight.domain, weight.data_type] if weight else None,
            crease=[x.value for x in crease.data] if crease else None,
            seam=[x.use_seam for x in m.edges],
            sharp=[x.use_edge_sharp for x in m.edges],
            coords=[list(v.co) for v in m.vertices],
            edges=[list(e.vertices) for e in m.edges],
            faces=[list(p.vertices) for p in m.polygons],
            uv=[list(x.uv) for x in m.uv_layers.active.data],
            material=[p.material_index for p in m.polygons],
            slots=[mat.name if mat else None for mat in m.materials],
            mods=[[x.name, x.type, x.affect, x.limit_method, x.width, x.segments,
                   x.show_viewport, x.show_in_editmode, x.show_render] for x in ob.modifiers],
        )
    finally:
        o.to_mesh_clear()


def create(destination, guards=False, seed=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = cube('Weight cube')
    if guards:
        hidden = cube('Hidden edge', 4)
        hidden.data.edges[0].hide = True
        conflict = cube('Conflicting attribute', 8)
        conflict.data.attributes.new('bevel_weight_edge', 'FLOAT', 'POINT')
        conflict.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    if seed:
        m = ob.data
        crease = m.attributes.new('crease_edge', 'FLOAT', 'EDGE')
        for i, value in enumerate((.125, .375, .75)):
            crease.data[i].value = value
        weight = m.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
        for i, value in enumerate((.2, .8, .625)):
            weight.data[i].value = value
        m.edges[0].use_edge_sharp = True
        m.edges[1].use_seam = True
        m.materials.append(bpy.data.materials.new('Neutral'))
        m.materials.append(bpy.data.materials.new('Accent'))
        m.polygons[2].material_index = 1
    for elem in (*ob.data.vertices, *ob.data.edges, *ob.data.polygons):
        elem.select = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1], 'guards' in args[2:], 'seed' in args[2:])
    elif args[0] == 'inspect':
        print('MESH19 ' + json.dumps(inspect(bpy.data.objects[args[1] if len(args) > 1 else 'Weight cube'])))
    else:
        raise ValueError(args[0])
