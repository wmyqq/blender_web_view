"""Blender 4.3.2 native active-UV metadata-only test witness."""
import hashlib
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "server" / "modules" / "uv-04"), str(ROOT / "server" / "modules" / "uv-01")]
try:
    from uv_read import uv_metadata
    import uv_activate
finally:
    del sys.path[:2]

MAIN = " 原生活动 UV "
TARGET = " 另一个 UV "
RENDER = "渲染 UV"
CLONE = "克隆 UV"
MAPS = (MAIN, TARGET, RENDER, CLONE)
LIMIT = 30_000


def fixture(name, *, maps=MAPS, faces=True, parent=None, rich=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)],
                     [] if faces else [(0, 1)], [(0, 1, 2, 3)] if faces else [])
    ob = bpy.data.objects.new(name, mesh)
    (parent if parent is not None else bpy.context.scene.collection).objects.link(ob)
    for j, name in enumerate(maps):
        if len(maps) > 8:
            mesh.attributes.new(name=name, type="FLOAT2", domain="CORNER")
        else:
            assert mesh.uv_layers.new(name=name, do_init=False).name == name
        if mesh.loops and rich:
            for i, e in enumerate(mesh.attributes[name].data):
                e.vector = (j * 1.25 + i * .375, -j * 3.5 - i * .125)
            if name != TARGET:
                for k, prefix in enumerate((".pn.", ".vs.", ".es.")):
                    mesh.attributes.new(prefix + name, "BOOLEAN", "CORNER").data[k].value = True
    if maps:
        mesh.uv_layers.active_index = 0
    if rich:
        mesh.uv_layers[RENDER].active_render = True
        mesh.uv_layers[CLONE].active_clone = True
        mesh.attributes.new("Corner edit focus", "BOOLEAN", "CORNER").data[1].value = True
        mesh.color_attributes.new("Review point color", "FLOAT_COLOR", "POINT").data[0].color = (.2, .4, .6, 1)
        mesh.color_attributes.new("Review corner color", "BYTE_COLOR", "CORNER").data[0].color = (.6, .4, .2, 1)
        mesh.color_attributes.default_color_name = "Review point color"
        mesh.color_attributes.active_color = mesh.color_attributes["Review corner color"]
        mesh.color_attributes.render_color_index = 0
        mesh.attributes.active = mesh.attributes["Corner edit focus"]
        mesh.edges[0].use_seam = True
        mesh.edges[0].select = True
        mesh.vertices[0].select = True
        mat = bpy.data.materials.new("Review material")
        mesh.materials.append(mat)
        mesh.polygons[0].use_smooth = True
    mesh.update()
    return ob


def native_uv_roles(me):
    return (me.uv_layers.active.name if me.uv_layers.active else None, me.uv_layers.active_index,
            tuple((m.name, m.active_render, m.active_clone) for m in me.uv_layers))


def attr_values(mesh):
    fields = {"BOOLEAN": "value", "FLOAT": "value", "FLOAT_VECTOR": "vector",
              "INT": "value", "INT32_2D": "value", "FLOAT2": "vector",
              "FLOAT_COLOR": "color", "BYTE_COLOR": "color"}
    rows = []
    for attr in mesh.attributes:
        data = tuple(getattr(item, fields[attr.data_type]) for item in attr.data)
        rows.append((attr.name, attr.domain, attr.data_type,
                     tuple(v if isinstance(v, (bool, int, float)) else tuple(v) for v in data)))
    return tuple(rows)


def state(ob):
    mesh = ob.data
    colors = mesh.color_attributes
    active_attr = mesh.attributes.active
    active_color = colors.active_color
    control = bpy.context.view_layer.objects.active
    return (
        native_uv_roles(mesh), attr_values(mesh),
        (active_attr.name if active_attr else None, mesh.attributes.active_index,
         active_color.name if active_color else None, colors.active_color_index,
         colors.default_color_name, colors.render_color_index),
        tuple((tuple(v.co), v.select, v.hide) for v in mesh.vertices),
        tuple((tuple(e.vertices), e.select, e.hide, e.use_seam, e.use_edge_sharp) for e in mesh.edges),
        tuple((tuple(f.vertices), tuple(f.loop_indices), f.select, f.hide, f.material_index, f.use_smooth)
              for f in mesh.polygons),
        tuple((l.vertex_index, l.edge_index) for l in mesh.loops),
        tuple(m.name for m in mesh.materials), ob.mode,
        control.name if control else None, tuple(o.name for o in bpy.context.selected_objects),
    )


def activate(ob, target=TARGET, source=MAIN, metadata=uv_metadata):
    return uv_activate.activate_uv_layer(ob, {"uvMap": target, "fromMap": source}, LIMIT,
                                          uv_metadata=metadata)


def roles(ob, metadata=uv_metadata):
    return uv_activate.uv_layer_roles(ob, LIMIT, uv_metadata=metadata)


def rejects(ob, text, call, alias=None):
    old, old_alias = state(ob), state(alias) if alias is not None else None
    try:
        call()
    except ValueError as error:
        assert text in str(error), (text, error)
    else:
        raise AssertionError(f"unexpected acceptance: {text}")
    assert state(ob) == old
    if alias is not None:
        assert state(alias) == old_alias


def independent_focus_case():
    source = fixture("Raw native edit UV switch", rich=True)
    bpy.context.scene.collection.objects.link(
        bpy.data.objects.new("Mesh ID independent UV alias", source.data.copy()))
    alias = bpy.data.objects["Mesh ID independent UV alias"]
    assert source.data != alias.data and source.data.users == alias.data.users == 1
    source.select_set(True)
    bpy.context.view_layer.update()
    assert bpy.context.view_layer.objects.active is not source
    before, alias_before = state(source), state(alias)
    assert roles(source) == roles(alias) == {"render": RENDER, "clone": CLONE}
    assert set(uv_metadata(source, LIMIT * 4)) == {"maps", "active", "block"}
    assert state(source) == before and state(alias) == alias_before
    assert all(source.data.attributes.get(prefix + TARGET) is None for prefix in (".pn.", ".vs.", ".es."))
    assert activate(source) == {"uvMap": TARGET, "fromMap": MAIN}
    changed = state(source)
    assert changed[0] == (TARGET, 1, before[0][2])
    assert changed[1:] == before[1:]
    assert roles(source) == roles(alias) == {"render": RENDER, "clone": CLONE}
    assert state(source) == changed and state(alias) == alias_before
    assert all(source.data.attributes.get(prefix + TARGET) is None for prefix in (".pn.", ".vs.", ".es."))
    rejects(source, "已是", lambda: activate(source, target=TARGET, source=TARGET), alias)
    rejects(source, "已变化", lambda: activate(source, target=CLONE, source=MAIN), alias)
    rejects(source, "找不到", lambda: activate(source, target="另一个 UV", source=TARGET), alias)
    rejects(source, "参数", lambda: activate(source, target="\ud800", source=TARGET), alias)

    # None is a real native generic-attribute focus state, distinct from the
    # native UV active layer. No setter needs to invent a generic attribute.
    source.data.attributes.active = None
    before_none = state(source)
    assert before_none[2][:2] == (None, -1)
    activate(source, target=MAIN, source=TARGET)
    assert state(source)[1:] == before_none[1:] and source.data.uv_layers.active.name == MAIN
    assert state(alias) == alias_before

    setter = uv_activate._set_active_index
    try:
        def unexpected(mesh, index):
            mesh.uv_layers.active_index = index + 1

        uv_activate._set_active_index = unexpected
        rejects(source, "仅切换", lambda: activate(source), alias)

        def raise_after_real_switch(mesh, index):
            mesh.uv_layers.active_index = index
            raise ValueError("故障注入")

        uv_activate._set_active_index = raise_after_real_switch
        rejects(source, "故障注入", lambda: activate(source), alias)
    finally:
        uv_activate._set_active_index = setter
    print("NATIVE_UV_ACTIVE_ALIAS_AND_FOCUS_PASS")


def limit_and_guards_case():
    large_names = tuple(f"Imported {i:02}" for i in range(64))
    large = fixture("64 existing imported UV layers", maps=large_names)
    large.data.uv_layers[large_names[62]].active_render = True
    large.data.uv_layers[large_names[8]].active_clone = True
    role_large = {"render": large_names[62], "clone": large_names[8]}
    empty_roles = {"render": None, "clone": None}
    no_map = fixture("No maps", maps=())
    invalid_names = fixture("Imported name exceeds UV metadata bound", maps=("字" * 22,))
    line = fixture("Native line with empty UV arrays", faces=False)
    blocked = fixture("Hidden UV element")
    blocked.data.edges[0].hide = True
    modifier = fixture("Existing modifier")
    modifier.modifiers.new("Disabled Mirror", "MIRROR").show_viewport = False
    keyed = fixture("Existing shape key")
    keyed.shape_key_add(name="Basis")
    animated = fixture("Existing animation")
    animated.animation_data_create()
    group = bpy.data.collections.new("Collection select disabled")
    bpy.context.scene.collection.children.link(group)
    member = fixture("Visible collection child cannot be selected", parent=group)
    group.hide_select = True
    shared = fixture("Actual shared Mesh ID")
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("Same Mesh ID peer", shared.data))
    bpy.context.view_layer.update()

    old = state(large)
    before_invalid = state(invalid_names)
    before_empty = state(no_map)
    assert roles(large) == role_large
    assert roles(no_map) == roles(invalid_names) == empty_roles
    assert state(large) == old and state(invalid_names) == before_invalid and state(no_map) == before_empty
    assert roles(large, metadata=lambda *_: {"block": None, "maps": [large_names[0]],
                                            "active": large_names[0]}) == empty_roles
    assert roles(large, metadata=lambda *_: {"block": None, "maps": [{}], "active": None}) == empty_roles
    assert activate(large, target=large_names[-1], source=large_names[0])["uvMap"] == large_names[-1]
    assert state(large)[0] == (large_names[-1], 63, old[0][2])
    assert state(large)[1:] == old[1:]
    assert roles(large) == role_large
    large.data.attributes.new("Imported extra", "FLOAT2", "CORNER")
    overcap = state(large)
    assert roles(large) == empty_roles and state(large) == overcap
    rejects(large, "64", lambda: activate(large, target=large_names[0], source=large_names[-1]))

    rejects(no_map, "没有 UV", lambda: activate(no_map))
    rejects(line, "角点", lambda: activate(line))
    rejects(blocked, "隐藏", lambda: activate(blocked))
    rejects(modifier, "无修改器", lambda: activate(modifier))
    rejects(keyed, "形态键", lambda: activate(keyed))
    rejects(animated, "动画", lambda: activate(animated))
    rejects(shared, "单用户", lambda: activate(shared))
    assert member.visible_get() and not member.hide_select and member not in bpy.context.selectable_objects
    rejects(member, "可选", lambda: activate(member))
    member_state = state(member)
    assert roles(member) == {"render": MAIN, "clone": MAIN} and state(member) == member_state

    def mocked_none(ob, limit):
        return {**uv_metadata(ob, limit), "active": None}

    # Native 4.3.2 normally cannot clear UV active from a non-empty map list:
    # the module still fails closed even when the archive/helper reports None.
    rejects(keyed, "没有原生", lambda: activate(keyed, metadata=mocked_none))
    print("NATIVE_UV_ACTIVE_CAPS_AND_GUARDS_PASS")
    print("NATIVE_UV_RENDER_CLONE_READONLY_ROLES_PASS")


def archive_case():
    source = fixture("Native UV focus archive", rich=True)
    old = state(source)
    obj_name = source.name
    with tempfile.TemporaryDirectory(prefix="uv04-native-") as folder:
        pre = Path(folder) / "pre.blend"
        post = Path(folder) / "post.blend"
        assert bpy.ops.wm.save_as_mainfile(filepath=str(pre), copy=True) == {"FINISHED"}
        fingerprint = hashlib.sha256(pre.read_bytes()).digest()
        activate(source)
        changed = state(source)
        assert changed[0][0] == TARGET and changed[1:] == old[1:]
        assert bpy.ops.wm.save_as_mainfile(filepath=str(post), copy=True) == {"FINISHED"}
        for archive, expected in ((post, changed), (pre, old)):
            assert bpy.ops.wm.open_mainfile(filepath=str(archive), load_ui=False, use_scripts=False) == {"FINISHED"}
            assert state(bpy.data.objects[obj_name]) == expected
        assert hashlib.sha256(pre.read_bytes()).digest() == fingerprint
    print("NATIVE_UV_ACTIVE_ARCHIVE_PASS")


case = os.environ.get("UV_ACTIVATE_PROBE", "native")
{"native": independent_focus_case, "guards": limit_and_guards_case, "archive": archive_case}[case]()
print("UV04_NATIVE_ACTIVATE_PASS", bpy.app.version_string, case, flush=True)
