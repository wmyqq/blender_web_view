"""Blender 4.3.2 witness: VGROUP inversion selection vs. actual vertex displacement.

Run with --factory-startup -b -t 1 --python-exit-code 1 --python and this script.
Use this independently of HTTP and compare the reported offsets on newer versions.
"""
import math
import bpy

bpy.ops.mesh.primitive_cube_add(size=2)
obj = bpy.context.object
group = obj.vertex_groups.new(name="Inverted amount probe")
bevel = obj.modifiers.new("Probe", "BEVEL")
bevel.limit_method = "VGROUP"
bevel.vertex_group = group.name
bevel.affect = "VERTICES"
bevel.invert_vertex_group = True
bevel.width = .21
bevel.segments = 1
corners = tuple(tuple(obj.data.vertices[i].co) for i in (0, 1))


def sample(label, topology, offsets, multiplicity):
    bpy.context.view_layer.update()
    me = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    actual = (len(me.vertices), len(me.edges), len(me.polygons))
    assert actual == topology, (label, actual)
    for corner, expected, count in zip(corners, offsets, multiplicity):
        local = [max(abs(x-y) for x, y in zip(corner, v.co))
                 for v in me.vertices if all(x*y > 0 for x, y in zip(corner, v.co))]
        assert len(local) == count, (label, len(local), count)
        assert all(math.isclose(value, expected, abs_tol=1e-6) for value in local), (label, local, expected)
    print(label, actual, offsets, multiplicity)


sample("fresh empty group (no deform data)", (24, 36, 14), (.21, .21), (3, 3))
for weight in (0., .25, .49, .5):
    group.add([0], weight, "REPLACE")
    sample(f"inverted w={weight} (deform data exists)", (24, 36, 14),
           (.21 * weight, 0.), (3, 3))
for weight in (.50000006, 1.):
    group.add([0], weight, "REPLACE")
    sample(f"inverted w={weight} (target excluded by threshold)", (22, 33, 13), (0., 0.), (1, 3))
group.remove([0])
sample("emptied group (deform data persists)", (24, 36, 14), (0., 0.), (3, 3))
bevel.invert_vertex_group = False
group.add([0], .5, "REPLACE")
sample("normal w=.5", (10, 15, 7), (.105, 0.), (3, 1))
print("MOD17_NATIVE_INVERT_AMOUNT_PASS", bpy.app.version_string)
