"""Compare the native project saved by each browser confirmation path."""
import bpy
import math
import sys

paths = sys.argv[sys.argv.index("--") + 1:]
assert len(paths) == 4, "Expected base, Enter, click, and no-wheel project paths"

def coordinates(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    obj = bpy.data.objects["Open_Quad_Strip"]
    assert (len(obj.data.vertices), len(obj.data.edges), len(obj.data.polygons)) == (10, 13, 4)
    return [tuple(obj.matrix_world @ v.co) for v in obj.data.vertices]

base, enter, click, control = map(coordinates, paths)
target = base.index((0., 1., 0.))
for name, result in (("Enter", enter), ("click", click), ("no-wheel", control)):
    delta = tuple(b-a for a,b in zip(base[target],result[target]))
    print(name, delta, flush=True)
    assert .35 < delta[0] < .5 and math.hypot(*delta[1:]) < 1e-6
    assert all(math.dist(a,b) < 1e-6 for i,(a,b) in enumerate(zip(base,result)) if i != target)
assert math.dist(enter[target],click[target]) < 1e-6
assert math.dist(enter[target],control[target]) < 1e-6
print("All confirmation paths save the same selected-vertex movement.")
