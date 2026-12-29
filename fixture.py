import importlib.util
import json
import sys

import bpy


root = sys.argv[-1]
module_path = root + '/server/modules/mesh-120/native_separate_material.py'
spec = importlib.util.spec_from_file_location('mesh120_native_separate_material', module_path)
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


def make_material(name, color):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1.0)
    return material


def valid_mesh():
    # Two adjacent quads share an edge but have different material indices.
    # MATERIAL therefore separates by material rather than by loose topology.
    vertices = [
        (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
        (2, 0, 0), (2, 1, 0),
    ]
    ob = make_mesh('MESH120 Multi Material', vertices,
                   [(0, 1, 2, 3), (1, 4, 5, 2)])
    ob.data.materials.append(make_material('MESH120 Red', (1, 0, 0)))
    ob.data.materials.append(make_material('MESH120 Blue', (0, 0, 1)))
    ob.data.polygons[0].material_index = 0
    ob.data.polygons[1].material_index = 1
    ob.data.update()
    return ob


bpy.ops.wm.read_factory_settings(use_empty=True)
valid = valid_mesh()
no_material = make_mesh('MESH120 No Materials',
                        [(0, 0, 0), (1, 0, 0), (0, 1, 0)], [(0, 1, 2)])
shared_mesh = make_mesh('MESH120 Shared', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                        [(0, 1, 2)])
shared_copy = bpy.data.objects.new('MESH120 Shared Copy', shared_mesh.data)
bpy.context.scene.collection.objects.link(shared_copy)
hidden = make_mesh('MESH120 Hidden', [(0, 0, 0)], [])
hidden.hide_viewport = True
hide_select = make_mesh('MESH120 Hide Select', [(0, 0, 0)], [])
hide_select.hide_select = True
empty = make_mesh('MESH120 Empty', [], [])
nonmesh = bpy.data.objects.new('MESH120 Empty Object', None)
nonmesh.empty_display_type = 'PLAIN_AXES'
bpy.context.scene.collection.objects.link(nonmesh)
shape = make_mesh('MESH120 Shape Keys', [(0, 0, 0), (1, 0, 0), (0, 1, 0)],
                  [(0, 1, 2)])
shape.data.materials.append(make_material('MESH120 Shape Material', (0.2, 0.2, 0.2)))
select_active(shape)
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Basis'
bpy.ops.object.shape_key_add()
shape.data.shape_keys.key_blocks[-1].name = 'Key 1'

select_active(valid)
before = module._digest(module._record(valid))
receipt = module.native_separate_material_object(valid)
after = module._digest(module._record(valid))
assert receipt['partCount'] == 2
assert sorted(part['counts']['faces'] for part in receipt['parts']) == [1, 1]
assert before == after == receipt['afterSourceDigest']
result_slots = sorted([part['materialSlots'] for part in receipt['parts']])

rejections = []
guard_unchanged = []
for label, ob in [('empty', empty), ('hidden', hidden),
                  ('hideSelect', hide_select), ('nonmesh', nonmesh),
                  ('shared', shared_mesh), ('shapeKeys', shape)]:
    invalid_before = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    try:
        module.native_separate_material_object(ob)
    except ValueError as error:
        rejections.append(label + ':' + str(error))
    else:
        raise AssertionError(label + ' guard accepted')
    invalid_after = module._digest(module._record(ob)) if ob.type == 'MESH' else None
    guard_unchanged.append(invalid_before == invalid_after)

invalid_no_material = None
try:
    module.native_separate_material_object(no_material)
except ValueError as error:
    invalid_no_material = str(error)
else:
    raise AssertionError('no-material mesh accepted')

print('MESH120_RESULT ' + json.dumps({
    'version': bpy.app.version_string,
    'partCount': receipt['partCount'],
    'resultFaceCounts': sorted(part['counts']['faces'] for part in receipt['parts']),
    'sourceCounts': receipt['sourceCounts'],
    'sourceMaterialSlots': [material.name for material in valid.data.materials],
    'resultMaterialSlots': result_slots,
    'unchanged': receipt['unchanged'],
    'beforeDigest': before,
    'afterSourceDigest': after,
    'invalidNoMaterial': invalid_no_material,
    'rejections': rejections,
    'guardSourceDigestUnchanged': before == after and all(guard_unchanged),
}, sort_keys=True))
