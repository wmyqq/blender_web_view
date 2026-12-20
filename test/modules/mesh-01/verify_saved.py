"""Compare an existing product-created object against this Blender's defaults."""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from native_primitives import OPERATORS, describe

kind, object_name = sys.argv[sys.argv.index('--') + 1:]
saved = bpy.data.objects[object_name]
actual = describe(saved.data)
assert OPERATORS[kind](location=(0, 0, 0), rotation=(0, 0, 0)) == {'FINISHED'}
reference = bpy.context.object
assert saved != reference
expected = describe(reference.data)
for field in ('counts', 'coords', 'bounds'):
    assert actual[field] == expected[field], (kind, field)
def normalized(data):
    # Face enumeration and where each loop begins are not geometric contracts.
    names = tuple(layer['name'] for layer in data['uv'])
    assert all(sum(map(len, data['faces'])) == len(layer['loops']) for layer in data['uv'])
    cursor = 0
    records = []
    for face in data['faces']:
        pairs = tuple((vertex, tuple(tuple(layer['loops'][cursor+i]) for layer in data['uv']))
                      for i, vertex in enumerate(face))
        records.append(min(pairs[i:] + pairs[:i] for i in range(len(pairs))))
        cursor += len(face)
    return names, sorted(records)

assert normalized(actual) == normalized(expected), (kind, 'oriented faces / corner UV')
print('MESH01_READBACK_OK', kind, actual['counts'], 'raw-face-order', actual['faces'] == expected['faces'])

