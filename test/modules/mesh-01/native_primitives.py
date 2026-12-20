"""Capture default native primitive geometry and UVs without writing a blend."""
import json

import bpy

OPERATORS = {
    'cube': bpy.ops.mesh.primitive_cube_add,
    'plane': bpy.ops.mesh.primitive_plane_add,
    'cylinder': bpy.ops.mesh.primitive_cylinder_add,
    'uv_sphere': bpy.ops.mesh.primitive_uv_sphere_add,
}


def describe(mesh):
    coords = [tuple(round(float(x), 6) for x in v.co) for v in mesh.vertices]
    limits = [[min(v[a] for v in coords), max(v[a] for v in coords)] for a in range(3)]
    layers = []
    for layer in mesh.uv_layers:
        values = [[round(float(x), 6) for x in loop.uv] for loop in layer.data]
        layers.append({'name': layer.name, 'loops': values})
    return {'counts': [len(mesh.vertices), len(mesh.edges), len(mesh.polygons)],
            'coords': coords, 'bounds': limits,
            'faces': [list(p.vertices) for p in mesh.polygons], 'uv': layers}


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data = {}
    for name, operator in OPERATORS.items():
        assert operator() == {'FINISHED'}
        obj = bpy.context.object
        data[name] = describe(obj.data)
        bpy.data.objects.remove(obj, do_unlink=True)
    print('MESH01_NATIVE ' + json.dumps(data, separators=(',', ':')))


if __name__ == '__main__':
    main()
