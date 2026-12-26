"""UV-12 selection/rejection/boundary checks in Blender, without web wiring.

Run at repo root:
    blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-12/test_native_projections.py
"""
import pathlib
import sys
import tempfile

import bpy
from mathutils import Euler

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server" / "modules" / name) for name in ("uv-01", "uv-02", "uv-12")]
from uv_read import uv_metadata
import uv_unwrap as uv_tools
from native_projections import native_projection, native_projection_block

TOOLS = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)
LIMIT = 30_000


def act(obj, data, *, preview=False):
    return native_projection(obj, data, LIMIT, preview=preview, **TOOLS)


def make_object(name, vertices, faces, with_extra=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh.uv_layers.new(name="UV")
    if with_extra:
        mesh.uv_layers.new(name="Aux")
    mesh.uv_layers.active_index = 0
    for li, layer in enumerate(mesh.uv_layers):
        for i, corner in enumerate(layer.uv):
            corner.vector = (-.2 + i % 5 * .13, .65 - (i + li) % 3 * .14)
        if with_extra:
            layer.pin[(li + 1) % len(mesh.loops)].value = True
            layer.vertex_selection[-1].value = True
            layer.edge_selection[0].value = True
    return obj


def world_signature(obj):
    mesh = obj.data
    return (
        uv_tools._signature(mesh),
        uv_tools._attribute_schema(mesh),
        tuple(tuple(float(x) for x in row) for row in obj.matrix_world),
        tuple((tuple(p.vertices), p.hide, p.select) for p in mesh.polygons),
        tuple((edge.use_seam, edge.select, edge.hide) for edge in mesh.edges),
        tuple(tuple(flags and tuple(v.value for v in flags.data)
                    for flags in uv_tools._flag_attributes(mesh, layer.name))
              for layer in mesh.uv_layers),
        tuple(uv_tools._coordinates(layer) for layer in mesh.uv_layers[1:]),
        tuple((s.link, s.material.name if s.material else None) for s in obj.material_slots),
        tuple((k.name, tuple(tuple(p.co) for p in k.data))
              for k in obj.data.shape_keys.key_blocks) if obj.data.shape_keys else (),
        tuple((m.type, m.name) for m in obj.modifiers),
    )


def main_snapshot():
    context = bpy.context
    return (tuple(sorted(bpy.data.objects.keys())), tuple(sorted(bpy.data.meshes.keys())),
            tuple(sorted(bpy.data.scenes.keys())), context.scene.name, context.object.name,
            tuple(sorted(o.name for o in context.selected_objects)),
            context.scene.tool_settings.transform_pivot_point, tuple(context.scene.cursor.location),
            tuple((a.type, len(a.spaces), tuple(a.spaces.active.region_3d.view_rotation)
                   if a.type == "VIEW_3D" else None)
                  for a in context.window.screen.areas))


def supplied(obj, kind, ids, **values):
    out = dict(mode="f", ids=ids, uvMap=obj.data.uv_layers.active.name, projection=kind,
               correctAspect=False, clipToBounds=False, scaleToBounds=False)
    if kind == "CUBE":
        out["cubeSize"] = None
    else:
        out.update(direction="ALIGN_TO_OBJECT", align="POLAR_ZX", pole="PINCH", seam=False)
        if kind == "CYLINDER":
            out["radius"] = 1
    out.update(values)
    return out


def active_uv(obj):
    return uv_tools._coordinates(obj.data.uv_layers.active)


def uv_result(result):
    return tuple((row["id"], tuple(row["uv"])) for row in result["coordinates"])


def expect_reject(obj, payload):
    before = active_uv(obj), world_signature(obj), main_snapshot()
    try:
        act(obj, payload)
    except ValueError:
        pass
    else:
        raise AssertionError("Invalid projection accepted: " + repr(payload))
    assert before == (active_uv(obj), world_signature(obj), main_snapshot()), "Rejected action mutated source"


def test_projection_applied_to_source():
    # Independent faces, a corner seam, an offset quad, and a hidden face.
    obj = make_object("Projection", [
        (1, 0, 0), (3, 0, 0), (2.65, 2.2, .2), (1.15, 1.4, 0),
        (1.2, .25, 1.2), (3.3, 0, 1.56), (2.9, 2.15, 1.8), (1.1, 1.4, 1.4),
        (7, 0, 0), (8, 1, 0), (8, 0, 0),
    ], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3),
        (3, 7, 4, 0), (4, 7, 6, 5), (8, 9, 10)])
    mesh = obj.data
    mesh.polygons[-1].hide = True
    mesh.polygons[2].select = True
    mesh.edges[0].use_seam = True
    obj.rotation_euler = (.71, .22, -.35)
    obj.location = (3, -1, 4)
    obj.scale = (1.2, .89, 1.5)
    # Original modifier and shape keys are not part of the projected base
    # topology; preserve them and the source file, including active shape data.
    obj.modifiers.new("Preserved Mirror", "MIRROR")
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name="Offset")
    key.data[3].co.z += .2
    obj.active_shape_key_index = 0
    bpy.context.scene.tool_settings.transform_pivot_point = "CURSOR"
    bpy.context.scene.cursor.location = (4, -.5, 4.5)
    bpy.context.view_layer.update()

    assert native_projection_block(obj, LIMIT, **TOOLS) is None
    common = supplied(obj, "SPHERE", [0, 4, 5], direction="VIEW_ON_EQUATOR",
                      viewRotation=list(Euler((.38, .45, .57)).to_quaternion()), seam=True,
                      pole="FAN", scaleToBounds=True)
    for bad in [{**common, "ids": []}, {**common, "ids": [4, 4]}, {**common, "ids": [6]},
                {**common, "ids": [True]}, {**common, "ids": [8]}, {**common, "uvMap": "Aux"},
                {**common, "uvMap": []}, {**common, "mode": "v"}, {**common, "projection": []},
                {**common, "pole": "unknown"}, {**common, "seam": 1}, {**common, "correctAspect": "true"},
                {**common, "viewRotation": [1, 0, 0]}, {**common, "viewRotation": [0, 0, 0, 0]},
                {**common, "viewRotation": [1, 1, 0, 0]}, {**common, "viewRotation": [True, 0, 0, 0]},
                {**common, "viewRotation": [1, 0, float("nan"), 0]},
                {key: value for key, value in common.items() if key != "viewRotation"},
                {**common, "direction": "ALIGN_TO_OBJECT"},
                supplied(obj, "CUBE", [0], cubeSize=10**500),
                supplied(obj, "CUBE", [0], cubeSize=float("nan")),
                supplied(obj, "CYLINDER", [1], radius=0, direction="VIEW_ON_POLES",
                         viewRotation=[1, 0, 0, 0])]:
        expect_reject(obj, bad)
    print("PASS 21 malformed/stale/hidden requests reject without source or scene writes")

    before, sig, scene_sig = active_uv(obj), world_signature(obj), main_snapshot()
    selected = {i for face_id in common["ids"] for i in mesh.polygons[face_id].loop_indices}
    preview = act(obj, common, preview=True)
    assert preview["preview"] and preview["changedLoops"] > 0
    assert {row["id"] for row in preview["coordinates"]} == selected
    assert active_uv(obj) == before and world_signature(obj) == sig and main_snapshot() == scene_sig

    applied = act(obj, common)
    assert not applied["preview"] and uv_result(applied) == uv_result(preview)
    after = active_uv(obj)
    assert all(after[i] == before[i] for i in range(len(before)) if i not in selected)
    assert all(after[i] == uv for i, uv in uv_result(applied))
    assert world_signature(obj) == sig and main_snapshot() == scene_sig
    assert act(obj, common)["changedLoops"] == 0, "Idempotent projection must not rewrite UVs"
    with tempfile.TemporaryDirectory() as d:
        p = str(pathlib.Path(d) / "projection.blend")
        bpy.ops.wm.save_as_mainfile(filepath=p)
        bpy.ops.wm.open_mainfile(filepath=p, use_scripts=False)
        repeated = bpy.data.objects["Projection"]
        assert active_uv(repeated) == after and world_signature(repeated) == sig
    print("PASS preview/apply/idempotence, exact native .blend reopen, no scratch objects or UI mutation")


def test_cube_sizes_and_native_degeneracy():
    bpy.context.scene.tool_settings.transform_pivot_point = "INDIVIDUAL_ORIGINS"
    obj = make_object("Offset Plane", [(2, .2, 0), (5, .2, 0), (5, .9, 0), (2, .9, 0)],
                      [(0, 1, 2, 3)], with_extra=False)
    req = supplied(obj, "CUBE", [0])
    auto = uv_result(act(obj, req, preview=True))
    explicit = uv_result(act(obj, {**req, "cubeSize": 3}, preview=True))
    zero = uv_result(act(obj, {**req, "cubeSize": 0}, preview=True))
    one = uv_result(act(obj, {**req, "cubeSize": 1}, preview=True))
    assert auto == explicit and zero == one and auto != one
    clipped = uv_result(act(obj, {**req, "cubeSize": 1, "clipToBounds": True}, preview=True))
    assert all(uv[0] == 1 for _, uv in clipped), clipped
    both = uv_result(act(obj, {**req, "cubeSize": 1, "clipToBounds": True, "scaleToBounds": True},
                         preview=True))
    scaled = uv_result(act(obj, {**req, "cubeSize": 1, "scaleToBounds": True}, preview=True))
    assert both == scaled and len({uv for _, uv in both}) == 4
    aligned = supplied(obj, "CYLINDER", [0])
    assert uv_result(act(obj, aligned, preview=True)) == uv_result(act(
        obj, {**aligned, "radius": 0}, preview=True))
    print("PASS Cube auto vs explicit, zero-size default, clipping degeneracy, native scale precedence")


def test_large_subset():
    n = 50
    vertices = [(x / 7, y / 9, 0.0) for x in range(n + 1) for y in range(n + 1)]
    faces = [(i, i + n + 1, i + n + 2, i + 1) for x in range(n) for y in range(n)
             for i in [x * (n + 1) + y]]
    obj = make_object("Grid", vertices, faces, with_extra=False)
    ids = list(range(2_401))
    before = active_uv(obj), world_signature(obj)
    result = act(obj, supplied(obj, "CUBE", ids), preview=True)
    assert result["selectedFaces"] == 2401 and len(result["coordinates"]) == 9604
    assert before == (active_uv(obj), world_signature(obj))
    print("PASS 2,401-face projection retains general mesh cap, no mutation in preview")


test_projection_applied_to_source()
test_cube_sizes_and_native_degeneracy()
test_large_subset()
print("UV-12 backend regression: PASS")
