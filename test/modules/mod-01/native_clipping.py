"""Run inside Blender with -b -Y --python-exit-code 17."""
import sys
from math import radians
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-01"))
from mirror_clipping import capture_planes, clip_coordinate


def case(name, start, delta, specs, *, expected=None, reject=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new("Synthetic clip cage")
    mesh.from_pydata([start, (3, 2, 1), (1, 3, 2)], [], [(0, 1, 2)])
    ob = bpy.data.objects.new("Clip cage", mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for spec in specs:
        m = ob.modifiers.new("Native Mirror", "MIRROR")
        m.use_axis = spec.get("axes", (True, False, False))
        m.use_clip = spec.get("clip", True)
        m.use_mirror_merge = spec.get("merge", False)
        m.merge_threshold = spec.get("threshold", 0.001)
        m.show_viewport = spec.get("viewport", True)
        if "offset" in spec:
            ref = bpy.data.objects.new("Mirror origin", None)
            bpy.context.collection.objects.link(ref)
            ref.location = spec["offset"]
            ref.rotation_euler.z = radians(spec.get("angle", 0))
            ref.scale = spec.get("scale", (1, 1, 1))
            m.mirror_object = ref
    bpy.context.view_layer.update()
    before = tuple(tuple(v.co) for v in mesh.vertices)
    original = Vector(before[0])
    if reject:
        try:
            capture_planes(ob)
        except ValueError:
            assert tuple(tuple(v.co) for v in mesh.vertices) == before
            print("PASS", name, "rejected with cage unchanged")
            return
        raise AssertionError("Expected rejection for singular transform")
    proposed = original + Vector(delta)
    saved_candidate = tuple(proposed)
    expected_from_module = clip_coordinate(original, proposed, capture_planes(ob))
    assert tuple(proposed) == saved_candidate and tuple(tuple(v.co) for v in mesh.vertices) == before
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.verts[0].select_set(True)
    bmesh.update_edit_mesh(mesh)
    assert bpy.ops.transform.translate(value=delta, orient_type="GLOBAL") == {"FINISHED"}
    bm.verts.ensure_lookup_table()
    observed = bm.verts[0].co.copy()
    assert (observed - expected_from_module).length <= 2e-6, (name, observed, expected_from_module)
    assert all(tuple(bm.verts[i].co) == before[i] for i in (1, 2)), name
    if expected is not None:
        assert (observed - Vector(expected)).length <= 2e-6, (name, observed, expected)
    print("PASS", name, tuple(round(v, 6) for v in observed))
    bpy.ops.object.mode_set(mode="OBJECT")


case("near-X merger off", (.0005, 0, 0), (.1, 0, 0), [{}], expected=(0, 0, 0))
case("near-X merger on", (-.0005, 0, 0), (-.1, .02, 0), [{"merge": True}], expected=(0, .02, 0))
case("far-X no crossing", (.002, 0, 0), (.1, 0, 0), [{}], expected=(.102, 0, 0))
case("cross-X from positive", (.02, 0, 0), (-.13, 0, 0), [{}], expected=(0, 0, 0))
case("cross-X from negative", (-.02, 0, 0), (.13, 0, 0), [{}], expected=(0, 0, 0))
case("Y alone", (.0005, -.0005, 0), (.1, -.1, 0), [{"axes": (False, True, False)}], expected=(.1005, 0, 0))
case("Z alone", (0, 0, .2), (.1, 0, -.5), [{"axes": (False, False, True)}], expected=(.1, 0, 0))
case("X and Z together", (.0005, .2, -.02), (.1, .01, .5), [{"axes": (True, False, True)}], expected=(0, .21, 0))
case("viewport disabled", (.0005, 0, 0), (.1, 0, 0), [{"viewport": False}], expected=(.1005, 0, 0))
case("clipping disabled", (.0005, 0, 0), (.1, 0, 0), [{"clip": False}], expected=(.1005, 0, 0))
case("reference offset", (2.0005, .4, 0), (.1, .1, 0), [{"offset": (2, 0, 0)}], expected=(2, .5, 0))
case("reference rotated", (3, -1.9995, 0), (.04, .2, 0), [{"offset": (3, -2, 0), "angle": 90}], expected=(3.04, -2, 0))
case("nonorthogonal clipping stack", (.0005, .0005, 0), (.1, .1, 0), [{}, {"offset": (0, 0, 0), "angle": 45}])
case("reversed clipping stack", (.0005, .0005, 0), (.1, .1, 0), [{"offset": (0, 0, 0), "angle": 45}, {}])
case("singular reference fail closed", (.0005, 0, 0), (.1, 0, 0), [{"offset": (2, 0, 0), "scale": (0, 1, 1)}], reject=True)
print("MOD01_NATIVE_CLIPPING_OK", bpy.app.version_string)
