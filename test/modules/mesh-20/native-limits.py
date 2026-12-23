"""Verify that the native membership cap does not silently trim or partly write."""
import hashlib
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / 'server' / 'modules' / 'mesh-20')]
from fixture import create
from vertex_groups import configure_vertex_group, vertex_group_state


def assert_rejected(ob, request):
    try:
        configure_vertex_group(ob, request, 30_000)
    except ValueError as error:
        assert '100000' in str(error), error
    else:
        raise AssertionError('assignment exceeded 100000 native memberships')


def assign(ids, weight):
    return {'method': 'assign', 'mode': 'v', 'ids': ids, 'name': 'Group 00', 'weight': weight}


path = Path(sys.argv[sys.argv.index('--') + 1])
create(str(path), huge=True)
before = hashlib.sha256(path.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
ob = bpy.data.objects['Too many memberships']
assert sum(len(v.groups) for v in ob.data.vertices) == 100_001
rows = vertex_group_state(ob, 30_000)
assert rows['groups'] == [] and '100000' in rows['block'], rows
assert_rejected(ob, assign([0], .75))  # Even existing weights are blocked on overflow.
assert sum(len(v.groups) for v in ob.data.vertices) == 100_001
assert ob.vertex_groups[0].weight(0) == .5

ob.vertex_groups[0].remove([2000])
rows = vertex_group_state(ob, 30_000)
assert rows['block'] is None and len(rows['groups']) == 50
assert sum(len(g['members']) for g in rows['groups']) == 100_000
assert_rejected(ob, assign([2000], 0))
assert_rejected(ob, assign([0, 2000], .75))
assert ob.vertex_groups[0].weight(0) == .5, 'over-cap batch changed an existing weight before failing'
configure_vertex_group(ob, assign([0], .75), 30_000)
assert ob.vertex_groups[0].weight(0) == .75
assert sum(len(v.groups) for v in ob.data.vertices) == 100_000
large = bpy.data.objects['Large selection']
ids = list(range(2001))
request = {'method': 'assign', 'mode': 'v', 'ids': ids, 'name': 'Deform', 'weight': .75}
try:
    configure_vertex_group(large, request, 30_000)
except ValueError as error:
    assert '2000' in str(error), error
else:
    raise AssertionError('assignment exceeded 2000 selected vertices')
assert sum(len(v.groups) for v in large.data.vertices) == 0
configure_vertex_group(large, {**request, 'ids': ids[:-1]}, 30_000)
assert sum(len(v.groups) for v in large.data.vertices) == 2_000
assert hashlib.sha256(path.read_bytes()).hexdigest() == before
print('MESH20_NATIVE_CAP_PASS')
