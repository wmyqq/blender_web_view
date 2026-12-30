import importlib.util
import json
import sys

import bpy


root = sys.argv[-1]
module_path = root + '/server/modules/mesh-119/native_quads_to_tris.py'
spec = importlib.util.spec_from_file_location('mesh119_native_quads_to_tris', module_path)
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


def valid_mesh(name='MESH119 Quad'):
    # A skewed quad makes the diagonal choice meaningful while keeping all
    # five native quad_method values valid and deterministic.
    return make_mesh(name, [(0, 0, 0), (3, 0, 0), (2, 2, 0), (0, 1, 0)],
                     [(0, 1, 2, 3)])


bpy.ops.wm.read_factory_settings(use_empty=True)
valid = valid_mesh()
shared_mesh = make_mesh('MESH119 Shared', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                        [(0, 1, 2)])
shared_copy = bpy.data.objects.new('MESH119 Shared Copy', shared_mesh.data)
bpy.context.scene.collection.objects.link(shared_copy)
hidden = make_mesh('MESH119 Hidden', [(0, 0, 0)], [])
hidden.hide_viewport = True
hide_select = make_mesh('MESH119 Hide Select', [(0, 0, 0)], [])
hide_select.hide_select = True
empty = make_mesh('MESH119 Empty', [], [])
nonmesh = bpy.data.objects.new('MESH119 Empty Object', None)
nonmesh.empty_display_type = 'PLAIN_AXES'
bpy.context.scene.collection.objects.link(nonmesh)
shape = make_mesh('MESH119 Shape Keys', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                  [(0, 1, 2)])
select_active(shape)
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Basis'
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Key 1'

select_active(valid)
before = module._digest(module._record(valid))
methods = list(module.QUAD_METHODS)
receipts = [module.native_quads_to_tris_object(valid, {'quad_method': method})
            for method in methods]
after = module._digest(module._record(valid))
assert before == after
assert all(receipt['unchanged'] for receipt in receipts)
assert all(receipt['resultCounts']['faces'] == 2 for receipt in receipts)

invalid_method = None
try:
    module.native_quads_to_tris_object(valid, {'quad_method': 'INVALID'})
except ValueError as error:
    invalid_method = str(error)
else:
    raise AssertionError('invalid quad method accepted')

rejections = []
guard_unchanged = []
for label, ob in [('empty', empty), ('hidden', hidden),
                  ('hideSelect', hide_select), ('nonmesh', nonmesh),
                  ('shared', shared_mesh), ('shapeKeys', shape)]:
    invalid_before = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    try:
        module.native_quads_to_tris_object(ob, {'quad_method': 'BEAUTY'})
    except ValueError as error:
        rejections.append(label + ':' + str(error))
    else:
        raise AssertionError(label + ' guard accepted')
    invalid_after = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    guard_unchanged.append(invalid_before == invalid_after)

print('MESH119_RESULT ' + json.dumps({
    'version': bpy.app.version_string,
    'methods': methods,
    'resultFaceCounts': [receipt['resultCounts']['faces'] for receipt in receipts],
    'sourceCounts': receipts[0]['sourceCounts'],
    'beforeDigests': [receipt['beforeDigest'] for receipt in receipts],
    'afterSourceDigests': [receipt['sourceAfterDigest'] for receipt in receipts],
    'unchanged': [receipt['unchanged'] for receipt in receipts],
    'invalidMethod': invalid_method,
    'rejections': rejections,
    'guardSourceDigestUnchanged': before == after and all(guard_unchanged),
}, sort_keys=True))
