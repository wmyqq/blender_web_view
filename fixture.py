import importlib.util
import json
import sys

import bpy


root = sys.argv[-1]
module_path = root + '/server/modules/mesh-121/native_vertex_random.py'
spec = importlib.util.spec_from_file_location('mesh121_native_vertex_random', module_path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def make_mesh(name, vertices, faces=(), edges=()):
    mesh = bpy.data.meshes.new(name + ' Mesh')
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def select_active(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.context.view_layer.update()


def valid_mesh():
    return make_mesh('MESH121 Quad',
                     [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)],
                     [(0, 1, 2, 3)])


bpy.ops.wm.read_factory_settings(use_empty=True)
valid = valid_mesh()
shared_mesh = make_mesh('MESH121 Shared', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                        [(0, 1, 2)])
shared_copy = bpy.data.objects.new('MESH121 Shared Copy', shared_mesh.data)
bpy.context.scene.collection.objects.link(shared_copy)
hidden = make_mesh('MESH121 Hidden', [(0, 0, 0)], [])
hidden.hide_viewport = True
hide_select = make_mesh('MESH121 Hide Select', [(0, 0, 0)], [])
hide_select.hide_select = True
empty = make_mesh('MESH121 Empty', [], [])
nonmesh = bpy.data.objects.new('MESH121 Empty Object', None)
nonmesh.empty_display_type = 'PLAIN_AXES'
bpy.context.scene.collection.objects.link(nonmesh)
shape = make_mesh('MESH121 Shape Keys', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                  [(0, 1, 2)])
select_active(shape)
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Basis'
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Key 1'

select_active(valid)
params = {'offset': 0.25, 'uniform': 0.4, 'seed': 123}
before = module._digest(module._record(valid))
first = module.native_vertex_random_object(valid, params)
after = module._digest(module._record(valid))
second = module.native_vertex_random_object(valid, params)
assert before == after == first['afterSourceDigest'] == second['afterSourceDigest']
assert first['resultVertexDigest'] == second['resultVertexDigest']
assert first['coordinatesChanged'] and first['topologyUnchanged']

invalid_nonfinite = None
try:
    module.native_vertex_random_object(valid,
                                       {'offset': float('nan'), 'uniform': 0.4, 'seed': 123})
except ValueError as error:
    invalid_nonfinite = str(error)
else:
    raise AssertionError('nonfinite offset accepted')

rejections = []
guard_unchanged = []
for label, ob in [('empty', empty), ('hidden', hidden),
                  ('hideSelect', hide_select), ('nonmesh', nonmesh),
                  ('shared', shared_mesh), ('shapeKeys', shape)]:
    invalid_before = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    try:
        module.native_vertex_random_object(ob, params)
    except ValueError as error:
        rejections.append(label + ':' + str(error))
    else:
        raise AssertionError(label + ' guard accepted')
    invalid_after = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    guard_unchanged.append(invalid_before == invalid_after)

print('MESH121_RESULT ' + json.dumps({
    'version': bpy.app.version_string,
    'normal': first['normal'],
    'offset': first['offset'],
    'uniform': first['uniform'],
    'seed': first['seed'],
    'coordinatesChanged': first['coordinatesChanged'],
    'topologyUnchanged': first['topologyUnchanged'],
    'unchanged': first['unchanged'],
    'sourceCounts': first['sourceCounts'],
    'deterministic': first['resultVertexDigest'] == second['resultVertexDigest'],
    'invalidNonFinite': invalid_nonfinite,
    'rejections': rejections,
    'guardSourceDigestUnchanged': before == after and all(guard_unchanged),
}, sort_keys=True))
