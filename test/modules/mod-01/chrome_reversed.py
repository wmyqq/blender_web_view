"""Read back the browser's saved reverse Bisect result (load the .blend before this script)."""
import bpy

obj = bpy.data.objects["Offset and reverse"]
ref = bpy.data.objects["Offset plane X=1"]
assert len(obj.data.vertices) == 8
m = obj.modifiers["Bisect with offset"]
assert m.type == "MIRROR" and m.mirror_object is ref and ref.location.x == 1
assert tuple(m.use_bisect_axis) == (True, False, False)
assert tuple(m.use_bisect_flip_axis) == (True, False, False)
assert not m.use_mirror_merge
eval_obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
mesh = eval_obj.to_mesh()
try:
    assert (len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) == (8, 8, 2)
    assert {round(v.co.z, 6) for v in mesh.vertices} == {1}
finally:
    eval_obj.to_mesh_clear()
print("MOD01_CHROME_REVERSED_OK", bpy.app.version_string)
