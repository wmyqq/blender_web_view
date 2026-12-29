import importlib.util
import json
import sys

import bpy


root = sys.argv[-1]
module_path = root + '/server/modules/mesh-118/native_separate_loose.py'
spec = importlib.util.spec_from_file_location('mesh118_native_separate_loose', module_path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def make_mesh(name, vertices, faces=(), edges=()):
    mesh = bpy.data.meshes.new(name + ' Mesh')
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def make_valid():
    # Two disconnected quads and one isolated vertex.  Blender's native
    # Separate Loose should return three independent mesh objects.
    vertices = [
        (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
        (3, 0, 0), (4, 0, 0), (4, 1, 0), (3, 1, 0),
        (8, 0, 0),
    ]
    return make_mesh('MESH118 Loose', vertices,
                     [(0, 1, 2, 3), (4, 5, 6, 7)])


def select_active(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.context.view_layer.update()


bpy.ops.wm.read_factory_settings(use_empty=True)
valid = make_valid()
shared_mesh = make_mesh('MESH118 Shared', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                        [(0, 1, 2)])
shared_copy = bpy.data.objects.new('MESH118 Shared Copy', shared_mesh.data)
bpy.context.scene.collection.objects.link(shared_copy)
hidden = make_mesh('MESH118 Hidden', [(0, 0, 0)], [])
hidden.hide_viewport = True
hide_select = make_mesh('MESH118 Hide Select', [(0, 0, 0)], [])
hide_select.hide_select = True
empty = make_mesh('MESH118 Empty', [], [])
nonmesh = bpy.data.objects.new('MESH118 Empty Object', None)
nonmesh.empty_display_type = 'PLAIN_AXES'
bpy.context.scene.collection.objects.link(nonmesh)
shape = make_mesh('MESH118 Shape Keys', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                  [(0, 1, 2)])
select_active(shape)
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Basis'
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Key 1'

select_active(valid)
before = module._digest(module._object_record(valid))
receipt = module.native_separate_loose_object(valid)
after = module._digest(module._object_record(valid))

rejections = []
guard_unchanged = []
for label, ob in [('empty', empty), ('hidden', hidden),
                  ('hideSelect', hide_select), ('nonmesh', nonmesh),
                  ('shared', shared_mesh), ('shapeKeys', shape)]:
    invalid_before = (module._digest(module._object_record(ob))
                      if ob.type == 'MESH' else None)
    try:
        module.native_separate_loose_object(ob)
    except ValueError as error:
        rejections.append(label + ':' + str(error))
    else:
        raise AssertionError(label + ' guard accepted')
    invalid_after = (module._digest(module._object_record(ob))
                     if ob.type == 'MESH' else None)
    guard_unchanged.append(invalid_before == invalid_after)

assert before == after
assert receipt['beforeDigest'] == before
assert receipt['afterDigest'] == after
assert receipt['partCount'] == 3
assert sorted(part['counts']['vertices'] for part in receipt['parts']) == [1, 4, 4]
assert receipt['sourceCounts'] == {'vertices': 9, 'edges': 8, 'faces': 2}

print('MESH118_RESULT ' + json.dumps({
    'version': bpy.app.version_string,
    'partCount': receipt['partCount'],
    'partVertexCounts': sorted(part['counts']['vertices'] for part in receipt['parts']),
    'unchanged': receipt['unchanged'],
    'beforeDigest': before,
    'afterDigest': after,
    'originalDigestAfter': after,
    'sourceCounts': receipt['sourceCounts'],
    'sourceStillPresent': valid.name in bpy.data.objects and valid.data.name in bpy.data.meshes,
    'rejections': rejections,
    'guardSourceDigestUnchanged': before == after and all(guard_unchanged),
}, sort_keys=True))
