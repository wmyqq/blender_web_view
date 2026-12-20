"""Read back the three browser downloads from the CORE-01 smoke test."""
import sys

import bpy
import bmesh
from mathutils import Vector

assert bpy.app.background
assert bpy.app.version == (5, 3, 1) and bpy.app.build_hash == b"6dba84d904e6"
locked, ring, plate = sys.argv[sys.argv.index("--") + 1 :]

def load(path, name):
    assert bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False) == {"FINISHED"}
    return bpy.data.objects[name]

def counts(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons)

def seam(mesh):
    return sorted(round(v.co.z, 6) for v in mesh.vertices if abs(v.co.x) < 1e-6)

def mirror_settings(obj):
    return obj.modifiers and obj.modifiers[0].type == "MIRROR" and obj.modifiers[0].use_clip and obj.modifiers[0].use_mirror_merge and tuple(obj.modifiers[0].use_axis) == (True, False, False)

for file, expected_counts, expected_seam, eval_counts in (
    (locked, (4, 4, 1), [-1, 1], (6, 7, 2)),
    (ring, (6, 7, 2), [-1, 0, 1], (9, 12, 4)),
):
    obj = load(file, "Mirror Seam QA")
    assert mirror_settings(obj)
    assert counts(obj.data) == expected_counts, counts(obj.data)
    assert seam(obj.data) == expected_seam, seam(obj.data)
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    assert counts(evaluated) == eval_counts, counts(evaluated)
    assert seam(evaluated) == expected_seam and all(len(face.vertices) == 4 for face in evaluated.polygons)
    print("PASS seam topology", expected_counts, eval_counts, expected_seam)

obj = load(plate, "Open_Base")
cutter = bpy.data.objects["Plain_Cutter"]
assert cutter.hide_render and cutter.hide_get()
assert counts(obj.data) == (12, 20, 9)
assert [m.type for m in obj.modifiers] == ["MIRROR", "BOOLEAN"]
mirror, boolean = obj.modifiers
assert mirror_settings(obj) and boolean.object == cutter and boolean.solver == "EXACT" and boolean.operation == "DIFFERENCE"
out = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
for x in (-0.55, 0.55):
    for z, dz in ((-4, 1), (4, -1)):
        for y, hit in ((0.06, False), (0.25, False), (0.56, True)):
            actual = out.ray_cast(Vector((x, y, z)), Vector((0, 0, dz)))[0]
            assert actual == hit, (x, y, z, hit, actual)
bm = bmesh.new()
try:
    bm.from_mesh(out.data)
    result = len(bm.verts), len(bm.edges), len(bm.faces)
    assert result == (44, 72, 26) and all(edge.is_manifold and edge.is_contiguous for edge in bm.edges), result
finally:
    bm.free()
print("PASS both through-holes", result)
