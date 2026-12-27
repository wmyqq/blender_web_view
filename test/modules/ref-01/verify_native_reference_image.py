"""Independent native Blender oracle and on-disk reader. No production imports.

Modes (args after --): create IMAGE_DIR SOURCE.blend; oracle IMAGE_DIR REPORT.json;
inspect REPORT.json. The HTTP verifier starts each native read in a new process.
"""

import hashlib
import json
from pathlib import Path
import struct
import sys
import zlib

import bpy

PNG_NAME = "正面参考.png"
JPEG_NAME = "Side Blueprint.JPG"


def chunk(kind, contents):
    return (struct.pack(">I", len(contents)) + kind + contents
            + struct.pack(">I", zlib.crc32(kind + contents)))


def make_png(width, height, rows):
    contents = b"".join(b"\x00" + bytes(row) for row in rows)
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(contents))
            + chunk(b"IEND", b""))


def png_and_jpeg(directory):
    directory.mkdir()
    # Layer-unfriendly asymmetry: dimensions, RGBA and corners distinguish
    # upside-down, opaque, and transparent/solid input replacement.
    png = make_png(3, 2, [
        (250, 20, 41, 255, 0, 210, 40, 169, 20, 31, 230, 64),
        (230, 140, 16, 0, 36, 180, 230, 255, 223, 19, 160, 203),
    ])
    (directory / PNG_NAME).write_bytes(png)
    (directory / "legacy.png").write_bytes(make_png(2, 3, [
        (230, 50, 32, 200, 60, 113, 220, 73),
        (230, 230, 11, 0, 90, 65, 206, 255),
        (115, 8, 55, 179, 100, 190, 140, 43),
    ]))
    (directory / "external.png").write_bytes(png)
    img = bpy.data.images.new("JPEG fixture", width=5, height=3)
    img.pixels.foreach_set([component for y in range(3) for x in range(5)
                            for component in (x / 5, y / 3, (4 - x) * (y + 1) / 13, 1)])
    img.filepath_raw = str(directory / JPEG_NAME)
    img.file_format = "JPEG"
    img.save()
    bpy.data.images.remove(img)


def create_empty_native(image_path, *, background, location):
    """Direct Blender operator; compare callers' manual datablock effects to it."""
    window = bpy.context.window
    area = next(area for area in window.screen.areas if area.type == "VIEW_3D")
    region = next(region for region in area.regions if region.type == "WINDOW")
    with bpy.context.temp_override(window=window, area=area, region=region):
        assert bpy.ops.object.empty_image_add.poll()
        result = bpy.ops.object.empty_image_add(filepath=str(image_path), align="WORLD",
                                                location=location, background=background,
                                                check_existing=False, relative_path=False)
        ob = bpy.context.object
        assert result == {"FINISHED"} and ob.type == "EMPTY" and ob.empty_display_type == "IMAGE"
        return ob


def configure(ob, size, opacity):
    ob.empty_display_size = size
    ob.use_empty_image_alpha = True
    ob.color = (*ob.color[:3], opacity)


def create_fixture(directory, source):
    png_and_jpeg(directory)
    scene = bpy.context.scene
    scene.cursor.location = (1.25, -2.5, 4.75)
    scene.cursor.rotation_euler = (0.13, -0.29, 0.31)
    cube = bpy.data.objects["Cube"]
    cube.location = (-1, 2, -3)
    cube.scale = (1.1, 0.9, 1.3)

    legacy = create_empty_native(directory / "legacy.png", background=True, location=(-2, 1, 0.5))
    legacy.name = "Existing Packed"
    legacy.rotation_euler = (0.3, -0.4, 0.6)
    legacy.scale = (0.75, 1.5, 0.8)
    legacy.empty_image_offset = (-0.35, -0.42)
    legacy.show_empty_image_orthographic = False
    legacy.show_empty_image_only_axis_aligned = True
    legacy.color = (0.7, 0.8, 0.9, 0.33)
    legacy.use_empty_image_alpha = False
    legacy["_fixture"] = "Unrelated property is retained"
    legacy.data.pack()

    for name, lock, hide in (("Locked Packed", True, False), ("Hidden Packed", False, True)):
        clone = legacy.copy()
        clone.name = name
        scene.collection.objects.link(clone)
        clone.hide_select = lock
        clone.hide_set(hide)

    external = create_empty_native(directory / "external.png", background=False, location=(1, 2, 0))
    external.name = "Unpacked Native"
    assert external.data.packed_file is None

    normal = bpy.data.objects.new("Ordinary Empty", None)
    normal.empty_display_type = "PLAIN_AXES"
    scene.collection.objects.link(normal)
    for obj in bpy.context.view_layer.objects:
        obj.select_set(False)
    cube.select_set(True)
    bpy.context.view_layer.objects.active = cube
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def image_view(ob):
    img = ob.data
    packed = img.packed_file
    if packed is not None:
        # Accessing pixels is deliberate only for packed data, after the
        # external originals have been removed from the reopen environment.
        packed_meta = {"size": packed.size, "sha256": sha(packed.data),
                       "filepaths": [entry.filepath for entry in img.packed_files]}
        pixels = list(img.pixels)
        dimensions, channels, file_format = list(img.size), img.channels, img.file_format
    else:
        # Never force-load an unpacked image from a path embedded in the file.
        packed_meta, pixels = None, None
        dimensions, channels, file_format = None, None, None
    return {
        "empty": ob.type,
        "display": ob.empty_display_type,
        "displaySize": ob.empty_display_size,
        "offset": list(ob.empty_image_offset),
        "depth": ob.empty_image_depth,
        "side": ob.empty_image_side,
        "orthographic": ob.show_empty_image_orthographic,
        "perspective": ob.show_empty_image_perspective,
        "axisOnly": ob.show_empty_image_only_axis_aligned,
        "useAlpha": ob.use_empty_image_alpha,
        "color": list(ob.color),
        "location": list(ob.location),
        "rotation": list(ob.rotation_euler),
        "scale": list(ob.scale),
        "matrix": [n for row in ob.matrix_world for n in row],
        "hidden": ob.hide_get(),
        "hiddenViewport": ob.hide_viewport,
        "locked": ob.hide_select,
        "fixture": ob.get("_fixture"),
        "image": {
            "name": img.name,
            "source": img.source,
            "filepath": img.filepath,
            "dimensions": dimensions,
            "channels": channels,
            "format": file_format,
            "packed": packed_meta,
            "pixels": pixels,
        },
    }


def state():
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    obj_map = bpy.context.view_layer.objects
    return {
        "blender": bpy.app.version_string,
        "cursor": list(scene.cursor.location),
        "cursorRotation": list(scene.cursor.rotation_euler),
        "objects": {ob.name: {"type": ob.type, "matrix": [x for row in ob.matrix_world for x in row]}
                    for ob in obj_map},
        "sceneImages": sorted(img.name for img in bpy.data.images if img.type != "RENDER_RESULT"),
        "imageEmpties": {ob.name: image_view(ob) for ob in obj_map
                         if ob.type == "EMPTY" and ob.empty_display_type == "IMAGE" and ob.data},
        "mesh": {ob.name: {"points": [list(v.co) for v in ob.data.vertices],
                           "edges": [list(e.vertices) for e in ob.data.edges],
                           "materials": [m.name if m else None for m in ob.data.materials],
                           "faces": [list(poly.vertices) for poly in ob.data.polygons],
                           "uv": {layer.name: [list(entry.uv) for entry in layer.data]
                                  for layer in ob.data.uv_layers}}
                 for ob in obj_map if ob.type == "MESH"},
        "selected": sorted(ob.name for ob in obj_map if ob.select_get()),
        "active": obj_map.active.name if obj_map.active else None,
    }


def run_oracle(directory):
    baseline = state()
    oracle = {"baseline": baseline, "creates": [], "updates": []}
    created = {}
    for name, background, size, opacity in [
        (PNG_NAME, False, 4.125, 0.371),
        (JPEG_NAME, True, 2.875, 0.642),
        (PNG_NAME, False, 1.375, 0.193),
    ]:
        ob = create_empty_native(directory / name, background=background,
                                 location=tuple(bpy.context.scene.cursor.location))
        configure(ob, size, opacity)
        ob.data.pack()
        bpy.context.view_layer.update()
        assert ob.data.packed_file.data == (directory / name).read_bytes()
        created[name] = ob
        oracle["creates"].append({"filename": name, "size": size, "opacity": opacity,
                                  "kind": "BACKGROUND" if background else "REFERENCE",
                                  "native": image_view(ob)})
    for name, filename, size, opacity in [
        ("Existing Packed", "legacy.png", 8.25, 0.438),
        ("Existing Packed", "legacy.png", 0.25, 0),
        ("Side Blueprint", JPEG_NAME, 7.625, 1),
    ]:
        ob = created[filename] if filename in created else bpy.data.objects[name]
        configure(ob, size, opacity)
        oracle["updates"].append({"object": name, "filename": filename, "size": size,
                                  "opacity": opacity, "native": image_view(ob)})
    return oracle


mode, *args = sys.argv[sys.argv.index("--") + 1:]
if mode == "create":
    create_fixture(*map(Path, args))
elif mode == "oracle":
    directory, report = map(Path, args)
    report.write_text(json.dumps(run_oracle(directory), ensure_ascii=False, allow_nan=False), encoding="utf8")
elif mode == "inspect":
    report, = map(Path, args)
    report.write_text(json.dumps(state(), ensure_ascii=False, allow_nan=False), encoding="utf8")
else:
    raise ValueError("unknown verifier mode")
