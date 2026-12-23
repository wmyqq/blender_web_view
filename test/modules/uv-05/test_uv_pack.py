"""Blender 4.3.2 native whole-map pack witness for UV-05."""
import hashlib
import math
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.dont_write_bytecode = True
sys.path[:0] = [str(HERE), str(ROOT / "server" / "modules" / "uv-05"), str(ROOT / "server" / "modules" / "uv-01")]
try:
    from uv_read import uv_metadata
    from uv_pack import NATIVE_OPTIONS, pack_uv_islands, uv_pack_block, _native_pack
    from probe_pack import MAIN, OTHER, bbox, data as uv, fixture, pack as oracle, rectangle
    from bench_pack import many_islands
finally:
    del sys.path[:2]

LIMIT = 30_000
MARGIN = .01
ctx = bpy.context


def make(name, *, degenerate=None, pins=(), no_uv=False, rich=True):
    coords = rectangle(.39, .13, math.radians(31), 3.34, 2.35)
    coords += rectangle(.18, .32, 0, -3.42, -2.69)
    if degenerate == "all":
        coords = ((0., 0.),)*8
    elif degenerate == "mixed":
        coords = ((0., 0.),)*4 + coords[4:]
    mesh = fixture(name, coords, pins=pins)
    if no_uv:
        for label in (OTHER, MAIN):
            mesh.uv_layers.remove(mesh.uv_layers[label])
    ob = bpy.data.objects.new(name, mesh)
    ctx.scene.collection.objects.link(ob)
    if rich:
        # A nonactive map can be pinned and its flags are never edited.
        if not no_uv:
            mesh.attributes.new(".pn." + OTHER, "BOOLEAN", "CORNER").data[6].value = True
        mesh.attributes.new("Review public corner", "BOOLEAN", "CORNER").data[4].value = True
        mesh.color_attributes.new("Review point color", "FLOAT_COLOR", "POINT")
        mesh.color_attributes.new("Review corner color", "BYTE_COLOR", "CORNER")
        mesh.color_attributes.active_color = mesh.color_attributes["Review corner color"]
        mesh.color_attributes.default_color_name = "Review point color"
        mesh.attributes.active = mesh.attributes["Review public corner"]
        mesh.materials.append(bpy.data.materials.get("Pack source material")
                              or bpy.data.materials.new("Pack source material"))
        mesh.polygons[0].use_smooth = True
    mesh.polygons[0].select = True  # Native operation is whole-layer regardless of this.
    mesh.polygons[1].select = False
    mesh.vertices[0].select = True
    return ob


def state(ob):
    mesh = ob.data
    fields = {"BOOLEAN": "value", "FLOAT": "value", "FLOAT_VECTOR": "vector",
              "INT": "value", "INT32_2D": "value", "FLOAT2": "vector",
              "FLOAT_COLOR": "color", "BYTE_COLOR": "color"}
    attr_meta = []
    for a in mesh.attributes:
        data = tuple(getattr(item, fields[a.data_type]) for item in a.data)
        attr_meta.append((a.name, a.domain, a.data_type,
                          None if a.name == MAIN else tuple(v if isinstance(v,(bool,int,float)) else tuple(v) for v in data)))
    active = mesh.attributes.active
    color = mesh.color_attributes
    color_active = color.active_color
    return (tuple(attr_meta),
            tuple((u.name, u.active, u.active_render, u.active_clone) for u in mesh.uv_layers),
            tuple((v.index, tuple(v.co), v.select, v.hide) for v in mesh.vertices),
            tuple((tuple(e.vertices), e.use_seam, e.select, e.hide) for e in mesh.edges),
            tuple((tuple(f.vertices), tuple(f.loop_indices), f.select, f.hide, f.material_index, f.use_smooth)
                  for f in mesh.polygons),
            tuple((l.vertex_index, l.edge_index) for l in mesh.loops),
            (active.name if active else None, mesh.attributes.active_index,
             color_active.name if color_active else None, color.active_color_index,
             color.default_color_name, color.render_color_index),
            tuple((slot.link, slot.material.name if slot.material else None) for slot in ob.material_slots),
            ob.active_material_index, ob.mode, ctx.active_object.name if ctx.active_object else None,
            ctx.mode, tuple(o.name for o in ctx.selected_objects))


def footprint():
    return tuple(tuple(item.name for item in getattr(bpy.data, kind))
                 for kind in ("objects", "meshes", "scenes"))


def run(ob, margin=MARGIN, name=MAIN, solve=None):
    return pack_uv_islands(ob, {"uvMap": name, "margin": margin}, LIMIT,
                           uv_metadata=uv_metadata, solve=solve)


def rejects(ob, text, callback, alias=None):
    old = (uv(ob.data) if MAIN in ob.data.uv_layers else (), state(ob), footprint())
    alias_old = (uv(alias.data), state(alias)) if alias is not None else None
    try:
        callback()
    except ValueError as exc:
        assert text in str(exc), (text, exc)
    else:
        raise AssertionError("pack should have refused: " + text)
    assert (uv(ob.data) if MAIN in ob.data.uv_layers else (), state(ob), footprint()) == old
    if alias is not None:
        assert (uv(alias.data), state(alias)) == alias_old


def native_cases():
    ob = make("Pack two distinct UV islands")
    second_margin = make("Pack different margin")
    alias = bpy.data.objects.new("Independent Mesh ID sharing corner storage", ob.data.copy())
    ctx.scene.collection.objects.link(alias)
    assert alias.data != ob.data and alias.data.users == ob.data.users == 1
    ob.select_set(True)
    before = uv(ob.data), state(ob), footprint()
    alias_before = uv(alias.data), state(alias)
    for source, margin in ((ob, .01), (second_margin, .02)):
        prev = uv(source.data)
        before_state = state(source)
        status, expected = oracle(source.data, margin=margin, **NATIVE_OPTIONS)
        assert status == {"FINISHED"}
        result = run(source, margin)
        updated = uv(source.data)
        assert updated == expected and state(source) == before_state
        assert result == {"uvMap": MAIN, "margin": margin, "changedLoops": sum(a != b for a,b in zip(prev,updated)),
                          "faces": 2, "loops": 8}
        assert any(a != b for a,b in zip(prev[:4],updated[:4]))
        assert any(a != b for a,b in zip(prev[4:],updated[4:]))
        assert all(margin - 1e-6 <= c <= 1 - margin + 1e-6 for v in updated for c in v)
        a, b = bbox(updated[:4]), bbox(updated[4:])
        assert a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]
        rejects(source, "实质", lambda: run(source, margin))
    assert uv(ob.data) != before[0] and state(ob) == before[1] and footprint() == before[2]
    assert (uv(alias.data), state(alias)) == alias_before
    print("UV05_NATIVE_WHOLE_MAP_AABB_AND_ALIAS_PASS")

    connected = fixture("Continuous existing UV even with geometry seam",
                        ((0.,0.),(.2,0.),(.2,.2),(0.,.2),(.2,0.),(.4,0.),(.4,.2),(.2,.2)),
                        connected=True, seam=True)
    linked = bpy.data.objects.new("Seam fixture object", connected)
    ctx.scene.collection.objects.link(linked)
    run(linked)
    packed = uv(connected)
    assert packed[1] == packed[4] and packed[2] == packed[7]
    print("UV05_RESPECTS_EXISTING_UV_CONTINUITY_NOT_GEOMETRY_SEAM")


def no_solver(*_):
    raise AssertionError("native solver entered despite a preflight blocker")


def invalid_cases():
    ob = make("Pack fault injection")
    alias = bpy.data.objects.new("Fault alias AABB", ob.data.copy())
    ctx.scene.collection.objects.link(alias)
    pinned = make("An active pin")
    # Deliberately add a native stored pin only after object creation.
    pinned.data.attributes.new(".pn." + MAIN, "BOOLEAN", "CORNER").data[2].value = True
    degenerate = make("All prior UVs collapsed", degenerate="all")
    mixed = make("One UV collapsed", degenerate="mixed")
    no_uv = make("Missing UV", no_uv=True)
    hidden = make("Hidden face for pack")
    hidden.data.polygons[1].hide = True
    blocked = bpy.data.collections.new("Pack unselectable collection")
    ctx.scene.collection.children.link(blocked)
    nested = make("Locked by collection")
    blocked.objects.link(nested)
    ctx.scene.collection.objects.unlink(nested)
    blocked.hide_select = True
    override = make("Object material override pack")
    override.material_slots[0].link = "OBJECT"
    override.material_slots[0].material = bpy.data.materials.new("Packed object-level material")
    ctx.view_layer.update()

    rejects(pinned, "固定点", lambda: run(pinned, solve=no_solver))
    rejects(degenerate, "退化", lambda: run(degenerate, solve=no_solver))
    rejects(mixed, "退化", lambda: run(mixed, solve=no_solver))
    rejects(no_uv, "没有 UV", lambda: run(no_uv, solve=no_solver))
    rejects(hidden, "隐藏", lambda: run(hidden, solve=no_solver))
    assert nested.visible_get() and not nested.hide_select and nested not in ctx.selectable_objects
    rejects(nested, "不可选", lambda: run(nested, solve=no_solver))
    rejects(ob, "活动", lambda: run(ob, name=OTHER, solve=no_solver), alias)
    for bad in (.0009, .0501, float("nan"), float("inf"), True, ".01"):
        rejects(ob, "边距", lambda: run(ob, margin=bad, solve=no_solver), alias)

    def preserve_material(context, scene, probe, margin):
        assert probe.material_slots[0].link == "OBJECT"
        assert probe.material_slots[0].material == override.material_slots[0].material
        assert probe.active_material_index == override.active_material_index
        _native_pack(context, scene, probe, margin)

    old = state(override)
    assert run(override, solve=preserve_material)["changedLoops"] > 0
    assert state(override) == old

    def output_outside(_, __, probe, ___):
        probe.data.uv_layers.active.uv[0].vector = (1.01, .25)

    def output_invalid(_, __, probe, ___):
        probe.data.uv_layers.active.uv[0].vector = (float("nan"), .1)

    def output_degenerate(_, __, probe, ___):
        for i in range(len(probe.data.loops)):
            probe.data.uv_layers.active.uv[i].vector = (.125, .25)

    verify = lambda solve, text: rejects(ob, text, lambda: run(ob, solve=solve), alias)
    verify(output_outside, "0–1")
    verify(output_invalid, "0–1")
    verify(output_degenerate, "退化")
    # Exact no-op and coordinates whose tiny differences are not meaningful.
    packed = make("Packed for tiny-change injection")
    run(packed)

    def tiny(_, __, probe, ___):
        v = probe.data.uv_layers.active.uv[0].vector
        probe.data.uv_layers.active.uv[0].vector = (v.x + 3e-7, v.y)

    rejects(packed, "实质", lambda: run(packed, solve=lambda *_: None))
    rejects(packed, "实质", lambda: run(packed, solve=tiny))
    print("UV05_PACK_INVALID_ATOMIC_AND_MATERIAL_CASES_PASS")


def limits_case():
    big = many_islands(500, True)
    dense = bpy.data.objects.new("Too high a fractional margin", big)
    ctx.scene.collection.objects.link(dense)
    status, native = oracle(big, margin=.05, **NATIVE_OPTIONS)
    assert status == {"FINISHED"} and max(c for item in native for c in item) > 1.0
    rejects(dense, "0–1", lambda: run(dense, margin=.05))
    assert run(dense, margin=.01)["faces"] == 500
    capped = many_islands(2001, False)
    overcap = bpy.data.objects.new("Exceeds whole-map face cap", capped)
    ctx.scene.collection.objects.link(overcap)
    assert "2000" in uv_pack_block(overcap, LIMIT, uv_metadata=uv_metadata)
    rejects(overcap, "2000", lambda: run(overcap, solve=no_solver))
    print("UV05_NATIVE_OVERSIZE_AND_BUDGET_PASS")


def archive_case():
    ob = make("UV Pack archive candidate")
    before = uv(ob.data), state(ob)
    name = ob.name
    with tempfile.TemporaryDirectory(prefix="uv05-native-") as folder:
        pre, post = Path(folder) / "pre.blend", Path(folder) / "post.blend"
        assert bpy.ops.wm.save_as_mainfile(filepath=str(pre), copy=True) == {"FINISHED"}
        digest = hashlib.sha256(pre.read_bytes()).digest()
        run(ob)
        after = uv(ob.data), state(ob)
        assert after[0] != before[0] and after[1] == before[1]
        assert bpy.ops.wm.save_as_mainfile(filepath=str(post), copy=True) == {"FINISHED"}
        for archive, expected in ((post, after), (pre, before)):
            assert bpy.ops.wm.open_mainfile(filepath=str(archive), load_ui=False, use_scripts=False) == {"FINISHED"}
            current = bpy.data.objects[name]
            assert (uv(current.data), state(current)) == expected
        assert hashlib.sha256(pre.read_bytes()).digest() == digest
    print("UV05_NATIVE_PACK_ARCHIVE_PASS")


case = os.environ.get("UV_PACK_TEST", "native")
{"native": native_cases, "invalid": invalid_cases, "limits": limits_case, "archive": archive_case}[case]()
print("UV05_NATIVE_PACK_PASS", bpy.app.version_string, case, flush=True)
