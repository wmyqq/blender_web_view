"""Blender 4.3.2 native witness for explicit UV creation and rollback."""
from pathlib import Path
import sys

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "server" / "modules" / "uv-03"), str(ROOT / "server" / "modules" / "uv-01")]
try:
    from uv_read import uv_metadata
    import uv_create
finally:
    del sys.path[:2]

MAIN = " 原始 UV "  # Existing name: exact padded source is legal.
SECOND = "渲染"
FLAGS = (".pn.", ".vs.", ".es.")
LIMIT = 30_000
FOCUS = "UserCornerFlag"


def make(name, *, maps=False, faces=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)],
                    [] if faces else [(0, 1)], [(0, 1, 2, 3)] if faces else [])
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    if maps:
        for j, map_name in enumerate((MAIN, SECOND)):
            mesh.uv_layers.new(name=map_name, do_init=False)
            for i in range(len(mesh.loops)):
                mesh.attributes[map_name].data[i].vector = (j * 4 + i * .125 - .25, j * 8 - i * .5)
            for i, prefix in enumerate(FLAGS):
                mesh.attributes.new(prefix + map_name, "BOOLEAN", "CORNER").data[i].value = True
        mesh.uv_layers.active_index = 0
        mesh.uv_layers[1].active_render = True
        mesh.uv_layers[1].active_clone = True
    return ob


def coordinates(ob, name):
    return tuple(tuple(x.vector) for x in ob.data.uv_layers[name].uv)


def markers(ob):
    return tuple((x.name, x.active, x.active_render, x.active_clone) for x in ob.data.uv_layers)


def schema(ob):
    return tuple((x.name, x.domain, x.data_type) for x in ob.data.attributes)


def focus(ob):
    attribute = ob.data.attributes.active
    return attribute.name if attribute is not None else None


def color_state(ob):
    attributes = ob.data.color_attributes
    selected = attributes.active_color
    return (selected.name if selected is not None else None,
            attributes.default_color_name, attributes.render_color_index,
            tuple((item.name, tuple(tuple(value.color) for value in item.data)) for item in attributes))


def seed_attribute_focus(ob):
    mesh = ob.data
    mesh.color_attributes.new(name="Point color", type="FLOAT_COLOR", domain="POINT")
    mesh.color_attributes.new(name="Corner color", type="BYTE_COLOR", domain="CORNER")
    mesh.color_attributes.active_color = mesh.color_attributes["Corner color"]
    mesh.color_attributes.default_color_name = "Point color"
    mesh.color_attributes.render_color_index = 0
    mesh.color_attributes["Corner color"].data[0].color = (.5, .25, .75, 1.)
    mesh.attributes.new(name=FOCUS, type="BOOLEAN", domain="CORNER").data[0].value = True
    mesh.attributes.active = mesh.attributes[FOCUS]
    assert focus(ob) == FOCUS and mesh.attributes[FOCUS].data[0].value


def state(ob):
    me = ob.data
    return (markers(ob), schema(ob), tuple((x.name, coordinates(ob, x.name)) for x in me.uv_layers),
            tuple((x.name, tuple(v.value for v in x.data))
                  for x in me.attributes if x.data_type == "BOOLEAN"),
            tuple((v.index, tuple(v.co), v.select, v.hide) for v in me.vertices),
            tuple((f.index, tuple(f.vertices), f.select, f.hide, f.material_index) for f in me.polygons),
            tuple((e.index, tuple(e.vertices), e.select, e.hide, e.use_seam) for e in me.edges),
            bpy.context.active_object.name if bpy.context.active_object else None,
            tuple(o.name for o in bpy.context.selected_objects), ob.mode, focus(ob), color_state(ob))


def create(ob, name="Layer", method="EMPTY", source=None):
    return uv_create.create_uv_layer(
        ob, {"name": name, "method": method, "sourceMap": source}, LIMIT, uv_metadata=uv_metadata)


def verify_reject(ob, text, call, alias=None):
    before, alias_before = state(ob), state(alias) if alias is not None else None
    ids = tuple(mesh.name for mesh in bpy.data.meshes)
    try:
        call()
    except ValueError as error:
        assert text in str(error), (text, error)
    else:
        raise AssertionError("unexpected UV creation success: " + text)
    assert state(ob) == before
    if alias is not None:
        assert state(alias) == alias_before
    assert tuple(mesh.name for mesh in bpy.data.meshes) == ids


def assert_new_flags_absent(ob, name):
    assert all(ob.data.attributes.get(prefix + name) is None for prefix in FLAGS)


empty = make("First explicit map")
seed_attribute_focus(empty)
empty_color = color_state(empty)
empty_focus_index = empty.data.attributes.active_index
verify_reject(empty, "当前活动", lambda: create(empty, method="COPY_ACTIVE", source="absent"))
assert uv_create.uv_create_block(empty, LIMIT, uv_metadata=uv_metadata) is None
first = "组" * 21
assert create(empty, first) == {"uvMap": first, "method": "EMPTY", "sourceMap": None}
assert coordinates(empty, first) == ((0., 0.),) * 4
assert markers(empty) == ((first, True, True, True),)
assert_new_flags_absent(empty, first)
assert focus(empty) == FOCUS and empty.data.attributes.active_index > empty_focus_index
assert color_state(empty) == empty_color

unfocused = make("No generic attribute selection")
unfocused.data.attributes.active = None
assert focus(unfocused) is None and unfocused.data.attributes.active_index == -1
assert create(unfocused, "Empty without generic focus")["uvMap"] == "Empty without generic focus"
assert focus(unfocused) is None and unfocused.data.attributes.active_index == -1
assert unfocused.data.uv_layers.active.name == "Empty without generic focus"

ob = make("Native source", maps=True)
seed_attribute_focus(ob)
old_focus_index = ob.data.attributes.active_index
alias = bpy.data.objects.new("Distinct Mesh ID initially sharing UV values", ob.data.copy())
bpy.context.scene.collection.objects.link(alias)
assert alias.data != ob.data and alias.data.users == ob.data.users == 1
alias_before = state(alias)
old = state(ob)
verify_reject(ob, "当前活动", lambda: create(ob, method="COPY_ACTIVE", source=MAIN.strip()), alias)
verify_reject(ob, "当前活动", lambda: create(ob, method="COPY_ACTIVE", source=SECOND), alias)
verify_reject(ob, "零初始化", lambda: create(ob, source=MAIN), alias)
assert create(ob, "Exact copy", "COPY_ACTIVE", MAIN) == {
    "uvMap": "Exact copy", "method": "COPY_ACTIVE", "sourceMap": MAIN}
assert coordinates(ob, "Exact copy") == coordinates(ob, MAIN)
assert coordinates(ob, "Exact copy") != coordinates(ob, SECOND)
assert_new_flags_absent(ob, "Exact copy")
after = state(ob)
assert after[0] == ((MAIN, False, False, False), (SECOND, False, True, True),
                    ("Exact copy", True, False, False))
assert tuple(x for x in after[1] if x[0] != "Exact copy") == old[1]
assert after[2][:2] == old[2] and after[3:] == old[3:]
assert focus(ob) == FOCUS and ob.data.attributes.active_index > old_focus_index
assert state(alias) == alias_before
assert create(ob, "Zero")["uvMap"] == "Zero"
assert coordinates(ob, "Zero") == ((0., 0.),) * 4 and state(alias) == alias_before
assert_new_flags_absent(ob, "Zero")

bad = make("Creation validation")
for name in ("", " ", " leading", "trailing ", "\ufeffleading", "trailing\u202f",
             "bad\x00name", "bad\x85name", "bad\ud800name", ".pn.X", ".es.X", ".vs.X", "组"*22):
    verify_reject(bad, "名称无效", lambda: create(bad, name=name))
for attr_name, requested in (("position", "position"), ("Other attr", "Other attr"),
                             (".pn.Parked", "Parked"), (".es.Edges", "Edges"), (".vs.Vertices", "Vertices")):
    if attr_name != "position":
        bad.data.attributes.new(name=attr_name, type="FLOAT", domain="POINT")
    verify_reject(bad, "已被占用", lambda: create(bad, requested))
line = make("No face mesh", faces=False)
verify_reject(line, "角点", lambda: create(line))
hidden = make("Hidden face")
hidden.data.polygons[0].hide = True
verify_reject(hidden, "隐藏", lambda: create(hidden))
hidden_obj = make("Hidden object")
hidden_obj.hide_set(True)
verify_reject(hidden_obj, "可见", lambda: create(hidden_obj))
locked = make("Object cannot select")
locked.hide_select = True
verify_reject(locked, "可选", lambda: create(locked))
modifier = make("Existing modifier")
modifier.modifiers.new("Disabled Mirror", "MIRROR").show_viewport = False
verify_reject(modifier, "无修改器", lambda: create(modifier))
private = make("Existing private layer")
private.data.uv_layers.new(name=".pn.Invalid", do_init=False)
verify_reject(private, "内置", lambda: create(private))
malformed = make("Malformed flag", maps=True)
malformed.data.attributes.remove(malformed.data.attributes[".pn." + MAIN])
malformed.data.attributes.new(".pn." + MAIN, "FLOAT", "CORNER")
verify_reject(malformed, "标记属性冲突", lambda: create(malformed))

cap = make("Native layer cap")
for j in range(7):
    cap.data.uv_layers.new(name=f"No. {j}", do_init=False)
assert create(cap, "Eighth")["uvMap"] == "Eighth"
assert len(cap.data.uv_layers) == 8
verify_reject(cap, "8 个", lambda: create(cap, "Ninth"))

rollback = make("Unexpected allocator return", maps=True)
seed_attribute_focus(rollback)
for j, prefix in enumerate(FLAGS):
    rollback.data.attributes.new(prefix + "Unexpected", "BOOLEAN", "CORNER").data[j].value = True
rollback.data.attributes.new(".web_uv_rollback_0", "FLOAT", "POINT")
rollback_alias = bpy.data.objects.new("Rollback distinct Mesh ID", rollback.data.copy())
bpy.context.scene.collection.objects.link(rollback_alias)
assert rollback.data != rollback_alias.data and rollback.data.users == rollback_alias.data.users == 1
native = uv_create._allocate_layer
try:
    calls = []

    def unexpected_in_scratch(mesh, name, do_init):
        calls.append(mesh.name)
        return native(mesh, "Unexpected", do_init)

    uv_create._allocate_layer = unexpected_in_scratch
    verify_reject(rollback, "未使用指定", lambda: create(rollback, "Scratch reject"), rollback_alias)
    assert len(calls) == 1 and calls[0] != rollback.data.name

    calls.clear()

    def unexpected_on_source(mesh, name, do_init):
        calls.append(mesh.name)
        if mesh == rollback.data:
            actual = native(mesh, "Unexpected", do_init)
            mesh.uv_layers.active_index = len(mesh.uv_layers) - 1
            actual.active_render = True
            actual.active_clone = True
            mesh.attributes.active = mesh.attributes["position"]
            return actual
        return native(mesh, name, do_init)

    uv_create._allocate_layer = unexpected_on_source
    verify_reject(rollback, "未使用指定", lambda: create(rollback, "Source reject"), rollback_alias)
    assert len(calls) == 2 and calls[1] == rollback.data.name

    def wrong_initialization(mesh, name, do_init):
        return native(mesh, name, not do_init if mesh == rollback.data else do_init)

    uv_create._allocate_layer = wrong_initialization
    verify_reject(rollback, "初始化", lambda: create(rollback, "Wrong init"), rollback_alias)
finally:
    uv_create._allocate_layer = native

def collection_selection_checks():
    context = bpy.context
    root = context.scene.collection
    parent = bpy.data.collections.new("UV03 nonselectable parent")
    root.children.link(parent)
    child = bpy.data.collections.new("UV03 nested child")
    parent.children.link(child)
    direct = make("Direct UV03 restricted")
    nested = make("Nested UV03 restricted")
    available = make("Nested UV03 but independently selectable", maps=True)
    for ob, collection in ((direct, parent), (nested, child), (available, child)):
        collection.objects.link(ob)
        if ob != available:
            root.objects.unlink(ob)
    parent.hide_select = True
    context.view_layer.update()
    assert available in context.selectable_objects
    for ob in (direct, nested):
        assert ob.visible_get() and not ob.hide_select and ob not in context.selectable_objects
        assert "不可选" in uv_create.uv_create_block(ob, LIMIT, uv_metadata=uv_metadata)
        verify_reject(ob, "不可选", lambda: create(ob, "Denied"))
    before = state(available)
    assert create(available, "Allowed")["uvMap"] == "Allowed"
    after = state(available)
    assert after[2][:-1] == before[2] and after[3:] == before[3:]
    print("NATIVE_UV03_COLLECTION_SELECTION_PASS")


collection_selection_checks()
print("UV03_NATIVE_CREATE_PASS", bpy.app.version_string, flush=True)
