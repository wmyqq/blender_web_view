"""Check UI-01 browser downloads against the clean open strip fixture."""
import bpy
import math
import sys

base_path, edited_path = sys.argv[sys.argv.index("--")+1:]

def read(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    obj=bpy.data.objects["Open_Quad_Strip"]
    assert (len(obj.data.vertices),len(obj.data.edges),len(obj.data.polygons)) == (10,13,4)
    return [tuple(obj.matrix_world @ v.co) for v in obj.data.vertices]

base,edited=read(base_path),read(edited_path)
target=base.index((0.,1.,0.))
assert all(math.dist(a,b)<1e-6 for i,(a,b) in enumerate(zip(base,edited)) if i!=target)
delta=tuple(b-a for a,b in zip(base[target],edited[target]))
assert .457 < delta[0] < .459 and math.hypot(*delta[1:]) < 1e-6, delta
print("Native .blend: one selected vertex moved", delta)
