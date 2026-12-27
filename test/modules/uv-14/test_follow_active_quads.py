"""Direct Blender 4.3.2 regression for UV-14.

blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-14/test_follow_active_quads.py
"""
import pathlib
import sys
import tempfile

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server" / "modules" / name) for name in ("uv-01", "uv-02", "uv-14")]
from uv_read import uv_metadata
import uv_unwrap as uv_tools
from follow_active_quads import follow_active_quads, follow_active_quads_block, EDGE_LENGTH_MODES

LIMIT = 30_000
TOOLS = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)


def make_mesh(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh.uv_layers.new(name="原生 UV")
    mesh.uv_layers.new(name="保留 UV")
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_render = True
    mesh.uv_layers[1].active_clone = True
    for li, layer in enumerate(mesh.uv_layers):
        for i, corner in enumerate(layer.uv):
            corner.vector = (i * .17 + li * 4.0, 2.0 - i % 7 * .13 - li * .19)
        layer.pin[4].value = True
        layer.vertex_selection[1].value = True
        layer.edge_selection[2].value = True
        # Only one selected UV corner per layer: 3D View selection semantics
        # must propagate even when UV Editor flags by themselves select no face.
    for i, coords in enumerate(((.1, .2), (.9, .3), (.8, .75), (.05, .65))):
        mesh.uv_layers.active.uv[i].vector = coords
    attr = mesh.attributes.new("保留点属性", "INT", "POINT")
    for i, v in enumerate(attr.data):
        v.value = i * 5
    mesh.attributes.active = attr
    mesh.update()
    return obj


def fixture(name):
    # Top row is an asymmetric strip; lower unselected quads affect LENGTH_AVERAGE
    # edge loop averages without being copied back. Face 3 is seam-separated.
    vertices = [(0, 0, 0), (1, .05, 0), (3.1, .2, .18), (4.3, 0, .2), (6, .4, .3),
                (0, 1, 0), (1.22, .9, .06), (2.43, 1.38, .28), (4.95, 1.2, .45), (6, 1.8, .7),
                (-.1, 2.3, .1), (2.7, 2.1, 0), (4.3, 3.5, .1), (5.02, 3.7, .8), (6.8, 4.1, .9),
                (7, 0, 0), (8, 0, 0), (8, 1, 0), (7, 1, 0),
                (9, 0, 0), (10, 0, 0), (10, 1, 0),
                (11, 0, 0), (13, 0, 0), (13, 1, 0), (12.4, .45, 0), (11, 1, 0)]
    faces = [(j, j + 1, j + 6, j + 5) for j in (*range(4), *range(5, 9))]
    faces += [(15, 16, 17, 18), (19, 20, 21), (22, 23, 24, 25, 26)]
    obj = make_mesh(name, vertices, faces)
    mesh = obj.data
    next(e for e in mesh.edges if set(e.vertices) == {3, 8}).use_seam = True
    mesh.polygons[6].hide = True
    mesh.polygons[2].use_smooth = True
    mesh.polygons[1].select = True
    obj.location = (1, -.5, 2)
    obj.rotation_euler = (.3, .1, -.4)
    obj.scale = (1.1, .71, 2.6)
    obj.modifiers.new("保留镜像", "MIRROR")
    obj.shape_key_add(name="Basis")
    other = obj.shape_key_add(name="保留形态")
    other.data[2].co.z += .41
    obj.active_shape_key_index = 1
    mat = bpy.data.materials.get("保留材质") or bpy.data.materials.new("保留材质")
    mesh.materials.append(mat)
    obj.material_slots[0].link = "OBJECT"
    obj.material_slots[0].material = mat
    bpy.context.view_layer.update()
    return obj


def scene_state():
    c = bpy.context
    return (tuple(sorted(bpy.data.objects.keys())), tuple(sorted(bpy.data.meshes.keys())),
            tuple(sorted(bpy.data.scenes.keys())), tuple(sorted(bpy.data.shape_keys.keys())),
            c.scene.name, c.object.name, c.mode, tuple(sorted(o.name for o in c.selected_objects)),
            tuple(c.scene.tool_settings.mesh_select_mode), c.scene.tool_settings.use_uv_select_sync)


def invariant(obj):
    m = obj.data
    return (uv_tools._signature(m), uv_tools._attribute_schema(m),
            tuple(tuple(None if a is None else tuple(f.value for f in a.data)
                        for a in uv_tools._flag_attributes(m, u.name)) for u in m.uv_layers),
            tuple((x.hide, x.select) for seq in (m.vertices, m.edges, m.polygons) for x in seq),
            m.attributes.active.name if m.attributes.active else None,
            tuple(x.value for x in m.attributes["保留点属性"].data) if m.attributes.get("保留点属性") else (),
            tuple(tuple(x) for x in obj.matrix_world), tuple((x.type, x.name) for x in obj.modifiers),
            tuple((s.link, s.material.name if s.material else None) for s in obj.material_slots),
            tuple((k.name, tuple(tuple(v.co) for v in k.data))
                  for k in m.shape_keys.key_blocks) if m.shape_keys else (),
            obj.active_shape_key_index,
            tuple((u.name, uv_tools._coordinates(u)) for u in m.uv_layers if not u.active))


def uv(obj):
    return uv_tools._coordinates(obj.data.uv_layers.active)


def command(obj, ids, active, method="LENGTH_AVERAGE", **options):
    data = {"mode": "f", "ids": ids, "uvMap": obj.data.uv_layers.active.name,
            "activeFace": active, "edgeLengthMode": method}
    data.update(options)
    return data


def act(obj, data, preview=False):
    return follow_active_quads(obj, data, LIMIT, preview=preview, **TOOLS)


def expect_reject(obj, data):
    before = uv(obj), invariant(obj), scene_state()
    try:
        act(obj, data)
    except ValueError:
        pass
    else:
        raise AssertionError(f"Invalid payload accepted: {data!r}")
    assert before == (uv(obj), invariant(obj), scene_state()), "Rejected write modified source"


def check():
    bystander = bpy.data.objects["Cube"]
    assert bystander.select_get()
    bystander_before = uv(bystander), invariant(bystander)
    obj = fixture("UV14 Strip")
    assert follow_active_quads_block(obj, LIMIT, **TOOLS) is None
    ids = [10, 3, 2, 8, 0, 1, 9]
    data = command(obj, ids, 0)
    invalid = [
        {"ids": []}, {"ids": [0, 0]}, {"ids": [False, 1]}, {"ids": [0, -1]}, {"ids": [0, 15]},
        {"ids": [0, 6]}, {"ids": None}, {"ids": "0,1"}, {"activeFace": True}, {"activeFace": 0.0},
        {"activeFace": None}, {"activeFace": 5}, {"activeFace": 9}, {"activeFace": 10},
        {"edgeLengthMode": "DEFAULT"}, {"edgeLengthMode": []}, {"mode": "e"}, {"uvMap": "保留 UV"},
        {"uvMap": None}, {"extra": 0},
    ]
    for overrides in invalid:
        expect_reject(obj, {**data, **overrides})
    expect_reject(obj, {k: v for k, v in data.items() if k != "activeFace"})
    print("PASS 21 malformed/stale/hidden/no-active/tris/ngon seed requests no write")

    before, inv, scene = uv(obj), invariant(obj), scene_state()
    m = obj.data
    writable = {i for face in (1, 2) for i in m.polygons[face].loop_indices}
    selected = {i for face in ids for i in m.polygons[face].loop_indices}
    results = {}
    for mode in EDGE_LENGTH_MODES:
        r = act(obj, {**data, "edgeLengthMode": mode}, preview=True)
        assert r["preview"] and r["activeFace"] == 0 and r["selectedFaces"] == len(ids)
        assert set(row["id"] for row in r["coordinates"]) == selected
        after = {row["id"]: tuple(row["uv"]) for row in r["coordinates"]}
        assert all(after[i] == before[i] for i in selected - writable)
        assert r["changedLoops"] == len(writable) and all(after[i] != before[i] for i in writable)
        assert (uv(obj), invariant(obj), scene_state()) == (before, inv, scene)
        results[mode] = tuple(after[i] for i in sorted(writable))
    assert len(set(results.values())) == 3, "Three native settings must differ on the asymmetric grid"

    flipped = act(obj, {**data, "activeFace": 2}, preview=True)
    assert flipped["activeFace"] == 2
    changed_ids = {r["id"] for r in flipped["coordinates"] if tuple(r["uv"]) != before[r["id"]]}
    assert changed_ids == {i for f in (0, 1) for i in m.polygons[f].loop_indices}
    # The seed-only, disconnected, and fully seam blocked selections are native no-ops.
    for choice in ([0], [0, 8], [2, 3], [0, 9, 10]):
        noop = act(obj, command(obj, list(choice), choice[0]))
        assert noop["changedLoops"] == 0 and (uv(obj), invariant(obj), scene_state()) == (before, inv, scene)
    print("PASS three native edge lengths, explicit seed flip, seam/disconnected/triangle/ngon untouched, no-ops")
    applied = act(obj, data)
    after = uv(obj)
    assert applied["changedLoops"] == len(writable) and not applied["preview"]
    assert all(after[i] == before[i] for i in range(len(before)) if i not in writable)
    assert tuple(after[i] for i in sorted(writable)) == results["LENGTH_AVERAGE"]
    assert after[4] != before[4] and uv_tools._pins(m, m.uv_layers.active.name)[4]
    assert (invariant(obj), scene_state(), (uv(bystander), invariant(bystander))) == (inv, scene, bystander_before)
    assert act(obj, data)["changedLoops"] == 0 and uv(obj) == after
    print("PASS selected corner apply/idempotence, UV pin markers and bystander unchanged, no scratch leaks")

    with tempfile.TemporaryDirectory() as folder:
        path = str(pathlib.Path(folder) / "follow.blend")
        bpy.ops.wm.save_as_mainfile(filepath=path)
        bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False)
        ob = bpy.data.objects["UV14 Strip"]
        assert uv(ob) == after and invariant(ob) == inv
    print("PASS real native .blend save/reopen of primary and other data")


def check_large():
    n = 46
    vertices = [(j / 7.0, i / 11.0, 0) for i in range(n + 1) for j in range(n + 1)]
    faces = [(a, a + 1, a + n + 2, a + n + 1) for a in
             (i * (n + 1) + j for i in range(n) for j in range(n))]
    obj = make_mesh("UV14 Large", vertices, faces)
    before = uv(obj), invariant(obj), scene_state()
    r = act(obj, command(obj, list(range(2069)), 0), preview=True)
    assert r["selectedFaces"] == 2069 and len(r["coordinates"]) == 8276
    assert r["changedLoops"] > 0 and (uv(obj), invariant(obj), scene_state()) == before
    print("PASS 2,069 faces / 8,276 corners without fixed 2K face restriction")


check()
check_large()
print("UV-14 backend regression: PASS")
