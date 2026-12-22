"""Run with Blender background mode and --python-exit-code."""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-06"))
from array_modifier import configure_array

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
obj = bpy.context.active_object
obj.scale.x = 2
mod = configure_array(obj, {"method": "add"})
assert mod.fit_type == "FIXED_COUNT" and mod.count == 2
assert mod.use_relative_offset and tuple(mod.relative_offset_displace) == (1, 0, 0)


def data():
    bpy.context.view_layer.update()
    return obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data


def counts(mesh):
    return tuple(map(len, (mesh.vertices, mesh.edges, mesh.polygons)))


def update(target=mod, **settings):
    return configure_array(obj, dict(method="update", modifier=target.name, settings=settings))


assert counts(data()) == (16, 24, 12)
update(count=3, useConstantOffset=True, constantOffset=[1, 0, 0])
ev = data()
assert counts(ev) == (24, 36, 18)
assert (min(v.co.x for v in ev.vertices), max(v.co.x for v in ev.vertices)) == (-1, 7)
assert counts(obj.data) == (8, 12, 6)
for patch in ({"count": 33}, {"count": 2, "relativeOffset": [1, 2]}, {"count": 3}, {"showViewport": 0}):
    try:
        update(**patch)
    except ValueError:
        pass
    else:
        raise AssertionError(patch)
    assert mod.count == 3
sibling = obj.modifiers.new("Existing length", "ARRAY")
sibling.fit_type = "FIT_LENGTH"
sibling.fit_length = 3
update(sibling, showViewport=False)
assert sibling.fit_type == "FIT_LENGTH" and sibling.fit_length == 3 and not sibling.show_viewport
update(showViewport=False)
assert counts(data()) == (8, 12, 6)
print("NATIVE_ARRAY_OK")
