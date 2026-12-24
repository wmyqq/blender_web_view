"""Native UV-02 regression probe; run in Blender with --factory-startup."""
import hashlib
import math
import os
from pathlib import Path
import sys
import tempfile

import bpy

ctx = bpy.context
ROOT = Path(__file__).resolve().parents[3]
MODULES = ROOT / "server" / "modules"
sys.dont_write_bytecode = True
sys.path[:0] = [str(MODULES / card) for card in ("uv-01", "uv-02")]
try:
    from uv_read import uv_metadata
    from uv_unwrap import (_native_solve, _plan_copyback, _select_ids, _selected_islands,
                           unwrap_selected_faces, uv_unwrap_block)
finally:
    del sys.path[:2]

MAP = "活动 UV"
OTHER = "Other UV"
LIMIT = 30_000


IS_53=bpy.app.version==(5,3,1)
SHARED_53={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}


def typed_bool(mesh,name,domain='CORNER'):
    flag=mesh.attributes.get(name)
    if flag is None:flag=mesh.attributes.new(name,'BOOLEAN',domain)
    assert (flag.name,flag.domain,flag.data_type)==(name,domain,'BOOLEAN')
    assert len(flag.data)==(len(mesh.loops)if domain=='CORNER'else len(mesh.polygons))
    return flag


def set_shared53(mesh,with_flags):
    for name in SHARED_53:
        if attr:=mesh.attributes.get(name):mesh.attributes.remove(attr)
    if with_flags:
        for name,domain in SHARED_53.items():
            flag=typed_bool(mesh,name,domain)
            ids=set(mesh.polygons[2].loop_indices)if domain=='CORNER'else {2}
            for i,row in enumerate(flag.data):row.value=i in ids


def shared_values(mesh):
    return tuple((name,a.domain,a.data_type,tuple(row.value for row in a.data))
                 for name in SHARED_53 if (a:=mesh.attributes.get(name)) is not None)

def make_mesh(name, *, maps=True, seam=False, selected_pin=False, with_flags=True):
    points = []
    for x, height, z in [(0, 1, 0), (1, 1.2, 0), (1.5, 1.4, 1), (2.4, .65, 1.7)]:
        points.extend(((x, 0, z), (x, height, z)))
    me = bpy.data.meshes.new(name)
    me.from_pydata(points, [], [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5)])
    ob = bpy.data.objects.new(name, me)
    ctx.scene.collection.objects.link(ob)
    me.materials.append(bpy.data.materials.get("UV material A") or bpy.data.materials.new("UV material A"))
    me.materials.append(bpy.data.materials.get("UV material B") or bpy.data.materials.new("UV material B"))
    me.polygons[0].material_index = 1
    me.polygons[1].use_smooth = True
    me.polygons[2].select = True
    me.vertices[7].select = True
    next(e for e in me.edges if set(e.vertices) == {2, 3}).use_seam = seam
    if maps:
        me.uv_layers.new(name=MAP)
        me.uv_layers.new(name=OTHER)
        me.uv_layers.active_index = 0
        me.uv_layers[1].active_render = True
        for k, uv_name in enumerate((MAP, OTHER)):
            for i in range(len(me.loops)):
                x = 10*k + 2*(i//4)
                vector = (x + (i%4 in (1, 2)) * .29, 2*k + (i%4 in (2, 3)) * .43)
                if k == 0 and selected_pin and i == 0:
                    vector = (.375, -.75)
                # Reacquire by name: creating the first flag storage can invalidate a layer reference.
                me.uv_layers[uv_name].uv[i].vector = vector
                if with_flags:
                    if IS_53:
                        typed_bool(me,'.pn.'+uv_name).data[i].value=i == 10 or (selected_pin and i == 0)
                    else:
                        me.uv_layers[uv_name].vertex_selection[i].value = i in (0, 8)
                        me.uv_layers[uv_name].edge_selection[i].value = i in (2, 9)
                        me.uv_layers[uv_name].pin[i].value = i == 10 or (selected_pin and i == 0)
        if IS_53:set_shared53(me,with_flags)
    me.update()
    ob.select_set(True)
    return ob


def uv(ob, map_name=MAP):
    return tuple(tuple(x.vector) for x in ob.data.uv_layers[map_name].uv)


def uv_flag_values(mesh, name):
    values = []
    for prefix in (".pn.", ".vs.", ".es."):
        flag = mesh.attributes.get(prefix + name)
        if flag is None:
            values.append(None)
        elif flag.data_type == "BOOLEAN" and flag.domain == "CORNER":
            values.append(tuple(value.value for value in flag.data))
        else:
            values.append((flag.domain, flag.data_type))
    return tuple(values)


def attr_schema(mesh):
    return tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)


def flags(ob):
    me = ob.data
    return (tuple((v.index, tuple(v.co), v.hide, v.select) for v in me.vertices),
            tuple((e.index, tuple(e.vertices), e.hide, e.select, e.use_seam) for e in me.edges),
            tuple((f.index, tuple(f.vertices), f.hide, f.select, f.use_smooth, f.material_index)
                  for f in me.polygons),
            tuple((u.name, u.active, u.active_render, u.active_clone,
                   uv_flag_values(me, u.name)) for u in me.uv_layers),
            attr_schema(me),
            tuple(m.name for m in me.materials),
            uv(ob, OTHER) if OTHER in me.uv_layers else (),
            ob.mode, ctx.active_object.name, ctx.mode, tuple(o.name for o in ctx.selected_objects),
            tuple(ctx.scene.tool_settings.mesh_select_mode),
            ctx.scene.tool_settings.use_uv_select_sync,
            shared_values(me)if IS_53 else ())


def footprint():
    return {kind: {x.name for x in getattr(bpy.data, kind)} for kind in ("objects", "meshes", "scenes")}


def run(ob, method="ANGLE_BASED", ids=None, name=MAP, solve=None):
    if ids is None:
        ids = [0, 1]
    return unwrap_selected_faces(
        ob, {"method": method, "mode": "f", "ids": ids, "uvMap": name}, LIMIT,
        uv_metadata=uv_metadata, solve=solve)


def same_except_active_coordinates(ob, before_uv, before_flags, before_ids, selected):
    assert flags(ob) == before_flags
    assert footprint() == before_ids
    new = uv(ob)
    assert all(before_uv[i] == item for i, item in enumerate(new) if i not in selected)
    return new


def rejects(ob, text, run_rejected):
    state_before = (uv(ob) if MAP in ob.data.uv_layers else (), flags(ob), footprint())
    try:
        run_rejected()
    except ValueError as error:
        assert text in str(error), (text, error)
    else:
        raise AssertionError("uv unfold accepted: " + text)
    assert (uv(ob) if MAP in ob.data.uv_layers else (), flags(ob), footprint()) == state_before


def split_distances(ob, result):
    uv_face = [{ob.data.loops[i].vertex_index: result[i] for i in ob.data.polygons[f].loop_indices}
               for f in (0, 1)]
    return tuple(math.dist(uv_face[0][i], uv_face[1][i]) for i in (2, 3))


def no_native_solve(*_):
    raise AssertionError("rejected conditions should not start a scratch solver")


def native_cases():
    ctx.scene.tool_settings.mesh_select_mode = (True, False, False)
    ctx.scene.tool_settings.use_uv_select_sync = False
    strips = [(method, seam, make_mesh("Strip " + method + str(seam), seam=seam))
              for method in ("ANGLE_BASED", "CONFORMAL") for seam in (False, True)]
    pinned = make_mesh("Pinned", selected_pin=True)
    alias_mesh = pinned.data.copy()
    alias = bpy.data.objects.new("Different Mesh ID with shared CustomData", alias_mesh)
    ctx.scene.collection.objects.link(alias)
    assert alias.data != pinned.data and alias.data.users == pinned.data.users == 1
    all_pin = make_mesh("All pinned")
    for i in range(4):
        if IS_53:
            typed_bool(all_pin.data,'.pn.'+MAP).data[i].value=True
        else:
            all_pin.data.uv_layers.active.pin[i].value = True
    for method, seam, ob in strips:
        if IS_53:
            assert len(shared_values(ob.data))==3
            assert all(any(row[3])for row in shared_values(ob.data))
        before = uv(ob), flags(ob), footprint()
        result = run(ob, method)
        assert result == {"uvMap": MAP, "method": method, "selectedFaces": 2, "changedLoops": 8}, result
        final = same_except_active_coordinates(ob, *before, set(range(8)))
        distances = split_distances(ob, final)
        assert (max(distances) > .05 if seam else max(distances) <= 1e-6), distances
        print("NATIVE_UV", method, "seam", seam, distances)

    ob = pinned
    alias_before = uv(alias), flags(alias)
    before = uv(ob), flags(ob), footprint()
    raw = []

    def capture_native(context, scene, probe, faces, method):
        _native_solve(context, scene, probe, faces, method)
        raw.extend(uv(probe))

    result = run(ob, "CONFORMAL", [0], solve=capture_native)
    assert 0 < result["changedLoops"] <= 3, result
    after = same_except_active_coordinates(ob, *before, {1, 2, 3})
    assert after[0] == before[0][0] and (uv(alias), flags(alias)) == alias_before
    assert after[1:4] == tuple(raw[1:4])
    print("NATIVE_UV_SELECTED_PIN_AND_DISTINCT_MESH_ISOLATION", "native", raw[0], "retained", after[0])

    # All selected corners pinned and already have nondegenerate UVs: native result is a no-op.
    rejects(all_pin, "未变化", lambda: run(all_pin, ids=[0]))


def invalid_cases():
    ob = make_mesh("Invalid input")
    for ids in ([], [True], [0, 0], [0.0], [-1], [3]):
        rejects(ob, "2000", lambda: run(ob, ids=ids, solve=no_native_solve))
    rejects(ob, "活动 UV", lambda: run(ob, name=OTHER, solve=no_native_solve))
    hidden = make_mesh("Hidden input")
    hidden.data.polygons[2].hide = True
    rejects(hidden, "隐藏", lambda: run(hidden, ids=[0, 1], solve=no_native_solve))
    assert "隐藏" in uv_unwrap_block(hidden, LIMIT, uv_metadata=uv_metadata)
    no_map = make_mesh("Missing UV", maps=False)
    rejects(no_map, "没有 UV", lambda: run(no_map, solve=no_native_solve))
    ob.modifiers.new("Disabled mirror still outside scope", "MIRROR").show_viewport = False
    rejects(ob, "无修改器", lambda: run(ob, solve=no_native_solve))

    pinned = make_mesh("Fault injection", selected_pin=True)
    alias = bpy.data.objects.new("Fault injection alias with different mesh ID", pinned.data.copy())
    ctx.scene.collection.objects.link(alias)
    assert alias.data != pinned.data and alias.data.users == pinned.data.users == 1
    alias_before = uv(alias), flags(alias)

    def change_unselected(_, __, probe, ___, ____):
        probe.data.uv_layers.active.uv[8].vector = (.8, .2)

    def change_pin(_, __, probe, ___, ____):
        probe.data.uv_layers.active.uv[0].vector = (.8, .2)

    def change_material(_, __, probe, ___, ____):
        probe.data.polygons[0].material_index = 0

    def change_to_zero_area(_, __, probe, ___, ____):
        pinned_uv = tuple(probe.data.uv_layers.active.uv[0].vector)
        for i in range(1, 4):
            probe.data.uv_layers.active.uv[i].vector = pinned_uv

    def round_pin_one_ulp(_, __, probe, ___, ____):
        probe.data.uv_layers.active.uv[0].vector = (0.3750000298023224, -.75)

    def round_pin_two_ulp(_, __, probe, ___, ____):
        probe.data.uv_layers.active.uv[0].vector = (0.3750000596046448, -.75)

    rejects(pinned, "未变化", lambda: run(pinned, solve=lambda *_: None))
    rejects(pinned, "未选", lambda: run(pinned, solve=change_unselected))
    rejects(pinned, "固定", lambda: run(pinned, solve=change_pin))
    rejects(pinned, "原始网格", lambda: run(pinned, solve=change_material))
    rejects(pinned, "退化", lambda: run(pinned, ids=[0], solve=change_to_zero_area))
    rejects(pinned, "未变化", lambda: run(pinned, ids=[0], solve=round_pin_one_ulp))
    rejects(pinned, "固定", lambda: run(pinned, ids=[0], solve=round_pin_two_ulp))
    assert (uv(alias), flags(alias)) == alias_before
    retained, changes = _plan_copyback(((-0.0, 0.0),), ((0.0, -0.0),), {0}, (True,))
    assert not changes and math.copysign(1.0, retained[0][0]) == -1



def multi_island_cases():
    two_islands = make_mesh("Partial native result, two islands", seam=True)
    one_island = make_mesh("Same partial result, only one island", seam=False)

    def solve_only_face_zero(_, __, probe, ___, ____):
        attr = probe.data.attributes[MAP]
        attr.data[1].vector = (.42, .07)

    # Both faces' existing UVs have positive area; unmoved face 1 simulates one
    # solver island quietly failing despite a successful result on the other.
    rejects(two_islands, "部分所选 UV 岛没有变化",
            lambda: run(two_islands, ids=[1, 0], solve=solve_only_face_zero))
    before = uv(one_island), flags(one_island), footprint()
    # Same fixture with no mesh seam: disagreeing input UV corners alone must
    # NOT split native geometry into distinct preflight islands.
    result = run(one_island, ids=[1, 0], solve=solve_only_face_zero)
    assert result["selectedFaces"] == 2 and result["changedLoops"] == 1
    after = same_except_active_coordinates(one_island, *before, {1})
    assert after[1] != before[0][1]

    nonmanifold = bpy.data.meshes.new("Two selected faces at a three-face edge")
    nonmanifold.from_pydata([(0, 0, 0), (1, 0, 0), (.5, 1, 0), (.5, -1, 0), (.5, 0, 1)],
                            [], [(0, 1, 2), (1, 0, 3), (0, 1, 4)])
    faces, selected, loops_by_face = _select_ids(nonmanifold, [1, 0])
    islands = _selected_islands(nonmanifold, faces, loops_by_face)
    assert faces == (0, 1) and len(selected) == 6 and list(map(len, islands)) == [3, 3]
    bpy.data.meshes.remove(nonmanifold)
    print("NATIVE_UV_MULTI_ISLAND_ATOMIC_PASS")


def flag_schema_cases():
    ob = make_mesh("Flag-free active layer", with_flags=False)
    alias = bpy.data.objects.new("Flag-free distinct Mesh ID alias", ob.data.copy())
    ctx.scene.collection.objects.link(alias)
    assert ob.data != alias.data and ob.data.users == alias.data.users == 1
    assert uv_flag_values(ob.data, MAP) == (None, None, None)
    assert uv_flag_values(ob.data, OTHER) == (None, None, None)
    if IS_53:assert not shared_values(ob.data) and not shared_values(alias.data)
    alias_before = uv(alias), flags(alias)
    before = uv(ob), flags(ob), footprint()
    assert run(ob)["changedLoops"] == 8
    assert same_except_active_coordinates(ob, *before, set(range(8))) != before[0]
    assert (uv(alias), flags(alias)) == alias_before

    rejects(ob, "未变化", lambda: run(ob, solve=lambda *_: None))

    def change_unselected(_, __, probe, ___, ____):
        probe.data.attributes[MAP].data[8].vector = (0.21, 0.37)

    rejects(ob, "未选", lambda: run(ob, solve=change_unselected))
    assert (uv(alias), flags(alias)) == alias_before
    assert uv_flag_values(ob.data, MAP) == (None, None, None)
    assert uv_flag_values(ob.data, OTHER) == (None, None, None)

    long_name = "组" * 21  # 63 UTF8 bytes, 67 with the native four-byte flag prefix.
    long = make_mesh("UTF8 UV flags", with_flags=False)
    other_long = "组" * 20 + "另"
    long.data.uv_layers[MAP].name = long_name
    long.data.uv_layers[OTHER].name = other_long
    mark = long.data.attributes.new(name=".pn." + long_name, type="BOOLEAN", domain="CORNER")
    assert mark.name == ".pn." + long_name and len(mark.name.encode("utf-8")) == 67
    mark.data[0].value = True
    other_mark = long.data.attributes.new(name=".pn." + other_long, type="BOOLEAN", domain="CORNER")
    assert other_mark.name != ".pn." + long_name and len(other_mark.name.encode("utf-8")) == 67
    other_mark.data[1].value = True
    other_before = uv(long, other_long)
    original_pin = uv(long, long_name)[0]
    long_before = flags(long)
    assert run(long, method="CONFORMAL", ids=[0], name=long_name)["changedLoops"] <= 3
    assert uv(long, long_name)[0] == original_pin and flags(long) == long_before
    assert uv(long, other_long) == other_before
    imported_long = make_mesh("Imported 64-byte UV map outside safe flag namespace", with_flags=False)
    imported_long.data.uv_layers.new(name="x" * 64, do_init=False)
    rejects(imported_long, "UV 图层名称无效", lambda: run(imported_long, solve=no_native_solve))

    inactive = make_mesh("Flags collide on an inactive map", with_flags=False)
    inactive.data.attributes.new(name=".es." + OTHER, type="FLOAT", domain="CORNER")
    rejects(inactive, "名称冲突", lambda: run(inactive, solve=no_native_solve))
    collision = make_mesh("Flag naming collision", with_flags=False)
    # Another original FLOAT2 corner layer occupies the active map's would-be pin name.
    collision.data.uv_layers.new(name=".pn." + MAP, do_init=False)
    rejects(collision, "名称冲突", lambda: run(collision, solve=no_native_solve))
    assert uv_unwrap_block(collision, LIMIT, uv_metadata=uv_metadata) is not None
    collision2 = make_mesh("Malformed vertex UV select domain", with_flags=False)
    collision2.data.attributes.new(name=".vs." + MAP, type="BOOLEAN", domain="POINT")
    rejects(collision2, "域无效", lambda: run(collision2, solve=no_native_solve))
    print("NATIVE_UV_FLAG_SCHEMA_PASS")


def collection_selection_cases():
    context = bpy.context
    root = context.scene.collection
    parent = bpy.data.collections.new("UV02 nonselectable parent")
    root.children.link(parent)
    child = bpy.data.collections.new("UV02 nested child")
    parent.children.link(child)
    direct = make_mesh("Direct restricted UV target")
    nested = make_mesh("Nested restricted UV target")
    available = make_mesh("Nested but independently selectable UV target")
    for ob, collection in ((direct, parent), (nested, child), (available, child)):
        collection.objects.link(ob)
        if ob != available:
            root.objects.unlink(ob)
    parent.hide_select = True
    context.view_layer.update()
    assert available in context.selectable_objects
    for ob in (direct, nested):
        assert ob.visible_get() and not ob.hide_select and ob not in context.selectable_objects
        assert "不可选" in uv_unwrap_block(ob, LIMIT, uv_metadata=uv_metadata)
        rejects(ob, "不可选", lambda: run(ob, solve=no_native_solve))
    old = uv(available), flags(available), footprint()
    result = run(available)
    assert result["changedLoops"] == 8
    same_except_active_coordinates(available, *old, set(range(8)))
    print("NATIVE_UV02_COLLECTION_SELECTION_PASS")


def archive_case():
    ob = make_mesh("Flag-free archive candidate", with_flags=False)
    original = uv(ob), flags(ob)
    # Validate native before/after archive payloads; actual worker undo remains an HTTP concern.
    with tempfile.TemporaryDirectory(prefix="uv02-native-") as directory:
        pre = Path(directory) / "pre.blend"
        post = Path(directory) / "post.blend"
        obj_name = ob.name
        assert bpy.ops.wm.save_as_mainfile(filepath=str(pre), copy=True) == {"FINISHED"}
        sha = hashlib.sha256(pre.read_bytes()).digest()
        run(ob, "CONFORMAL", [0])
        changed = uv(ob), flags(ob)
        assert original[0] != changed[0] and original[1] == changed[1]
        assert bpy.ops.wm.save_as_mainfile(filepath=str(post), copy=True) == {"FINISHED"}
        for archive, expected in ((post, changed), (pre, original)):
            assert bpy.ops.wm.open_mainfile(filepath=str(archive), load_ui=False, use_scripts=False) == {"FINISHED"}
            restored = bpy.data.objects[obj_name]
            assert uv(restored) == expected[0] and flags(restored) == expected[1]
        assert hashlib.sha256(pre.read_bytes()).digest() == sha
    print("NATIVE_UV_ARCHIVE_PASS")


case = os.environ.get("UV_UNWRAP_TEST", "native")
{"native": native_cases, "invalid": invalid_cases,
 "islands": multi_island_cases, "flags": flag_schema_cases,
 "selection": collection_selection_cases, "archive": archive_case}[case]()
print("UV02_NATIVE_PASS", bpy.app.version_string, case, flush=True)
