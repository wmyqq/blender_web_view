"""Two native meshes for repeatedly rejecting edits and reopening history files."""
import json
import sys

import bpy


MAIN = 'Recovery main cube'
PEER = 'Readback peer · 网格'


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2, location=(4, 0, 0))
    bpy.context.object.name = PEER
    bpy.ops.mesh.primitive_cube_add(size=2)
    ob = bpy.context.object
    ob.name = MAIN
    mod = ob.modifiers.new('Native weight-limited bevel', 'BEVEL')
    mod.affect = 'EDGES'
    mod.limit_method = 'WEIGHT'
    mod.width = .15
    mod.segments = 2
    for seq in (ob.data.vertices, ob.data.edges, ob.data.polygons):
        for element in seq:
            element.select = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def inspect():
    ob = bpy.data.objects[MAIN]
    peer = bpy.data.objects[PEER]
    mesh = ob.data
    attr = mesh.attributes.get('bevel_weight_edge')
    dg = bpy.context.evaluated_depsgraph_get()
    result = dict(
        main=[len(seq) for seq in (mesh.vertices, mesh.edges, mesh.polygons)],
        peer=[len(seq) for seq in (peer.data.vertices, peer.data.edges, peer.data.polygons)],
        peer_location=list(peer.location),
        mod=[(m.type, m.limit_method, m.segments) for m in ob.modifiers],
        uv=[list(item.uv) for item in mesh.uv_layers.active.data],
        attr=[attr.domain, attr.data_type] if attr is not None else None,
        weights=[item.value for item in attr.data] if attr is not None else None,
        selected=[edge.index for edge in mesh.edges if edge.select],
    )
    evaluated = ob.evaluated_get(dg).data
    result['evaluated'] = [len(seq) for seq in (evaluated.vertices, evaluated.edges, evaluated.polygons)]
    print('CORE09_NATIVE ' + json.dumps(result, separators=(',', ':')))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1])
    elif args[0] == 'inspect':
        inspect()
    else:
        raise ValueError(args[0])
