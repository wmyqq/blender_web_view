from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-05"))
from bevel import configure_bevel


def sizes(mesh):
    return len(mesh.vertices), len(mesh.edges), len(mesh.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
obj = bpy.context.object
keep = obj.modifiers.new("Keep Bevel", "BEVEL")
keep.offset_type = "PERCENT"
keep.width_pct = 12
keep.show_viewport = False
mod = configure_bevel(obj, {"method": "add"})
assert mod.type == "BEVEL" and mod.offset_type == "OFFSET" and mod.limit_method == "ANGLE"
assert abs(mod.width - .1) < 1e-6 and mod.segments == 1 and mod.use_clamp_overlap

def update(patch, name=mod.name):
    return configure_bevel(obj, {"method": "update", "modifier": name, "settings": patch})

def geometry():
    bpy.context.view_layer.update()
    return sizes(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data)

assert geometry() == (24, 48, 26)
for bad in ({"width": .2, "segments": 13}, {"width": float("nan")}, {"segments": False},
            {"clampOverlap": "on"}, {"width": .1}, {"limitMethod": "NONE"}):
    try:
        update(bad)
    except ValueError:
        assert abs(mod.width - .1) < 1e-6 and mod.segments == 1 and mod.use_clamp_overlap
    else:
        raise AssertionError(f"accepted {bad}")
update({"width": .2, "segments": 3})
assert geometry() == (96, 192, 98)
assert keep.width_pct == 12 and not keep.show_viewport
assert sizes(obj.data) == (8, 12, 6)
update({"width": 25}, keep.name)
assert keep.width_pct == 25 and keep.offset_type == "PERCENT" and abs(mod.width - .2) < 1e-6
update({"showViewport": False, "clampOverlap": False})
assert not mod.show_viewport and not mod.use_clamp_overlap
assert geometry() == (8, 12, 6)
print("MOD-05 native defaults, selective validation and evaluated geometry: PASS")
