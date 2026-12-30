import importlib.util
import json
import sys

import bpy


root = sys.argv[-1]
module_path = root + '/server/modules/mesh-122/native_smooth_normals.py'
spec = importlib.util.spec_from_file_location('mesh122_native_smooth_normals', module_path)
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
    # Two angled quads share an edge.  Custom loop normals are deliberately
    # distinct so factor 0.5 visibly smooths the shared boundary normals.
    vertices = [
        (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
        (1, 1, 1), (1, 0, 1),
    ]
    ob = make_mesh('MESH122 Custom Normals', vertices,
                   [(0, 1, 2, 3), (1, 5, 4, 2)])
    values = []
    for polygon in ob.data.polygons:
        values.extend([(0, 0, 1) if polygon.index == 0 else (0, 1, 0)
                       for _ in polygon.loop_indices])
    ob.data.normals_split_custom_set(values)
    return ob


bpy.ops.wm.read_factory_settings(use_empty=True)
valid = valid_mesh()
no_custom = make_mesh('MESH122 No Custom',
                      [(0, 0, 0), (1, 0, 0), (0, 1, 0)], [(0, 1, 2)])
shared_mesh = valid_mesh()
shared_mesh.name = 'MESH122 Shared'
shared_copy = bpy.data.objects.new('MESH122 Shared Copy', shared_mesh.data)
bpy.context.scene.collection.objects.link(shared_copy)
hidden = make_mesh('MESH122 Hidden', [(0, 0, 0)], [])
hidden.hide_viewport = True
hide_select = make_mesh('MESH122 Hide Select', [(0, 0, 0)], [])
hide_select.hide_select = True
empty = make_mesh('MESH122 Empty', [], [])
nonmesh = bpy.data.objects.new('MESH122 Empty Object', None)
nonmesh.empty_display_type = 'PLAIN_AXES'
bpy.context.scene.collection.objects.link(nonmesh)
shape = valid_mesh()
shape.name = 'MESH122 Shape Keys'
select_active(shape)
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Basis'
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Key 1'

select_active(valid)
before = module._digest(module._record(valid))
factor_zero = module.native_smooth_normals_object(valid, {'factor': 0.0})
receipt = module.native_smooth_normals_object(valid, {'factor': 0.5})
after = module._digest(module._record(valid))
assert before == after == receipt['afterSourceDigest']
assert receipt['beforeLoopDigest'] != receipt['afterLoopDigest']
assert receipt['geometryUnchanged']
assert receipt['coordinatesUnchanged']

invalid_factor = None
try:
    module.native_smooth_normals_object(valid, {'factor': 1.1})
except ValueError as error:
    invalid_factor = str(error)
else:
    raise AssertionError('invalid factor accepted')

rejections = []
guard_unchanged = []
for label, ob in [('empty', empty), ('hidden', hidden),
                  ('hideSelect', hide_select), ('nonmesh', nonmesh),
                  ('noCustom', no_custom), ('shared', shared_mesh),
                  ('shapeKeys', shape)]:
    invalid_before = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    try:
        module.native_smooth_normals_object(ob, {'factor': 0.5})
    except ValueError as error:
        rejections.append(label + ':' + str(error))
    else:
        raise AssertionError(label + ' guard accepted')
    invalid_after = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    guard_unchanged.append(invalid_before == invalid_after)

print('MESH122_RESULT ' + json.dumps({
    'version': bpy.app.version_string,
    'factor': receipt['factor'],
    'customNormals': receipt['customNormals'],
    'loopNormalsChanged': receipt['loopNormalsChanged'],
    'geometryUnchanged': receipt['geometryUnchanged'],
    'coordinatesUnchanged': receipt['coordinatesUnchanged'],
    'unchanged': receipt['unchanged'],
    'sourceCounts': receipt['sourceCounts'],
    'factorZeroChanged': factor_zero['loopNormalsChanged'],
    'invalidFactor': invalid_factor,
    'rejections': rejections,
    'guardSourceDigestUnchanged': before == after and all(guard_unchanged),
}, sort_keys=True))
