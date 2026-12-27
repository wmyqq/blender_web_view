"""MESH-47 backend supplemental native smoke checks (Blender 4.3.2).

Run from any directory:
  blender -b -t 1 --python-exit-code 1 --python test/modules/mesh-47/subdivide-backend-smoke.py

These are preview/commit determinism and compatibility checks, not substitutes
for the independent native-oracle and HTTP save/reopen tests.
"""
from math import cos, sin, tau
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mesh-47"))
from native_subdivide_mesh import (subdivide_mesh_state, preview_subdivide_mesh, apply_subdivide_mesh)

CALLER = dict(editable=lambda ob: ob.data.users == 1, selectable=True, limit=30000)
DEFAULTS = dict(cuts=1, smoothness=0, ngon=True, quadcorner="STRAIGHT_CUT",
                fractal=0, fractalAlongNormal=0, seed=0)

accepted = rejected = 0


def fresh(points, edges, faces):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.meshes.new("Cage")
    m.from_pydata(points, edges, faces)
    o = bpy.data.objects.new("Source", m)
    bpy.context.collection.objects.link(o)
    m.update()
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    return o


def run(name, o, mode, ids, expect_error=None, **kw):
    global accepted, rejected
    data = {"mode": mode, "ids": ids, **DEFAULTS, **kw}
    assert subdivide_mesh_state(o, **CALLER) is None, name
    if expect_error:
        before = (tuple(tuple(v.co) for v in o.data.vertices), tuple(tuple(e.vertices) for e in o.data.edges),
                  tuple(tuple(f.vertices) for f in o.data.polygons), tuple(f.hide for f in o.data.polygons))
        try:
            preview_subdivide_mesh(o, data, **CALLER)
        except ValueError as error:
            assert expect_error in str(error), (name, error)
        else:
            raise AssertionError(name + " did not reject")
        assert before == (tuple(tuple(v.co) for v in o.data.vertices), tuple(tuple(e.vertices) for e in o.data.edges),
                          tuple(tuple(f.vertices) for f in o.data.polygons), tuple(f.hide for f in o.data.polygons))
        rejected += 1
        print("REJECTED", name)
        return
    preview = preview_subdivide_mesh(o, data, **CALLER)
    applied = apply_subdivide_mesh(o, {**data, "confirm": True, "expected": preview}, **CALLER)
    assert applied == preview, name
    accepted += 1
    print("PASS", name, applied["before"], applied["after"])


def rich_cube():
    bpy.ops.wm.read_factory_settings(use_empty=False)
    obj = bpy.context.scene.objects["Cube"]
    mesh = obj.data
    obj.vertex_groups.new(name="A").add([0, 4], .25, "REPLACE")
    obj.modifiers.new("Arbitrary mirror", "MIRROR")
    parent = bpy.data.objects.new("Parent", None)
    bpy.context.collection.objects.link(parent)
    obj.parent = parent
    parent.scale = (-3, 1.5, 1)
    obj.location = (5, -2, 8)
    cam = bpy.context.scene.objects["Camera"]
    cam.select_set(True)
    bpy.context.view_layer.objects.active = cam
    uv = mesh.uv_layers.new(name="Detail UV")
    uv.data[0].uv = (.8, .9)
    uv.data[0].pin_uv = True
    mesh.attributes.new("Crease Proof", "FLOAT", "EDGE").data[0].value = .3
    mesh.color_attributes.new("CornerCol", "BYTE_COLOR", "CORNER").data[0].color = (.11, .23, .27, 1)
    mat = bpy.data.materials.new("Sample Mat")
    obj.material_slots[0].link = "OBJECT"
    obj.material_slots[0].material = mat
    bpy.context.view_layer.update()
    return obj


for mode, ids, options in [
    ("f", [0], {}), ("e", [0, 1], {}), ("v", [0, 1, 2], {}),
    ("f", [0, 1, 2], dict(cuts=3, fractal=2.3, fractalAlongNormal=.4, smoothness=.8, seed=23))
]:
    o = rich_cube()
    o.data.use_fake_user = mode == "v"
    run("rich cube " + mode, o, mode, ids, **options)

Q = [(0,0,0), (2,0,0), (2,2,.1), (0,2,0), (3,0,1), (3,2,0), (7,0,0), (7,1,0), (8,1,0)]
F = [(0,1,2,3), (1,4,5,2), (6,7,8)]
for mode, ids in [("v", [0,1,2]), ("e", [0]), ("f", [0,2])]:
    for corner in ("INNERVERT", "PATH", "STRAIGHT_CUT", "FAN"):
        run(mode + "-" + corner, fresh(Q, [], F), mode, ids, cuts=2, ngon=False, quadcorner=corner)

run("mixed loose/surface selected vertices", fresh(Q, [(6,7),(7,8)], F[:2]), "v", [0,1,2,7,8])
run("loose path 100 cuts", fresh(Q, [(6,7),(7,8)], []), "e", [0,1], cuts=100)
run("isolated point", fresh(Q, [(6,7),(7,8)], []), "v", [0], expect_error="不构成可细分的边")
for index, label in [(1, "adjacent"), (2, "unrelated")]:
    o = fresh(Q, [], F)
    o.data.polygons[index].hide = True
    run("native hidden " + label + " face", o, "f", [0])
o = fresh(Q, [], F)
o.data.polygons[0].hide = True
run("direct hidden face", o, "f", [0], expect_error="选择包含已隐藏元素")

o = fresh(Q, [], F)
o.data.normals_split_custom_set([(0, .7071068, .7071068)] * len(o.data.loops))
run("custom normal", o, "f", [0])
o = fresh(Q, [], F)
o.modifiers.new("Skin", "SKIN")
run("Skin attrs", o, "f", [0])

from mathutils import Matrix
for kind, value in [
    ("STRING", b"abc"), ("INT8", 17), ("INT32_2D", (5,4)),
    ("QUATERNION", (.7,.2,.3,.4)), ("FLOAT4X4", Matrix.Scale(2,4))
]:
    o = fresh(Q, [], F)
    a = o.data.attributes.new(name=kind, type=kind, domain="POINT")
    a.data[0].value = value
    run(kind, o, "f", [0])

radial = [(cos(tau*j/7), sin(tau*j/7), .043*j) for j in range(7)]
run("ngon true", fresh(radial, [], [tuple(range(7))]), "f", [0], cuts=3)
run("ngon false", fresh(radial, [], [tuple(range(7))]), "f", [0], cuts=3, ngon=False, quadcorner="FAN")
run("nonmanifold common edge", fresh(Q, [], [(0,1,3),(1,0,5),(0,1,2)]), "v", [0,1], cuts=2)
assert (accepted, rejected) == (30, 2)
print("MESH-47 backend smoke verified:", accepted, "native accepted pairs;", rejected, "intentional rejections")
