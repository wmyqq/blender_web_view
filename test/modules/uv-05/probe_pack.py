"""Standalone Blender 4.3.2 UV Pack Islands native behavior probe."""
import math
import os
import time

import bmesh
import bpy

MAIN = " 活动图 "
OTHER = " Render 补充 "
KNOWN = ("rotate", "rotate_method", "scale", "merge_overlap", "margin_method", "margin",
         "pin", "pin_method", "shape_method", "udim_source")
DEFAULTS = dict(rotate=False, rotate_method="ANY", scale=True, merge_overlap=False,
                margin_method="FRACTION", margin=.02, pin=False, pin_method="LOCKED",
                shape_method="AABB", udim_source="ACTIVE_UDIM")


def rectangle(width, height, angle, x, y):
    sn, cs = math.sin(angle), math.cos(angle)
    return tuple((x + u*cs-v*sn, y + u*sn+v*cs)
                 for u, v in ((0, 0), (width, 0), (width, height), (0, height)))


def fixture(name, uv, *, connected=False, seam=False, pins=()):
    me = bpy.data.meshes.new(name)
    if connected:
        coords = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
                  (2, 0, 0), (2, 1, 0)]
        faces = [(0, 1, 2, 3), (1, 4, 5, 2)]
    else:
        coords = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
                  (2, 0, 0), (3, 0, 0), (3, 1, 0), (2, 1, 0)]
        faces = [(0, 1, 2, 3), (4, 5, 6, 7)]
    me.from_pydata(coords, [], faces)
    if connected:
        edge = next(e for e in me.edges if set(e.vertices) == {1, 2})
        edge.use_seam = seam
    me.uv_layers.new(name=MAIN, do_init=False)
    me.uv_layers.new(name=OTHER, do_init=False)
    for i, p in enumerate(uv):
        me.attributes[MAIN].data[i].vector = p
        me.attributes[OTHER].data[i].vector = (i*.25 + 8, i*.125 - 6)
    me.uv_layers.active_index = 0
    me.uv_layers[OTHER].active_render = True
    me.uv_layers[OTHER].active_clone = True
    if pins:
        a = me.attributes.new(name=".pn." + MAIN, type="BOOLEAN", domain="CORNER")
        for i in pins:
            a.data[i].value = True
    me.attributes.new(name=".vs." + MAIN, type="BOOLEAN", domain="CORNER").data[6].value = True
    me.attributes.new(name=".es." + OTHER, type="BOOLEAN", domain="CORNER").data[1].value = True
    return me


def data(me, name=MAIN):
    return tuple(tuple(item.vector) for item in me.uv_layers[name].uv)


def attrs(me):
    return tuple((a.name, a.domain, a.data_type,
                  tuple(bool(v.value) for v in a.data) if a.data_type == "BOOLEAN" else ())
                 for a in me.attributes)


def source_state(me):
    return (data(me), data(me, OTHER), attrs(me),
            tuple((u.name, u.active, u.active_render, u.active_clone) for u in me.uv_layers),
            tuple((v.index, tuple(v.co), v.select, v.hide) for v in me.vertices),
            tuple((tuple(e.vertices), e.use_seam, e.select, e.hide) for e in me.edges),
            tuple((tuple(f.vertices), f.material_index, f.select, f.hide) for f in me.polygons))


def pack(me, *, timing=False, **kwargs):
    kw = DEFAULTS | kwargs
    roots = tuple(len(getattr(bpy.data, k)) for k in ("objects", "meshes", "scenes"))
    before = source_state(me)
    ctx = bpy.context
    root = (ctx.scene.name, ctx.active_object.name if ctx.active_object else None,
            ctx.mode, tuple(o.name for o in ctx.selected_objects))
    sc = bpy.data.scenes.new("Draft UV pack scratch")
    copy = me.copy()
    # Generic CORNER/FLOAT2 setter detaches implicit CustomData from the source.
    copy.attributes[MAIN].data[0].vector = before[0][0]
    probe = bpy.data.objects.new("Draft UV pack scratch", copy)
    sc.collection.objects.link(probe)
    sc.tool_settings.mesh_select_mode = (False, False, True)
    sc.tool_settings.use_uv_select_sync = True
    vm = sc.view_layers[0]
    vm.objects.active = probe
    probe.select_set(True, view_layer=vm)
    try:
        with ctx.temp_override(scene=sc, view_layer=vm, active_object=probe, object=probe):
            assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
            try:
                bm = bmesh.from_edit_mesh(copy)
                for seq in (bm.faces, bm.edges, bm.verts):
                    for elem in seq:
                        elem.select = False
                for face in bm.faces:
                    face.select_set(True)
                bm.select_flush_mode()
                bmesh.update_edit_mesh(copy, loop_triangles=False, destructive=False)
                with ctx.temp_override(edit_object=probe):
                    assert bpy.ops.uv.pack_islands.poll()
                    started = time.perf_counter()
                    result = bpy.ops.uv.pack_islands(**kw)
                    if timing:
                        print("NATIVE_PACK_SECONDS", time.perf_counter() - started, flush=True)
            finally:
                assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
        assert data(copy, OTHER) == before[1]
        assert tuple((l.vertex_index, l.edge_index) for l in copy.loops) == tuple(
            (l.vertex_index, l.edge_index) for l in me.loops)
        return result, data(copy)
    finally:
        bpy.data.objects.remove(probe, do_unlink=True)
        bpy.data.meshes.remove(copy)
        bpy.data.scenes.remove(sc)
        assert roots == tuple(len(getattr(bpy.data, k)) for k in ("objects", "meshes", "scenes"))
        assert root == (ctx.scene.name, ctx.active_object.name if ctx.active_object else None,
                        ctx.mode, tuple(o.name for o in ctx.selected_objects))
        assert before == source_state(me)


def bbox(points):
    return (min(u for u, _ in points), min(v for _, v in points),
            max(u for u, _ in points), max(v for _, v in points))


def compact(points):
    return tuple(round(f, 7) for f in bbox(points))


def angle(face):
    return math.degrees(math.atan2(face[1][1] - face[0][1], face[1][0] - face[0][0]))


def displacement(a, b):
    return max(math.dist(old, new) for old, new in zip(a, b))


def settings():
    original = rectangle(.39, .13, math.radians(31), 3.34, 2.35) + rectangle(.18, .32, 0, 3.58, 2.31)
    me = fixture("Native pack positive outside", original)
    close = fixture("Native pack negative outside", [(u - 7, v - 5) for u, v in original])
    base = data(me)
    all_settings = {}
    for source in ("ACTIVE_UDIM", "CLOSEST_UDIM", "ORIGINAL_AABB"):
        for target in (me, close):
            status, packed = pack(target, udim_source=source)
            print("DEST", source, target.name, status, compact(packed))
            all_settings[(source, target.name)] = packed

    for rotate, method, scale, margin in ((False, "ANY", True, .02), (False, "ANY", True, .10),
                                          (True, "ANY", True, .02), (True, "AXIS_ALIGNED_X", True, .02),
                                          (False, "ANY", False, .02)):
        status, result = pack(me, rotate=rotate, rotate_method=method, scale=scale, margin=margin)
        lengths = [round(math.dist(face[0], face[1]), 7) for face in (result[:4], result[4:])]
        print("OPTIONS", rotate, method, scale, margin, status, compact(result),
              "angle", round(angle(result[:4]), 5), "lengths", lengths)

    big = fixture("Native pack oversize no scale", rectangle(1.4, .72, 0, 0, 0)
                  + rectangle(1.22, .52, 0, 2.2, 1))
    print("OVERSIZE_NO_SCALE", [(s, compact(x)) for s, x in [pack(big, scale=False)]])
    first = all_settings[("ACTIVE_UDIM", me.name)]
    second_source = fixture("Pack native repeat", first)
    status, second = pack(second_source)
    print("REPEAT", status, "changed", sum(a != b for a, b in zip(first, second)),
          "max_delta", displacement(first, second), "start", compact(first), "end", compact(second))
    assert base == data(me)


def pins_and_degenerate():
    uv = rectangle(.21, .18, .1, .223, .231) + rectangle(.35, .18, 0, .53, .60)
    pinned = fixture("Native pinned island", uv, pins=(0,))
    start = data(pinned)
    for constrain, method in ((False, "LOCKED"), (True, "LOCKED"), (True, "ROTATION_SCALE"),
                              (True, "SCALE"), (True, "ROTATION")):
        status, result = pack(pinned, pin=constrain, pin_method=method, rotate=True)
        print("PIN", constrain, method, status, "bbox", compact(result), "pin", start[0], result[0],
              "whole_island_exact", start[:4] == result[:4], "free_delta", displacement(start[4:], result[4:]))
    pinned_outside = fixture("Native pinned island outside tile", [(u+3,v+2) for u,v in uv], pins=(0,))
    status, result = pack(pinned_outside, pin=True, pin_method="LOCKED")
    print("PIN_OUTSIDE", status, compact(result), "locked_exact", data(pinned_outside)[:4] == result[:4])
    for name, coords in (("all collapsed", [(0, 0)]*8),
                         ("mixed collapsed", [(0, 0)]*4 + list(uv[4:]))):
        obj = fixture(name, coords)
        status, result = pack(obj)
        print("DEGENERATE", name, status, result, "all_finite", all(math.isfinite(v) for p in result for v in p))


def island_topology():
    face_a = ((.03, .05), (.31, .05), (.31, .29), (.03, .29))
    face_b_joined = ((.31, .05), (.69, .05), (.69, .29), (.31, .29))
    face_b_split = ((.42, .28), (.8, .28), (.8, .52), (.42, .52))
    for tag, seam, uv in (("continuous reseam off", False, face_b_joined),
                          ("continuous seam on", True, face_b_joined),
                          ("split no seam", False, face_b_split),
                          ("split seam on", True, face_b_split)):
        me = fixture(tag, face_a + uv, connected=True, seam=seam)
        status, result = pack(me)
        distances = (math.dist(result[1], result[4]), math.dist(result[2], result[7]))
        print("TOPOLOGY", tag, status, compact(result[:4]), compact(result[4:]), "shared", distances)
    for merge in (False, True):
        me = fixture("Disconnected overlap" + str(merge), face_a + face_a)
        status, result = pack(me, merge_overlap=merge)
        print("OVERLAP", merge, status, "exact_stick", result[:4] == result[4:],
              compact(result[:4]), compact(result[4:]))


if __name__ == "__main__":
    case = os.environ.get("UV_PACK_PROBE", "settings")
    {"settings": settings, "pins": pins_and_degenerate, "islands": island_topology}[case]()
    print("UV05_NATIVE_PACK_PROBE_PASS", bpy.app.version_string, case, flush=True)
