"""Verify the independent clipping preflight rejects without changing a saved file."""
import hashlib
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-01"))
from mirror_clipping import capture_planes, clip_coordinate

folder = Path(sys.argv[sys.argv.index("--") + 1])
folder.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Minimal cage")
mesh.from_pydata([(0.01, 0, 0), (1, 0, 0), (1, 0, 1)], [], [(0, 1, 2)])
obj = bpy.data.objects.new("Cage", mesh)
bpy.context.collection.objects.link(obj)
ref = bpy.data.objects.new("Singular reference", None)
bpy.context.collection.objects.link(ref)
ref.scale = (0, 1, 1)
mod = obj.modifiers.new("Clip", "MIRROR")
mod.mirror_object = ref
mod.use_clip = True
bpy.context.view_layer.update()

path = folder / "singular-reference.blend"
assert bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=False) == {"FINISHED"}
original = hashlib.sha256(path.read_bytes()).digest()
positions = [tuple(v.co) for v in mesh.vertices]
contents = set(folder.iterdir())
assert bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False) == {"FINISHED"}
obj = bpy.data.objects["Cage"]
try:
    capture_planes(obj)
except ValueError as err:
    assert "not invertible" in str(err)
else:
    raise AssertionError("Singular Mirror reference was not rejected")

try:
    clip_coordinate(obj.data.vertices[0].co, Vector((float("nan"), 0, 0)), ())
except ValueError:
    pass
else:
    raise AssertionError("Non-finite edit was not rejected")

assert [tuple(v.co) for v in obj.data.vertices] == positions
assert len(obj.modifiers) == 1 and obj.modifiers[0].mirror_object.scale.x == 0
assert set(folder.iterdir()) == contents
assert hashlib.sha256(path.read_bytes()).digest() == original
print("MOD01_REJECT_UNCHANGED", bpy.app.version_string)
