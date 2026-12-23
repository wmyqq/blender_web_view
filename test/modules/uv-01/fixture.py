"""Independent Blender UV layer, loop order and active-layer readback for UV-01."""
import json
import sys

import bpy


MAIN = 'UV 读图 · Workpiece'
SHARED = 'Shared visible UV'
HIDDEN = 'Hidden UV'
NO_MAP = 'No UV map'
OVERSIZE = 'UV loop over cap'
PRIMARY = '主UV · 缝'
SECONDARY = ' 辅助图 +%&# 二 '  # Blender accepts both surrounding spaces exactly.
LARGE_MAP = 'Large existing UV'
CORNER_VALUES = (
    ((1.125, -.25), (-.25, 0), (-.5, 1.5), (1.125, 1.75)),
    ((99, 99), (100, 99), (100, 100), (99, 100)),
    ((3.25, 2.125), (2, 2), (2, -.5), (3.25, -.5)),
)


def new_mesh(name, vertices, faces):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def strip(name):
    vertices = [(x, y, 0) for y in (0, 1) for x in range(4)]
    # Original face 1 is hidden, while 0 and 2 remain edge-adjacent.
    # A cyclic corner rotation prevents accidental vertex-index sorting.
    faces = [(5, 4, 0, 1), (2, 3, 7, 6), (6, 5, 1, 2)]
    return new_mesh(name, vertices, faces)


def large_grid():
    width = 200
    height = 151
    vertices = [(x, y, 0) for y in range(height + 1) for x in range(width + 1)]
    stride = width + 1
    faces = [(i, i + 1, i + stride + 1, i + stride)
             for y in range(height) for x in range(width) for i in (y * stride + x,)]
    obj = new_mesh(OVERSIZE, vertices, faces)
    assert len(obj.data.loops) > 120_000
    obj.data.uv_layers.new(name=LARGE_MAP)
    obj.location.x = 17


def create(destination, caps=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = strip(MAIN)
    mesh = obj.data
    for key, layer_name in enumerate((PRIMARY, SECONDARY)):
        uv = mesh.uv_layers.new(name=layer_name)
        assert uv.name == layer_name
        for poly, coords in zip(mesh.polygons, CORNER_VALUES):
            for corner, (loop_id, (u, v)) in enumerate(zip(poly.loop_indices, coords)):
                vector = (u, v) if key == 0 else (v + 8.25, 2 * u + .125)
                uv.uv[loop_id].vector = vector
                # Native editing flags should survive non-active readback as well.
                uv.pin[loop_id].value = poly.index == 2 and corner == 0
                uv.vertex_selection[loop_id].value = poly.index == 0 and corner == 0
                uv.edge_selection[loop_id].value = poly.index == 0 and corner == 1
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_render = True
    mesh.polygons[1].hide = True
    seam = next(edge for edge in mesh.edges if set(edge.vertices) == {1, 5})
    seam.use_seam = True

    hidden = obj.copy()
    hidden.data = mesh.copy()
    hidden.name = HIDDEN
    bpy.context.scene.collection.objects.link(hidden)
    hidden.hide_set(True)
    shared = obj.copy()
    shared.name = SHARED
    bpy.context.scene.collection.objects.link(shared)
    shared.location.x = 5
    shared.hide_select = True
    empty = strip(NO_MAP)
    empty.location.x = 11
    if caps:
        large_grid()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def inspect(obj):
    mesh = obj.data
    polygons = list(mesh.polygons)
    layouts = {}
    for layer in mesh.uv_layers:
        layouts[layer.name] = {
            'faces': [
                {'id': poly.index, 'uv': [list(layer.uv[i].vector) for i in poly.loop_indices]}
                for poly in polygons if not poly.hide
            ],
            'all_corners': [list(item.vector) for item in layer.uv],
            'pin': [item.value for item in layer.pin],
            'vertex_selected': [item.value for item in layer.vertex_selection],
            'edge_selected': [item.value for item in layer.edge_selection],
            'active_render': layer.active_render,
        }
    return {
        'active': mesh.uv_layers.active.name if mesh.uv_layers.active else None,
        'maps': [layer.name for layer in mesh.uv_layers],
        'layouts': layouts,
        'faces': [[poly.index, list(poly.vertices), list(poly.loop_indices), poly.hide] for poly in polygons],
        'seams': [list(edge.vertices) for edge in mesh.edges if edge.use_seam],
        'mesh_users': mesh.users,
        'active_object': bpy.context.view_layer.objects.active.name,
    }


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1], 'caps' in args[2:])
    elif args[0] == 'inspect':
        obj = bpy.data.objects[args[1] if len(args) > 1 else MAIN]
        print('UV01_NATIVE ' + json.dumps(inspect(obj), ensure_ascii=True, separators=(',', ':')))
    else:
        raise ValueError(args[0])
