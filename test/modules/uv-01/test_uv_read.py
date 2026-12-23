"""Lightweight Blender witness for the UV-01 read-only path."""
import bpy
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server" / "modules" / "uv-01"))
sys.dont_write_bytecode = True
try:
    from uv_read import read_uv_layout, uv_metadata
finally:
    sys.path.pop(0)

ctx = bpy.context
mesh = bpy.data.meshes.new("UV read probe mesh")
obj = bpy.data.objects.new("UV read probe mesh", mesh)
ctx.scene.collection.objects.link(obj)
mesh.from_pydata(
    [(0, 0, 0), (0, 1, 0), (1, 0, 0), (1, 1, 0),
     (2, 0, 0), (2, 1, 0), (3, 0, 0), (3, 1, 0)],
    [],
    [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5)],
)
mesh.polygons[1].hide = True  # native sparse IDs: 0,2
mesh.polygons[2].select = True
obj.select_set(True)
assert ctx.active_object is not obj  # no change to original native selection or focus


def reject(call, text):
    try:
        call()
    except ValueError as exc:
        assert text in str(exc), exc
    else:
        raise AssertionError("expected rejection: " + text)


def uv_snapshot():
    return (mesh.uv_layers.active_index,
            tuple((u.name, u.active, u.active_render, tuple((tuple(d.uv), d.pin_uv, d.select, d.select_edge)
                                                            for d in u.data)) for u in mesh.uv_layers),
            tuple((f.hide, f.select) for f in mesh.polygons),
            ctx.active_object.name, tuple(o.name for o in ctx.selected_objects))


case = os.environ.get("UV_PROBE_CASE", "normal")
if case != "no-read":
    assert uv_metadata(obj, 120_000)["maps"] == []
    assert "没有 UV" in uv_metadata(obj, 120_000)["block"]
    reject(lambda: read_uv_layout(obj, "不存在", 120_000), "没有 UV")
names = ("活动图层", " 拣选 图层 ")
for name in names:
    mesh.uv_layers.new(name=name)
mesh.uv_layers.active_index = 0
mesh.uv_layers[1].active_render = True
for j, uv in enumerate(mesh.uv_layers):
    for i in range(len(mesh.loops)):
        uv.uv[i].vector = (-.25 + i + j * 12, -.5 - i / 8)
        uv.data[i].pin_uv = i == 0
        uv.data[i].select = i == 1
        uv.data[i].select_edge = i == 8
mesh.update()
if case != "no-read":
    meta = uv_metadata(obj, 120_000)
    assert meta == {"maps": list(names), "active": names[0], "block": None}, meta
if case == "normal":
    reference = uv_snapshot()
    for j, name in enumerate(names):
        expected = {"map": name, "faces": [
            {"id": i, "uv": [[-.25 + p + j * 12, -.5 - p / 8] for p in mesh.polygons[i].loop_indices]}
            for i in (0, 2)
        ]}
        for _ in range(2):
            assert read_uv_layout(obj, name, 120_000) == expected
            assert uv_snapshot() == reference
    reject(lambda: read_uv_layout(obj, names[1].strip(), 120_000), "找不到")
    reject(lambda: read_uv_layout(obj, names[0], 11), "上限")
    assert uv_metadata(obj, 11)["maps"] == []
    assert len(read_uv_layout(obj, names[0], 12)["faces"]) == 2
elif case == "readonly":
    peer = bpy.data.objects.new("Shared UV view", mesh)
    ctx.scene.collection.objects.link(peer)
    obj.hide_select = True
    before = uv_snapshot()
    assert mesh.users == 2
    assert uv_metadata(obj, 120_000) == meta
    assert read_uv_layout(obj, names[1], 120_000)["faces"][1]["id"] == 2
    assert uv_snapshot() == before
    obj.hide_set(True)
    assert uv_metadata(obj, 120_000)["maps"] == []
    reject(lambda: read_uv_layout(obj, names[1], 120_000), "不可见")
    bpy.data.objects.remove(peer, do_unlink=True)
elif case == "limit":
    for i in range(62):
        mesh.attributes.new(name=f"ImportedUV-{i:02}", type="FLOAT2", domain="CORNER")
    assert len(mesh.uv_layers) == 64
    assert len(uv_metadata(obj, 120_000)["maps"]) == 64
    assert read_uv_layout(obj, names[0], 120_000)["faces"][1]["id"] == 2
    mesh.attributes.new(name="ImportedUV-over-cap", type="FLOAT2", domain="CORNER")
    assert len(mesh.uv_layers) == 65
    assert uv_metadata(obj, 120_000)["maps"] == []
    reject(lambda: read_uv_layout(obj, names[0], 120_000), "64")
elif case != "no-read":
    raise AssertionError("unexpected probe case: " + case)
bpy.data.objects.remove(obj, do_unlink=True)
bpy.data.meshes.remove(mesh)
print("UV01_NATIVE_READ_PASS", bpy.app.version_string, case, flush=True)
