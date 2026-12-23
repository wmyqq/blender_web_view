"""Native folded mesh fixture for UV seam flags and unrelated attributes."""
import json
import sys

import bpy


def edge_key(edge):
    return tuple(sorted(edge.vertices))


def wedge(name, x):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (2, 0, 0), (0, 2, 0), (0, 0, 2), (0, 3, 2)], [],
                     [(0, 1, 2), (1, 0, 3), (0, 2, 4)])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.x = x
    for label in ('Neutral', 'Contrast'):
        mesh.materials.append(bpy.data.materials.get(label) or bpy.data.materials.new(label))
    mesh.polygons[2].material_index = 1
    for p in mesh.polygons:
        p.use_smooth = p.index != 2
    for edge in mesh.edges:
        key = edge_key(edge)
        edge.use_edge_sharp = key == (0, 2) or name == 'Custom wedge' and key == (0, 1)
        edge.use_seam = key == (1, 2) or name == 'Custom wedge' and key == (0, 1)
        edge.hide = name == 'Hidden edge' and key == (0, 1)
    for name, factor in [('crease_edge', 0.125), ('bevel_weight_edge', 0.0625)]:
        for i, v in enumerate(mesh.attributes.new(name, 'FLOAT', 'EDGE').data):
            v.value = (i + 1) * factor
    # Map A is continuous across the common edge (0,1); map B is
    # discontinuous across that exact edge. Mark/Clear must not cut or sew either.
    map_a = mesh.uv_layers.new(name='Continuous UV')
    for loop in mesh.loops:
        v = mesh.vertices[loop.vertex_index].co
        map_a.data[loop.index].uv = (v.x / 4, (v.y + v.z) / 4)
    map_b = mesh.uv_layers.new(name='Split UV')
    for face in mesh.polygons:
        for li in face.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            map_b.data[li].uv = (v.x / 4 + (1 if face.index == 1 else 0), (v.y + v.z) / 4)
    mesh.uv_layers.active_index = 0
    for elements in (mesh.vertices, mesh.edges, mesh.polygons):
        for element in elements:
            element.select = False
    return obj


def normals(mesh):
    mesh.calc_loop_triangles()
    return [[list(mesh.corner_normals[i].vector) for i in tri.loops] for tri in mesh.loop_triangles]


def inspect(obj):
    m = obj.data
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    edge_keys = [edge_key(edge) for edge in m.edges]
    print('MESH18 ' + json.dumps(dict(
        coords=[list(v.co) for v in m.vertices],
        edges=sorted(edge_keys),
        edgeKeys=edge_keys,
        target=edge_keys.index((0, 1)),
        faces=[list(p.vertices) for p in m.polygons],
        material=[p.material_index for p in m.polygons],
        slots=[mat.name for mat in m.materials],
        uv=[list(loop.uv) for loop in m.uv_layers.active.data],
        uvMaps=[[layer.name,[list(loop.uv) for loop in layer.data]] for layer in m.uv_layers],
        uvActive=m.uv_layers.active_index,
        sharp=sorted(edge_key(e) for e in m.edges if e.use_edge_sharp),
        sharpIds=[e.index for e in m.edges if e.use_edge_sharp],
        seams=sorted(edge_key(e) for e in m.edges if e.use_seam),
        seamIds=[e.index for e in m.edges if e.use_seam],
        smooth=[p.use_smooth for p in m.polygons],
        selected=[e.index for e in m.edges if e.select],
        crease=[item.value for item in m.attributes['crease_edge'].data],
        bevel=[item.value for item in m.attributes['bevel_weight_edge'].data],
        normals=normals(m), evaluatedNormals=normals(evaluated),
        modifiers=[[mod.name, mod.type, mod.count] for mod in obj.modifiers],
        custom=m.has_custom_normals,
    )))


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = wedge('Seam wedge', 0)
    obj.modifiers.new('Inspection Array', 'ARRAY').count = 2
    wedge('Hidden edge', 6)
    custom = wedge('Custom wedge', 12)
    custom.data.normals_split_custom_set([(0, 0.6, 0.8)] * len(custom.data.loops))
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


if __name__ == '__main__':
    command, value = sys.argv[sys.argv.index('--') + 1:]
    if command == 'create':
        create(value)
    elif command == 'inspect':
        inspect(bpy.data.objects[value])
    else:
        raise ValueError(command)
