"""Native independent cube acceptance, including held render settings."""
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-07"))
from subdivision import configure_subdivision, subdivided_upper_bound

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
o = bpy.context.active_object
a = configure_subdivision(o, {"method": "add"})
assert (a.subdivision_type, a.levels, a.render_levels, a.show_viewport) == ("CATMULL_CLARK", 1, 2, True)
a.render_levels = 4
b = o.modifiers.new("Keep Original", "SUBSURF")
b.show_viewport = False
b.render_levels = 3


def edit(**kw):
    return configure_subdivision(o, dict(method="update", modifier=a.name, settings=kw))


def evaluated():
    bpy.context.view_layer.update()
    return o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data


def info(m):
    return tuple(map(len, (m.vertices, m.edges, m.polygons, m.loops)))


assert info(evaluated()) == (26,48,24,96) == subdivided_upper_bound(info(o.data), 1)
edit(levels=2)
e = evaluated()
assert info(e) == (98,192,96,384) == subdivided_upper_bound(info(o.data), 2)
assert max(v.co.x for v in e.vertices) < .9
edit(algorithm="SIMPLE")
e = evaluated()
assert info(e) == (98,192,96,384) and abs(max(v.co.x for v in e.vertices)-1) < 1e-6
for invalid in (dict(levels=2), dict(levels=4, algorithm="CATMULL_CLARK"), dict(algorithm=[]), dict(showViewport=1)):
    try:
        edit(**invalid)
    except ValueError:
        pass
    else:
        raise AssertionError(invalid)
    assert a.levels == 2 and a.subdivision_type == "SIMPLE"
edit(showViewport=False)
assert info(evaluated()) == info(o.data) == (8,12,6,24)
assert (a.render_levels,b.render_levels,b.subdivision_type,b.show_viewport) == (4,3,"CATMULL_CLARK",False)
print("NATIVE_SUBDIVISION_OK")
