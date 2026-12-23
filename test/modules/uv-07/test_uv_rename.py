"""Standalone Blender 4.3.2 tests for the native UV rename command."""
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MODULES = ROOT / "server" / "modules"
sys.path[:0] = [str(HERE), str(MODULES / "uv-01"), str(MODULES / "uv-07")]
from uv_read import uv_metadata
import uv_rename as native

LIMIT = 30_000

P = (".pn.", ".vs.", ".es.")
OLD = " 首图 · UV "
LONG = "图" * 21
OTHER = "B · Render"
CLONE = "C · Clone"


def object_mesh(label="Rename"):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(
        [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 2, 0), (1, 2, 0)],
        [], [(0, 1, 2, 3), (3, 2, 5, 4)],
    )
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def layer(mesh, name):
    mesh.uv_layers.new(name=name, do_init=False)
    for i, x in enumerate(mesh.attributes[name].data):
        x.vector = (i / 7, -(i + 1) / 11)
    return mesh.uv_layers[name]


def flag(mesh, n, typ="BOOLEAN", domain="CORNER"):
    attr = mesh.attributes.new(name=n, type=typ, domain=domain)
    assert attr.name == n
    for i, x in enumerate(attr.data):
        x.value = i % 3 == 0
    return attr


def fingerprint(mesh):
    return (
        tuple((u.name, u.active, u.active_render, u.active_clone,
               tuple(tuple(x.vector) for x in u.uv)) for u in mesh.uv_layers),
        tuple((a.name, a.domain, a.data_type, tuple(x.value for x in a.data) if a.data_type == "BOOLEAN" else ()) for a in mesh.attributes),
        (mesh.attributes.active.name if mesh.attributes.active else None, mesh.attributes.active_index),
        (mesh.color_attributes.active_color.name if mesh.color_attributes.active_color else None,
         mesh.color_attributes.active_color_index, mesh.color_attributes.render_color_index,
         mesh.color_attributes.default_color_name),
    )


def fixture(label):
    obj = object_mesh(label)
    m = obj.data
    for n in (OLD, OTHER, CLONE):
        layer(m, n)
    m.uv_layers.active_index = 0
    m.uv_layers[OTHER].active_render = True
    m.uv_layers[CLONE].active_clone = True
    for p in P:
        flag(m, p + OLD)
    flag(m, P[0] + CLONE)
    flag(m, "General focus")
    for n in ("Color1", "Color2"):
        m.color_attributes.new(name=n, type="FLOAT_COLOR", domain="CORNER")
    m.color_attributes.active_color = m.color_attributes["Color2"]
    m.color_attributes.render_color_index = 0
    m.attributes.active = m.attributes[OLD]
    m.polygons[0].select = True
    m.polygons[1].select = False
    m.edges[0].use_seam = True
    m.vertices[0].select = True
    m.vertices[1].select = False
    return obj


def complete(m):
    return (fingerprint(m),
            tuple((tuple(v.co), v.select, v.hide) for v in m.vertices),
            tuple((tuple(e.vertices), e.select, e.hide, e.use_seam) for e in m.edges),
            tuple((tuple(f.vertices), f.select, f.hide, f.use_smooth, f.material_index)
                  for f in m.polygons),
            tuple((loop.vertex_index, loop.edge_index) for loop in m.loops))


def expected(mark, old, new):
    (maps, schema, (name, attr_index), colors), *mesh = mark
    table = {old: new, **{p + old: p + new for p in P}}
    return ((
        tuple((table.get(n, n), *rest) for n, *rest in maps),
        tuple((table.get(n, n), *rest) for n, *rest in schema),
        (table.get(name, name), attr_index), colors,
    ), *mesh)


def rename(o, old, new, *, limit=LIMIT, extra=None):
    data = {"uvMap": old, "newName": new}
    data.update(extra or {})
    assert native.rename_uv_layer(o, data, limit, uv_metadata=uv_metadata) == data


def rejected(o, old, new, expected_error, *, limit=LIMIT, extra=None):
    before = complete(o.data)
    mesh_ids = set(bpy.data.meshes)
    try:
        rename(o, old, new, limit=limit, extra=extra)
    except ValueError as err:
        assert expected_error in str(err), str(err)
    else:
        raise AssertionError(f"unexpectedly accepted {old!r} → {new!r}")
    assert complete(o.data) == before
    assert set(bpy.data.meshes) == mesh_ids


def native_case():
    obj = fixture("Rename Subject")
    m = obj.data
    alias = m.copy()
    other = bpy.data.objects.new("Independent Alias", alias)
    bpy.context.scene.collection.objects.link(other)
    other.select_set(True)
    bpy.context.view_layer.objects.active = other
    obj.select_set(False)
    before = complete(m)
    alias_before = complete(alias)
    assert native.uv_rename_block(obj, LIMIT, uv_metadata=uv_metadata) is None
    before_objects = set(bpy.data.objects)
    before_meshes = set(bpy.data.meshes)
    rename(obj, OLD, LONG)
    assert complete(m) == expected(before, OLD, LONG)
    assert complete(alias) == alias_before and other.data == alias
    assert len(LONG.encode("utf-8")) == 63
    assert all(len((p+LONG).encode("utf-8")) == 67 and p+LONG in m.attributes and p+OLD not in m.attributes for p in P)
    assert bpy.context.view_layer.objects.active == other and other.select_get() and not obj.select_get()
    assert set(bpy.data.objects) == before_objects and set(bpy.data.meshes) == before_meshes
    before = complete(m)
    rename(obj, OTHER, "New Render")
    assert complete(m) == expected(before, OTHER, "New Render")
    assert not any(p + "New Render" in m.attributes for p in P)
    m.attributes.active = m.attributes["General focus"]
    before = complete(m)
    rename(obj, CLONE, "New Clone")
    assert complete(m) == expected(before, CLONE, "New Clone")


def invalid_case():
    plain = fixture("Input Failures")
    for value, msg in (("", "新名称无效"), (" A", "新名称无效"), ("B ", "新名称无效"),
                       ("B\ufeff", "新名称无效"), ("B\u009f", "新名称无效"),
                       (LONG + "B", "新名称无效"), (".pn.Any", "新名称无效"),
                       ("\ud800", "新名称无效"), (True, "新名称无效"), (OTHER, "已被占用")):
        rejected(plain, OLD, value, msg)
    rejected(plain, OLD, "New", "参数无效", extra={"unexpected": True})
    rejected(plain, OLD, OLD, "新名称无效")  # identical invalid boundary whitespace
    rejected(plain, OTHER, OTHER, "与原名称相同")
    rejected(plain, OLD.strip(), "New", "已不存在")
    flag(plain.data, "PointAttr", "FLOAT", "POINT")
    rejected(plain, OLD, "PointAttr", "已被占用")
    flag(plain.data, ".es.Dormant")
    rejected(plain, OTHER, "Dormant", "已被占用")  # even when source has no flags
    flag(plain.data, ".pn.WrongDest", "FLOAT", "POINT")
    rejected(plain, OLD, "WrongDest", "已被占用")
    weird = fixture("Wrong Companion")
    flag(weird.data, ".pn." + OTHER, "FLOAT", "POINT")
    rejected(weird, OTHER, "New", "类型或域无效")
    rename(weird, OLD, "Target only check")
    layer(weird.data, ".vs.Reserved")
    rejected(weird, ".vs.Reserved", "New", "保留")
    col = bpy.data.collections.new("Hidden select, visible geometry")
    bpy.context.scene.collection.children.link(col)
    col.objects.link(plain)
    bpy.context.scene.collection.objects.unlink(plain)
    col.hide_select = True
    bpy.context.view_layer.update()
    assert plain.visible_get() and plain not in bpy.context.selectable_objects
    assert "不可选" in native.uv_rename_block(plain, LIMIT, uv_metadata=uv_metadata)
    rejected(plain, OTHER, "New", "不可选")
    bpy.context.scene.collection.objects.link(plain)
    bpy.context.view_layer.update()
    assert plain in bpy.context.selectable_objects
    rename(plain, OTHER, "Alternative path allowed")


def scopes_case():
    regular = fixture("Direct Material")
    material = bpy.data.materials.new("Even plain material blocked")
    regular.data.materials.append(material)
    rejected(regular, OLD, "New", "已绑定材质")
    regular.material_slots[0].link = "OBJECT"
    regular.material_slots[0].material = None
    rejected(regular, OLD, "New", "已绑定材质")  # underlying mesh material even when overridden
    regular.data.materials[0] = None
    regular.material_slots[0].material = material
    rejected(regular, OLD, "New", "已绑定材质")  # object override, empty mesh slot
    regular.material_slots[0].material = None
    rename(regular, OLD, "Null slot allowed")
    outside = fixture("Outside Reference Owner")
    external = object_mesh("External Data Transfer")
    mod = external.modifiers.new("Direct UV reference", "DATA_TRANSFER")
    mod.object = outside
    mod.use_loop_data = True
    mod.data_types_loops = {"UV"}
    rejected(outside, OLD, "New", "被其他数据直接引用")
    external.modifiers.remove(mod)
    own = outside.modifiers.new("A plain modifier still blocked", "MIRROR")
    rejected(outside, OLD, "New", "无修改器")
    outside.modifiers.remove(own)
    sibling = bpy.data.objects.new("Actual shared Mesh ID", outside.data)
    bpy.context.scene.collection.objects.link(sibling)
    rejected(outside, OLD, "New", "单用户")
    bpy.data.objects.remove(sibling, do_unlink=True)
    outside.data.polygons[1].hide = True
    rejected(outside, OLD, "New", "含隐藏元素")
    rejected(regular, OTHER, "New", "超过", limit=1)
    capacity = object_mesh("Imported 65 UV")
    for i in range(64):
        capacity.data.attributes.new(name=f"Import {i:02d}", type="FLOAT2", domain="CORNER")
    assert len(capacity.data.uv_layers) == 64
    rename(capacity, "Import 63", "Still 64")
    capacity.data.attributes.new(name="Import 64", type="FLOAT2", domain="CORNER")
    rejected(capacity, "Still 64", "New", "超过 64")
    obj = object_mesh("Empty")
    rejected(obj, "Missing", "New", "没有 UV")


def archive_case():
    obj = fixture("Native Archive Rename")
    old_blend = complete(obj.data)
    original = native._set_native_name
    source = obj.data
    def scratch_wrong(mesh, old, new):
        assert mesh != source
        original(mesh, old, new + " wrong")
    def source_failure(mesh, old, new):
        original(mesh, old, new)
        if mesh == source:
            raise ValueError("injected after complete exact native rename")
    try:
        native._set_native_name = scratch_wrong
        rejected(obj, OLD, LONG, "未保存")
        native._set_native_name = source_failure
        rejected(obj, OLD, LONG, "injected after")
    finally:
        native._set_native_name = original
    with tempfile.TemporaryDirectory(prefix="uv-rename-") as temp:
        before_path = str(Path(temp) / "before.blend")
        after_path = str(Path(temp) / "after.blend")
        bpy.ops.wm.save_as_mainfile(filepath=before_path, copy=True)
        rename(obj, OLD, LONG)
        bpy.ops.wm.save_as_mainfile(filepath=after_path, copy=True)
        # Read a true native archive before and after, no worker/export proxy.
        bpy.ops.wm.open_mainfile(filepath=before_path)
        assert complete(bpy.data.objects["Native Archive Rename"].data) == old_blend
        bpy.ops.wm.open_mainfile(filepath=after_path)
        assert complete(bpy.data.objects["Native Archive Rename"].data) == expected(old_blend, OLD, LONG)


if __name__ == "__main__":
    case = os.environ["UV_RENAME_TEST"]
    {"native": native_case, "invalid": invalid_case, "scopes": scopes_case, "archive": archive_case}[case]()
    print("UVRENAME_NATIVE PASS", case)
