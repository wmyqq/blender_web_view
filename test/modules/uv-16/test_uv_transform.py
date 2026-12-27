"""Run: blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-16/test_uv_transform.py."""
import math
from pathlib import Path
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "server/modules" / directory) for directory in ("uv-01", "uv-02", "uv-16")]
from uv_read import uv_metadata, read_uv_layout
import uv_unwrap as uv_tools
from uv_transform import uv_transform_block, uv_transform_selected

LIMIT = 30_000
DEPS = {"uv_metadata": uv_metadata, "uv_tools": uv_tools}
MAP = "Manual UV"
BASE_UVS = ((-.25, .5), (1.75, .25), (2.5, -.5), (3.125, 2.25), (1.125, .125),
            (7.25, -5.5), (3.125, 2.25), (8.1, -.2), (7.2, -.5), (4, 4), (6, 4), (4, 6))
SELECTION = ((1, 0), (0, 3), (0, 2))
PIVOT = (.25, -.5)


def fixture(*, flags=True):
    mesh = bpy.data.meshes.new("Cage")
    mesh.from_pydata(((0, 0, 0), (1, -.25, 0), (2.5, .25, .2), (1.75, 1.5, 0), (.1, 2, 0),
                     (1.75, 3.25, 0), (.1, 3.25, 0), (4, 4, 0), (5, 4, 0), (4, 5, 0)),
                     [], ((0, 1, 2, 3, 4), (4, 3, 5, 6), (7, 8, 9)))
    mesh.update()
    obj = bpy.data.objects.new("UV Fixture", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.location = (.25, -.5, 9)
    obj.scale = (-1, .25, 2)
    obj.modifiers.new("Unapplied Mirror", "MIRROR")
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name="Shape")
    key.data[0].co.x += .125
    obj.active_shape_key_index = 1
    obj.active_shape_key.value = .4
    for tag in ("Active", "Other"):
        mesh.materials.append(bpy.data.materials.new(tag))
    mesh.polygons[1].material_index = 1
    mesh.polygons[1].use_smooth = True
    mesh.polygons[2].hide = True
    mesh.polygons[1].select = True
    mesh.vertices[2].select = True
    for item in mesh.edges:
        if set(item.vertices) == {3, 4}:
            item.use_seam = True
            item.select = True
    for i, name in enumerate((MAP, "Keep UV")):
        layer = mesh.uv_layers.new(name=name)
        for j, (u, v) in enumerate(BASE_UVS):
            layer.uv[j].vector = (u + i * 15.0, v - i * 8.0)
        if flags:
            layer.pin[3].value = True
            layer.pin[7].value = True
            layer.vertex_selection[1].value = True
            layer.edge_selection[0].value = True
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_render = True
    attr = mesh.attributes.new("Keep Face IDs", "INT", "FACE")
    for i, item in enumerate(attr.data):
        item.value = 31 * (i + 1)
    bpy.context.view_layer.update()
    return obj


def params(kind="G", value=(.125, -.625), refs=SELECTION, pivot=PIVOT, **kwargs):
    field = {"G": "delta", "R": "angle", "S": "scale"}[kind]
    return {"kind": kind, "uvMap": MAP, "pivot": list(pivot),
            "corners": [{"face": f, "corner": c} for f, c in refs],
            field: value if kind == "R" else list(value)} | kwargs


def apply(obj, data, *, preview=False, limit=LIMIT):
    return uv_transform_selected(obj, data, limit, preview=preview, **DEPS)


def uvs(obj, index=0):
    return tuple(tuple(corner.vector) for corner in obj.data.uv_layers[index].uv)


def invariants(obj):
    mesh = obj.data
    active = bpy.context.view_layer.objects.active
    return (uv_tools._signature(mesh), uv_tools._attribute_schema(mesh), uvs(obj, 1),
            tuple((flag.name, tuple(bool(item.value) for item in flag.data))
                  for layer in mesh.uv_layers for flag in uv_tools._flag_attributes(mesh, layer.name)
                  if flag is not None),
            tuple((element.hide, element.select) for elements in (mesh.vertices, mesh.edges, mesh.polygons)
                  for element in elements),
            tuple(item.value for item in mesh.attributes["Keep Face IDs"].data),
            tuple(slot.material.name for slot in obj.material_slots),
            tuple(tuple(row) for row in obj.matrix_world), obj.active_shape_key_index,
            tuple((key.name, key.value, tuple(tuple(v.co) for v in key.data))
                  for key in mesh.shape_keys.key_blocks),
            tuple((m.name, m.type, m.show_viewport, tuple(m.use_axis)) for m in obj.modifiers),
            tuple((o.name, o.select_get()) for o in bpy.context.view_layer.objects),
            active.name if active else None)


def eq(actual, expected, tolerance=1e-6):
    assert len(actual) == len(expected), (actual, expected)
    for a, b in zip(actual, expected):
        assert len(a) == len(b) and all(math.isclose(x, y, abs_tol=tolerance) for x, y in zip(a, b)), (actual, expected)


def transforms():
    obj = fixture()
    baseline, keep = uvs(obj), invariants(obj)
    mesh = obj.data
    # Source [face 0, corner 3] and [face 1, corner 1]: same geometry vertex
    # and same UV coordinates, but only the former was explicitly selected.
    assert mesh.loops[3].vertex_index == mesh.loops[6].vertex_index
    assert baseline[3] == baseline[6]
    # [face 0, corner 4] and [face 1, corner 0] are opposite sides of a seam;
    # separate UV coordinates at one shared geometry vertex.
    assert mesh.loops[4].vertex_index == mesh.loops[5].vertex_index
    assert baseline[4] != baseline[5]
    fixtures = (
        ("G", (1.25, -2.125), ((3.75, -2.625), (4.375, .125), (8.5, -7.625))),
        ("R", math.pi / 2, ((.25, 1.75), (-2.5, 2.375), (5.25, 6.5))),
        ("S", (-.25, 0), ((-.3125, -.5), (-.46875, -.5), (-1.5, -.5))),
    )
    for kind, value, expected in fixtures:
        for loop, pair in zip(obj.data.uv_layers.active.uv, baseline):
            loop.vector = pair
        config = params(kind, value)
        projected = apply(obj, config, preview=True)
        assert projected["preview"] and projected["changedLoops"] == 3 and projected["cornerCount"] == 3
        assert projected["uvMap"] == MAP and projected["kind"] == kind
        assert [(row["face"], row["corner"]) for row in projected["coordinates"]] == sorted(SELECTION)
        eq([row["uv"] for row in projected["coordinates"]], expected)
        assert uvs(obj) == baseline and invariants(obj) == keep
        actual = apply(obj, config)
        assert actual == projected | {"preview": False}
        eq([uvs(obj)[i] for i in (2, 3, 5)], expected)
        assert all(uvs(obj)[i] == pair for i, pair in enumerate(baseline) if i not in (2, 3, 5))
        assert invariants(obj) == keep
    # Writing the selected pinned corner is a manual edit. Its pin survives,
    # as do flags and non-render UV layers across the native .blend lifecycle.
    final = uvs(obj)
    source_layout = read_uv_layout(obj, MAP, LIMIT * 4, include_pins=True)
    with tempfile.TemporaryDirectory() as tmp:
        location = str(Path(tmp) / "UV-transform.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=location) == {"FINISHED"}
        assert bpy.ops.wm.open_mainfile(filepath=location, use_scripts=False) == {"FINISHED"}
        reloaded = bpy.data.objects["UV Fixture"]
        assert uvs(reloaded) == final and invariants(reloaded) == keep
        assert read_uv_layout(reloaded, MAP, LIMIT * 4, include_pins=True) == source_layout
        assert source_layout["faces"][0]["pinned"][3]


def rejected(obj, data, *, limit=LIMIT):
    before = uvs(obj), invariants(obj)
    try:
        apply(obj, data, limit=limit)
    except ValueError:
        pass
    else:
        raise AssertionError(("unexpected successful write", data))
    assert (uvs(obj), invariants(obj)) == before


def validation():
    obj = bpy.data.objects["UV Fixture"]
    assert uv_transform_block(obj, LIMIT, **DEPS) is None
    for data in (
        params(delta=[0, 0]),  # non-zero request required for a confirmed write
        params(delta=[1e-60, -1e-60]),  # no change on FLOAT2 readback
        params("R", 0.0, pivot=(1e38, -1e38)),
        params("S", [1, 1], pivot=(1e38, -1e38)),
        params("G", [1e38, 0]), params("S", [1e38, 1e38], pivot=(1e38, 1e38)),
        params("G", [1e39, 0]), params("R", float("inf")), params("R", -float("inf")),
        params("R", float("nan")), params("R", 10**1000), params("R", True),
        params(delta=[False, 0]), params(delta=["3", 0]), params(delta=[3]), params(pivot=[]),
        params(delta=(3, 0)), params(pivot=[float("inf"), 0]),
        params(uvMap="Keep UV"), params(uvMap="Manual UV\x00"),
        params() | {"kind": ["G"]}, params(scale=[1, 2]),
        params(refs=()), params(refs=((0, 0), (0, 0))), params(refs=((0, 5),)),
        params(refs=((1, 4),)), params(refs=((2, 0),)), params(refs=((3, 0),)),
        params(refs=((-1, 0),)), params(refs=((0, -1),)), params(refs=((True, 0),)),
        params(refs=((0, False),)), params(refs=((0, 1.0),)),
        params(corners=[{"face": 0, "corner": 0, "loop": 0}]), params(corners=[None]),
    ):
        rejected(obj, data)
    rejected(obj, params(), limit=1)

    # The second selected output overflows the repo coordinate range; the
    # earlier valid candidate must not be written before this is discovered.
    obj.data.uv_layers.active.uv[1].vector = (999_999.5, 0)
    rejected(obj, params(value=[1.0, 0.0], refs=((0, 0), (0, 1))))
    obj.data.uv_layers.active.uv[1].vector = (float("inf"), 0)
    rejected(obj, params(refs=((0, 0), (0, 1))))
    obj.data.uv_layers.active.uv[1].vector = BASE_UVS[1]
    obj.data.vertices[2].hide = True
    rejected(obj, params(refs=((0, 0), (0, 2))))
    obj.data.vertices[2].hide = False
    obj.data.edges[obj.data.loops[2].edge_index].hide = True
    rejected(obj, params(refs=((0, 0), (0, 2))))
    obj.data.edges[obj.data.loops[2].edge_index].hide = False
    obj.hide_select = True
    assert uv_transform_block(obj, LIMIT, **DEPS) is not None
    obj.hide_select = False
    obj.hide_set(True)
    assert uv_transform_block(obj, LIMIT, **DEPS) is not None
    obj.hide_set(False)
    other = obj.copy()
    bpy.context.scene.collection.objects.link(other)
    assert uv_transform_block(obj, LIMIT, **DEPS) is not None
    rejected(obj, params())
    bpy.data.objects.remove(other, do_unlink=True)
    assert uv_transform_block(obj, LIMIT, **DEPS) is None


def writes_only_existing_data():
    obj = fixture(flags=False)
    obj.data.use_fake_user = True  # fake persistence is not a second real mesh user
    uv = uvs(obj)
    keep = invariants(obj)
    refs = ((0, 0), (0, 1))
    identity = apply(obj, params("S", [1, 1], pivot=(1e38, -1e38), refs=refs), preview=True)
    assert identity["changedLoops"] == 0
    assert [tuple(row["uv"]) for row in identity["coordinates"]] == [uv[i] for i in (0, 1)]
    trans = apply(obj, params(refs=refs))
    assert trans["changedLoops"] == 2 and uvs(obj)[:2] != uv[:2]
    assert invariants(obj) == keep and obj.data.use_fake_user
    assert all(flag is None for flag in uv_tools._flag_attributes(obj.data, MAP))
    obj.data.uv_layers.active.uv[0].vector = (-0.0, .25)
    apply(obj, params(value=(0.0, 1.0), refs=((0, 0),)))
    u, v = uvs(obj)[0]
    assert v == 1.25 and math.copysign(1.0, u) == -1.0


def native_setter_failure_rolls_back():
    obj = bpy.data.objects["UV Fixture"]
    before = uvs(obj), invariants(obj)
    real_write = uv_tools._write_coordinates
    writes = []

    class Row:
        def __init__(self, underlying, index):
            self.underlying = underlying
            self.index = index

        @property
        def vector(self):
            return self.underlying.vector

        @vector.setter
        def vector(self, value):
            writes.append((self.index, tuple(value)))
            if len(writes) == 2:
                raise RuntimeError("simulated late native setter failure")
            self.underlying.vector = value

    class FaultedData:
        def __init__(self, underlying):
            self.underlying = underlying

        def __getitem__(self, index):
            return Row(self.underlying[index], index)

    class FaultedAttribute:
        def __init__(self, underlying):
            self.data = FaultedData(underlying.data)

    def injected(mesh, attribute, changes):
        real_write(mesh, FaultedAttribute(attribute), changes)

    uv_tools._write_coordinates = injected
    try:
        try:
            apply(obj, params(refs=((0, 0), (0, 1), (0, 2))))
        except RuntimeError as failure:
            assert str(failure) == "simulated late native setter failure"
        else:
            raise AssertionError("injected write unexpectedly succeeded")
    finally:
        uv_tools._write_coordinates = real_write
    assert [idx for idx, _ in writes] == [0, 1, 0]
    assert (uvs(obj), invariants(obj)) == before


transforms()
validation()
native_setter_failure_rolls_back()
writes_only_existing_data()
print("UV-16 backend: G/R/S, native .blend reopen, conservation, preflight and atomic rejection passed")
