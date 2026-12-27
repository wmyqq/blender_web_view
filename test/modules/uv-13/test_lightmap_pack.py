"""Direct Blender 4.3.2 regression for the UV-13 backend leaf.

blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-13/test_lightmap_pack.py
"""
import contextlib
import io
import pathlib
import sys
import tempfile

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server" / "modules" / name) for name in ("uv-01", "uv-02", "uv-13")]
from uv_read import uv_metadata
import uv_unwrap as uv_tools
from lightmap_pack import lightmap_pack, lightmap_pack_block

LIMIT = 30_000
TOOLS = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)


def make_mesh(name, vertices, faces, all_attrs=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh.uv_layers.new(name="原生 UV")
    if all_attrs:
        mesh.uv_layers.new(name="保持 UV")
        mesh.uv_layers.new(name="UVMap")
    mesh.uv_layers.active_index = 0
    for li, layer in enumerate(mesh.uv_layers):
        for i, corner in enumerate(layer.uv):
            corner.vector = (-.2 + i % 11 * .07 + li * .09, 1.3 - (i + li) % 7 * .17)
        if all_attrs:
            layer.pin[(li + 1) % len(mesh.loops)].value = True
            layer.vertex_selection[-1].value = True
            layer.edge_selection[0].value = True
    if all_attrs:
        mesh.uv_layers[1].active_render = True
        mesh.uv_layers[2].active_clone = True
        fixture_attr = mesh.attributes.new("Retained attribute", "INT", "POINT")
        for i, v in enumerate(fixture_attr.data):
            v.value = i * 7
        mesh.attributes.active = fixture_attr
    mesh.update()
    return obj


def payload(obj, ids, **overrides):
    req = dict(mode="f", ids=ids, uvMap=obj.data.uv_layers.active.name, context="SEL_FACES",
               packInOne=True, newUvMap=False, quality=12, margin=.1)
    req.update(overrides)
    return req


def act(obj, req, preview=False):
    with contextlib.redirect_stdout(io.StringIO()):
        return lightmap_pack(obj, req, LIMIT, preview=preview, **TOOLS)


def layers(obj):
    return tuple((layer.name, uv_tools._coordinates(layer), layer.active,
                  layer.active_render, layer.active_clone) for layer in obj.data.uv_layers)


def source_state(obj, *, omit_uv_layer=None):
    m = obj.data
    flags = tuple(tuple(None if a is None else tuple(x.value for x in a.data)
                        for a in uv_tools._flag_attributes(m, l.name))
                  for l in m.uv_layers if l.name != omit_uv_layer)
    return (uv_tools._signature(m)[:-1], tuple(a for a in uv_tools._attribute_schema(m) if a[0] != omit_uv_layer),
            tuple((p.hide, p.select) for p in m.polygons),
            tuple((e.hide, e.select, e.use_seam) for e in m.edges),
            tuple((v.hide, v.select) for v in m.vertices),
            flags, m.attributes.active.name if m.attributes.active else None,
            tuple(m.attributes["Retained attribute"].data[i].value for i in range(len(m.vertices)))
            if m.attributes.get("Retained attribute") else (),
            tuple(tuple(x) for x in obj.matrix_world), tuple((x.type, x.name) for x in obj.modifiers),
            tuple((s.link, s.material.name if s.material else None) for s in obj.material_slots),
            tuple((k.name, tuple(tuple(v.co) for v in k.data))
                  for k in m.shape_keys.key_blocks) if m.shape_keys else (),
            obj.active_shape_key_index, m.uv_layers.active.name)


def scene_state():
    c = bpy.context
    return (tuple(sorted(bpy.data.objects.keys())), tuple(sorted(bpy.data.meshes.keys())),
            tuple(sorted(bpy.data.scenes.keys())), tuple(sorted(bpy.data.shape_keys.keys())),
            tuple(sorted(bpy.data.images.keys())), c.scene.name, c.object.name, c.mode,
            tuple(sorted(o.name for o in c.selected_objects)),
            tuple(c.scene.tool_settings.mesh_select_mode), c.scene.tool_settings.use_uv_select_sync)


def fixture(name):
    # One irregular quad, two different triangles, concave n-gon, hidden quad.
    verts = [(0, 0, 0), (2.7, 0, 0), (2.3, 1.4, .2), (.2, 1, 0),
             (4, 0, 0), (5.3, 1.2, .3), (5.3, 0, 0),
             (7, 0, 0), (9.2, 1.7, 0), (9.4, 0, .4),
             (11, 0, 0), (13, 0, 0), (13, 1, 0), (12, .55, 0), (11, 1, 0),
             (14, 0, 0), (15.1, 0, 0), (15.1, 1.4, 0), (14, 1.4, 0)]
    obj = make_mesh(name, verts, [(0, 1, 2, 3), (4, 5, 6), (7, 8, 9),
                                  (10, 11, 12, 13, 14), (15, 16, 17, 18)])
    m = obj.data
    m.polygons[0].select = True
    m.polygons[-1].hide = True
    m.edges[0].use_seam = True
    m.polygons[2].use_smooth = True
    obj.location = (5, -3, 9)
    obj.rotation_euler = (.4, -.5, .2)
    obj.scale = (1.2, .67, 2.5)
    obj.modifiers.new("Preserved Mirror", "MIRROR")
    obj.shape_key_add(name="Basis")
    shape = obj.shape_key_add(name="Unchanged Key")
    shape.data[2].co.z += .7
    obj.active_shape_key_index = 0
    mat = bpy.data.materials.get("Retained material") or bpy.data.materials.new("Retained material")
    m.materials.append(mat)
    obj.material_slots[0].link = "OBJECT"
    obj.material_slots[0].material = mat
    bpy.context.view_layer.update()
    return obj


def expect_reject(obj, req, match=None):
    before = layers(obj), source_state(obj), scene_state()
    try:
        act(obj, req)
    except ValueError as error:
        assert match is None or match in str(error), str(error)
    else:
        raise AssertionError("Invalid payload accepted: " + repr(req))
    assert before == (layers(obj), source_state(obj), scene_state()), "Rejected write modified input"


def check_existing():
    other = bpy.data.objects["Cube"]
    assert other.select_get(), "Bystander must begin selected in the real window"
    other_state = layers(other), source_state(other)
    obj = fixture("UV13 Existing")
    m = obj.data
    common = payload(obj, [3, 1, 0])
    assert lightmap_pack_block(obj, LIMIT, **TOOLS) is None
    for overrides in [{"ids": []}, {"ids": [4]}, {"ids": [1, 1]}, {"ids": [True]}, {"ids": [5]},
                      {"quality": 0}, {"quality": 49}, {"quality": 12.0}, {"quality": True},
                      {"margin": 0}, {"margin": 1.001}, {"margin": float("nan")},
                      {"margin": float("inf")}, {"margin": 10**500}, {"margin": True},
                      {"context": []}, {"context": "OBJECT"}, {"mode": "v"},
                      {"newUvMap": 0}, {"packInOne": "true"}, {"uvMap": "保持 UV"},
                      {"resolution": 1024}, {"uvMap": []}]:
        expect_reject(obj, {**common, **overrides})
    expect_reject(obj, {k: v for k, v in common.items() if k != "margin"})
    print("PASS 24 malformed, stale-map or hidden-selection requests leave scene and mesh unchanged")

    scene, src, prev_layers = scene_state(), source_state(obj), layers(obj)
    before = prev_layers[0][1]
    corners = {i for face in common["ids"] for i in m.polygons[face].loop_indices}
    preview = act(obj, common, preview=True)
    assert preview["preview"] and preview["packedFaces"] == preview["selectedFaces"] == 3
    assert {x["id"] for x in preview["coordinates"]} == corners
    assert (scene_state(), source_state(obj), layers(obj)) == (scene, src, prev_layers)
    applied = act(obj, common)
    after = layers(obj)[0][1]
    assert applied["coordinates"] == preview["coordinates"] and applied["changedLoops"] > 0
    assert all(after[i] == before[i] for i in range(len(before)) if i not in corners)
    assert source_state(obj) == src and layers(obj)[1:] == prev_layers[1:] and scene_state() == scene
    assert act(obj, common)["changedLoops"] == 0
    assert act(obj, {**common, "packInOne": False}, preview=True)["coordinates"] == applied["coordinates"]
    r_low = act(obj, {**common, "quality": 1, "margin": .001}, preview=True)
    r_high = act(obj, {**common, "quality": 48, "margin": 1}, preview=True)
    assert r_high["coordinates"] != r_low["coordinates"]
    print("PASS selected only, all unrelated UV/geometry/flags unchanged; bounds, preview/apply and idempotence")

    all_before = layers(obj)[0][1]
    found = act(obj, payload(obj, [], context="ALL_FACES"))
    all_after = layers(obj)[0][1]
    assert found["selectedFaces"] == 0 and found["packedFaces"] == len(m.polygons)
    assert all_after != all_before
    hidden_corner_ids = tuple(m.polygons[4].loop_indices)
    assert any(all_after[i] != all_before[i] for i in hidden_corner_ids)
    assert source_state(obj) == src and layers(obj)[1:] == prev_layers[1:] and scene_state() == scene
    assert act(obj, payload(obj, [2], context="ALL_FACES"))["changedLoops"] == 0
    assert (layers(other), source_state(other)) == other_state
    print("PASS ALL_FACES packs hidden face with no selected IDs; arbitrary visible IDs do not narrow ALL; bystander selected mesh unchanged")


def check_backup():
    obj = fixture("UV13 Backup")
    m = obj.data
    common = payload(obj, [2, 3], newUvMap=True)
    src, scene, prev_layers = source_state(obj), scene_state(), layers(obj)
    result = act(obj, common, preview=True)
    assert result["newUvMap"] == "UVMap.001" and result["changedLoops"] > 0
    assert (source_state(obj), scene_state(), layers(obj)) == (src, scene, prev_layers)

    orig_write = uv_tools._write_coordinates
    def fail_write(*args):
        raise RuntimeError("injected before coordinate publication")
    uv_tools._write_coordinates = fail_write
    try:
        try:
            act(obj, common)
        except RuntimeError as error:
            assert "injected" in str(error)
        else:
            raise AssertionError("Failure injection accepted")
    finally:
        uv_tools._write_coordinates = orig_write
    assert (source_state(obj), scene_state(), layers(obj)) == (src, scene, prev_layers)

    # A dormant flag for the next name must not be attached to or deleted with
    # the new map. Existing attribute is not associated with a real UV layer yet.
    conflict = m.attributes.new(".pn.UVMap.001", "BOOLEAN", "CORNER")
    conflict.data[0].value = True
    expect_reject(obj, common, "标记")
    assert m.attributes[conflict.name].data[0].value
    m.attributes.remove(conflict)

    applied = act(obj, common)
    actual = layers(obj)
    assert applied["newUvMap"] == result["newUvMap"] and applied["coordinates"] == result["coordinates"]
    assert m.uv_layers.active.name == prev_layers[0][0]
    assert actual[-1] == ("UVMap.001", prev_layers[0][1], False, False, False)
    assert actual[1:-1] == prev_layers[1:] and actual[0][2:] == prev_layers[0][2:]
    assert uv_tools._flag_attributes(m, applied["newUvMap"]) == (None, None, None)
    assert source_state(obj, omit_uv_layer=applied["newUvMap"]) == src
    assert scene_state() == scene
    print("PASS native backup collision naming, active and render/clone roles, flags, dry-run and rollback")

    with tempfile.TemporaryDirectory() as folder:
        file = str(pathlib.Path(folder) / "lightmap.blend")
        bpy.ops.wm.save_as_mainfile(filepath=file)
        bpy.ops.wm.open_mainfile(filepath=file, use_scripts=False)
        obj = bpy.data.objects["UV13 Backup"]
        assert layers(obj) == actual and source_state(obj, omit_uv_layer="UVMap.001") == src
        assert uv_tools._flag_attributes(obj.data, "UVMap.001") == (None, None, None)
    print("PASS real native .blend save/reopen of original packed UV and inactive backup")


def check_limits():
    n = 47
    verts = [(x / 7, y / 11, 0) for x in range(n + 1) for y in range(n + 1)]
    faces = [(i, i + n + 1, i + n + 2, i + 1) for x in range(n) for y in range(n)
             for i in [x * (n + 1) + y]]
    obj = make_mesh("UV13 Large", verts, faces, all_attrs=False)
    b = layers(obj), source_state(obj), scene_state()
    result = act(obj, payload(obj, list(range(2071)), quality=3), preview=True)
    assert result["packedFaces"] == 2071 and len(result["coordinates"]) == 8284
    assert b == (layers(obj), source_state(obj), scene_state())
    for i in range(7):
        assert obj.data.uv_layers.new(name=f"Capacity {i}") is not None
    assert len(obj.data.uv_layers) == 8
    expect_reject(obj, payload(obj, [0], newUvMap=True), "8")
    assert act(obj, payload(obj, [0]), preview=True)["packedFaces"] == 1
    print("PASS 2,071 selected faces without fixed 2K restriction; 8-map limit only blocks new map")


check_existing()
check_backup()
check_limits()
print("UV-13 backend regression: PASS")
