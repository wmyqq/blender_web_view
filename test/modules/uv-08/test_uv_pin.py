"""Native Blender 4.3.2 contract for the UV08 native operation in isolated processes."""
from array import array
from math import cos, sin, tau
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MODULES = ROOT / "server" / "modules"
sys.path[:0] = [str(HERE), str(MODULES / "uv-01"), str(MODULES / "uv-08")]
from uv_read import uv_metadata
import uv_pin as native

LIMIT = 30_000
NAME = "钉" * 21
OTHER = "Other UV"
KEY = ".pn." + NAME


def _mesh_object(name, vs, fs):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for n in (NAME, OTHER):
        uv = mesh.uv_layers.new(name=n, do_init=False)
        assert uv.name == n
        attribute = mesh.attributes[n]
        # A degenerate UV is legal for pinning, but not for Pack/Average.
        for i, loop in enumerate(mesh.loops):
            co = mesh.vertices[loop.vertex_index].co
            attribute.data[i].vector = (co.x, co.y) if n == NAME else (0, 0)
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[OTHER].active_render = True
    return obj


def flags(mesh, name, true=(), *, attribute_type="BOOLEAN", domain="CORNER"):
    attr = mesh.attributes.new(name=name, type=attribute_type, domain=domain)
    assert attr.name == name
    for i in true:
        attr.data[i].value = True
    return attr


def fixture(label, *, initial=None):
    mesh = [(x, y, 0) for y in range(2) for x in range(4)]
    o = _mesh_object(label, mesh, [(x, x+1, x+5, x+4) for x in range(3)])
    m = o.data
    if initial is not None:
        flags(m, KEY, initial)
    flags(m, ".vs." + NAME, (6, 8))
    flags(m, ".es." + NAME)  # Explicitly zero; scratch BMesh can prune it.
    flags(m, ".pn." + OTHER, (11,))
    public = flags(m, "Generic focus", (1, 4))
    m.color_attributes.new(name="ColorA", type="FLOAT_COLOR", domain="CORNER")
    m.color_attributes.new(name="ColorB", type="FLOAT_COLOR", domain="CORNER")
    m.color_attributes.active_color = m.color_attributes["ColorB"]
    m.color_attributes.render_color_index = 0
    m.attributes.active = public
    m.vertices[2].select = True
    m.edges[1].select = True
    m.edges[2].use_seam = True
    m.polygons[0].select = True
    m.polygons[1].select = False
    m.polygons[2].use_smooth = True
    return o


def bits(m, name=KEY):
    attr = m.attributes.get(name)
    return None if attr is None else frozenset(i for i, x in enumerate(attr.data) if x.value)


def stable(o):
    m = o.data
    colors = m.color_attributes
    a = m.attributes.active
    return (
        tuple((array("f", v.co).tobytes(), v.select, v.hide) for v in m.vertices),
        tuple((tuple(e.vertices), e.use_seam, e.select, e.hide) for e in m.edges),
        tuple((tuple(p.vertices), p.use_smooth, p.material_index, p.select, p.hide) for p in m.polygons),
        tuple((l.vertex_index, l.edge_index) for l in m.loops),
        tuple((u.name, u.active, u.active_render, u.active_clone,
               tuple(array("f", v.vector).tobytes() for v in u.uv)) for u in m.uv_layers),
        tuple((attr.name, attr.domain, attr.data_type,
               bits(m, attr.name) if attr.data_type == "BOOLEAN" else None)
              for attr in m.attributes if attr.name != KEY),
        (colors.active_color.name if colors.active_color else None, colors.render_color_index,
         colors.default_color_name),
        a.name if a is not None else None,
        tuple(mat.name if mat else None for mat in m.materials),
        tuple((s.link, s.material.name if s.material else None) for s in o.material_slots),
    )


def run(obj, ids, pin, *, name=NAME, solve=None, limit=LIMIT):
    return native.pin_uv_corners(obj, {"uvMap": name, "ids": ids, "pin": pin}, limit,
                                 uv_metadata=uv_metadata, solve=solve)


def expect(obj, ids, pin, count, resulting, **kw):
    prior = stable(obj)
    ctx = bpy.context
    active, selected, mode = ctx.view_layer.objects.active, set(ctx.selected_objects), ctx.mode
    ids_before = (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))
    assert run(obj, ids, pin, **kw) == {"uvMap": NAME, "pin": pin, "faces": len(ids), "changedLoops": count}
    assert bits(obj.data) == resulting
    assert stable(obj) == prior
    assert (ctx.view_layer.objects.active, set(ctx.selected_objects), ctx.mode) == (active, selected, mode)
    assert ids_before == (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))


def reject(obj, ids, pin, text, **kw):
    prior, state = stable(obj), bits(obj.data)
    ids_before = (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))
    try:
        run(obj, ids, pin, **kw)
    except ValueError as err:
        assert text in str(err), str(err)
    else:
        raise AssertionError(f"request unexpectedly accepted: {str(ids)[:100]}")
    assert stable(obj) == prior and bits(obj.data) == state
    assert ids_before == (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))


def native_case():
    obj = fixture("Pin Subject", initial=(1, 8))
    # Archival material and an OBJECT slot override must be untouched.
    mat = bpy.data.materials.new("Mesh slot")
    mat.use_nodes = True
    obj.data.materials.append(mat)
    override = bpy.data.materials.new("Object slot")
    obj.material_slots[0].link = "OBJECT"
    obj.material_slots[0].material = override
    alias = obj.data.copy()
    other = bpy.data.objects.new("Independent Alias", alias)
    bpy.context.scene.collection.objects.link(other)
    before_alias = stable(other), bits(other.data)
    obj.select_set(False)
    other.select_set(True)
    bpy.context.view_layer.objects.active = other
    assert native.uv_pin_block(obj, LIMIT, uv_metadata=uv_metadata) is None
    expect(obj, [1], True, 4, {1,4,5,6,7,8})
    assert 4 not in bits(alias)
    expect(obj, [1,0], True, 3, {0,1,2,3,4,5,6,7,8})
    reject(obj, [1], True, "没有变化")
    expect(obj, [0,1], False, 8, {8})
    expect(obj, [2], False, 1, None)
    assert (stable(other), bits(other.data)) == before_alias
    assert obj.data.attributes.get(".es." + NAME) is not None and not bits(obj.data, ".es." + NAME)


def scopes_case():
    obj = fixture("Absent")
    reject(obj, [1], False, "没有变化")
    assert KEY not in obj.data.attributes
    expect(obj, [2], True, 4, {8,9,10,11})
    assert KEY in obj.data.attributes and len(KEY.encode("utf-8")) == 67
    expect(obj, [2], False, 4, None)
    no_change = fixture("Existing Empty", initial=())
    reject(no_change, [2], False, "没有变化")
    assert KEY in no_change.data.attributes
    obj.data.polygons[2].hide = True
    reject(obj, [1], True, "隐藏")
    obj.data.polygons[2].hide = False
    sibling = bpy.data.objects.new("Real Shared Mesh", obj.data)
    bpy.context.scene.collection.objects.link(sibling)
    reject(obj, [1], True, "单用户")
    bpy.data.objects.remove(sibling, do_unlink=True)
    tweak = obj.modifiers.new("Mirror", "MIRROR")
    reject(obj, [1], True, "无修改器")
    obj.modifiers.remove(tweak)
    collection = bpy.data.collections.new("Unselectable collection")
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(obj)
    bpy.context.scene.collection.objects.unlink(obj)
    collection.hide_select = True
    bpy.context.view_layer.update()
    assert obj.visible_get() and obj not in bpy.context.selectable_objects
    reject(obj, [1], True, "不可选")
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    expect(obj, [0], True, 4, {0,1,2,3})
    hidden_focus = fixture("Requested hidden generic focus", initial={4})
    hidden_focus.data.attributes.active = hidden_focus.data.attributes[KEY]
    assert hidden_focus.data.attributes.active is None
    i = hidden_focus.data.attributes.active_index
    expect(hidden_focus, [1], False, 1, None)
    assert hidden_focus.data.attributes.active is None and hidden_focus.data.attributes.active_index == i
    zero = fixture("Zero-initialized UV")
    for corner in zero.data.attributes[NAME].data:
        corner.vector = (0, 0)
    expect(zero, [0], True, 4, {0,1,2,3})
    collision = fixture("Unexpected companion")
    flags(collision.data, KEY, attribute_type="FLOAT", domain="POINT")
    assert "类型或域" in native.uv_pin_block(collision, LIMIT, uv_metadata=uv_metadata)
    reject(collision, [1], True, "类型或域")


def invalid_case():
    obj = fixture("Invalid", initial={3, 9})
    for ids in ([], [0,0], [0,True], [1.0], ["1"], tuple([1]), list(range(2001))):
        reject(obj, ids, True, "不重复")
    for ids in ([1,3], [-1], [2000]):
        reject(obj, ids, True, "无效原始面")
    reject(obj, [0], False, "参数无效", name="")
    reject(obj, [0], 1, "参数无效")
    reject(obj, [0], True, "活动 UV", name=OTHER)
    reject(obj, [0], True, "上限", limit=1)
    bad_uv = fixture("Nonfinite Active UV")
    bad_uv.data.attributes[NAME].data[0].vector = (float("nan"), 0)
    reject(bad_uv, [1], True, "UV 图层存在非有限")
    bad_xyz = fixture("Nonfinite Original Vertex")
    bad_xyz.data.vertices[0].co.x = float("nan")
    reject(bad_xyz, [1], True, "顶点存在非有限")
    count = 12_001
    large = _mesh_object("Overdue Corners", [(cos(tau*i/count), sin(tau*i/count), 0) for i in range(count)],
                         [list(range(count))])
    reject(large, [0], True, "12000")
    def wrong_face(context, scene, probe, ids, pin):
        assert ids == {1}
        native._native_pin(context, scene, probe, {2}, pin)
    reject(obj, [1], True, "匹配所选面角点", solve=wrong_face)
    def changed_coordinates(context, scene, probe, ids, pin):
        native._native_pin(context, scene, probe, ids, pin)
        probe.data.attributes[NAME].data[0].vector = (.5, .5)
    reject(obj, [1], True, "角色或坐标", solve=changed_coordinates)
    def missing(context, scene, probe, ids, pin):
        return
    reject(obj, [1], True, "匹配所选面角点", solve=missing)

    # Inject a failure immediately after the isolated native result has been
    # validated and copied back. Both addition and existing-bit writes recover.
    original = native._pin_bytes
    for initial in (None, {1, 8}):
        target = fixture("Copy-back failure", initial=initial)
        source = target.data
        expected = {4, 5, 6, 7} | (initial or set())
        fired = False

        def fail_once(mesh, name):
            nonlocal fired
            value = original(mesh, name)
            if mesh == source and bits(source) == expected and not fired:
                fired = True
                raise ValueError("injected post-write failure")
            return value

        try:
            native._pin_bytes = fail_once
            reject(target, [1], True, "injected post-write failure")
            assert fired
        finally:
            native._pin_bytes = original


def archive_case():
    label = "Pin Archive"
    obj = fixture(label)
    unchanged = stable(obj)
    with tempfile.TemporaryDirectory(prefix="uv-pin-") as temp:
        paths = [str(Path(temp) / f"pin-{i}.blend") for i in range(3)]
        bpy.ops.wm.save_as_mainfile(filepath=paths[0], copy=True)
        expect(obj, [1], True, 4, {4,5,6,7})
        bpy.ops.wm.save_as_mainfile(filepath=paths[1], copy=True)
        expect(obj, [1], False, 4, None)
        bpy.ops.wm.save_as_mainfile(filepath=paths[2], copy=True)
        for path, expected in zip(paths, [None, {4,5,6,7}, None]):
            bpy.ops.wm.open_mainfile(filepath=path)
            reopened = bpy.data.objects[label]
            assert bits(reopened.data) == expected
            assert stable(reopened) == unchanged


if __name__ == "__main__":
    case = os.environ["UV_PIN_TEST"]
    {"native": native_case, "scopes": scopes_case, "invalid": invalid_case, "archive": archive_case}[case]()
    print("UVPIN_NATIVE PASS", case)
