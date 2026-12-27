"""REF-02 independent Blender 4.3.2 native Image Empty oracle.

Run using Blender --factory-startup -b -Y --python-exit-code 13 --python this.py --:
    create ORIGINAL_DIR MAIN.blend
    oracle REPORT.json       (open MAIN.blend first)
    inspect REPORT.json      (open only the downloaded .blend, originals moved)
No production module imported. Native orientation uses the actual
bpy.ops.view3d.view_axis operator with a VIEW_3D WINDOW override.
"""

from hashlib import sha256
import json
from pathlib import Path
from struct import pack
import sys
from zlib import compress, crc32

import bpy
from mathutils import Euler, Matrix, Vector


AXES = ("FRONT", "RIGHT", "BACK", "LEFT", "TOP", "BOTTOM")
DISPLAY_NAMES = {
    "depth": "empty_image_depth",
    "side": "empty_image_side",
    "showPerspective": "show_empty_image_perspective",
    "showOrthographic": "show_empty_image_orthographic",
    "onlyAxisAligned": "show_empty_image_only_axis_aligned",
}


def png_chunk(kind, data):
    return pack(">I", len(data)) + kind + data + pack(">I", crc32(kind + data))


def asymmetric_png(width, height, seed):
    # Six distinguishable edge/corner colours, including alpha=0; a random
    # translationally symmetric logo would not catch inversion/reflection.
    scanlines = []
    for y in range(height):
        row = bytearray([0])
        for x in range(width):
            row.extend(((17 + 31 * x + 3 * y + 29 * seed) % 256,
                        (203 - 7 * x + 29 * y + 11 * seed) % 256,
                        (9 + 5 * x + 47 * y + 7 * seed) % 256,
                        (245 - 41 * x - 11 * y + 53 * seed) % 256))
        scanlines.append(row)
    return (b"\x89PNG\r\n\x1a\n"
            + png_chunk(b"IHDR", pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
            + png_chunk(b"IDAT", compress(b"".join(scanlines)))
            + png_chunk(b"IEND", b""))


def view_context():
    window = bpy.context.window
    area = next(a for a in window.screen.areas if a.type == "VIEW_3D")
    region = next(r for r in area.regions if r.type == "WINDOW")
    return window, area, region


def native_axes():
    window, area, region = view_context()
    result = {}
    bpy.context.preferences.view.smooth_view = 0
    with bpy.context.temp_override(window=window, area=area, region=region):
        for axis in AXES:
            assert bpy.ops.view3d.view_axis.poll()
            assert bpy.ops.view3d.view_axis(type=axis) == {"FINISHED"}
            assert area.spaces.active.region_3d.view_perspective == "ORTHO"
            q = area.spaces.active.region_3d.view_rotation.copy()
            result[axis] = q
    return result


def make_native_image(path, name, axis, loc, background=False, packed=True):
    window, area, region = view_context()
    bpy.context.preferences.view.smooth_view = 0
    with bpy.context.temp_override(window=window, area=area, region=region):
        assert bpy.ops.view3d.view_axis(type=axis) == {"FINISHED"}
        assert bpy.ops.object.empty_image_add.poll()
        assert bpy.ops.object.empty_image_add(
            filepath=str(path), align="VIEW", location=loc, background=background,
            check_existing=False, relative_path=False,
        ) == {"FINISHED"}
        ob = bpy.context.object
    assert ob.type == "EMPTY" and ob.empty_display_type == "IMAGE"
    ob.name = name
    ob.data.name = path.name + " · " + name
    ob.use_empty_image_alpha = True
    if packed:
        packed_bytes = path.read_bytes()
        logical = "//references/oracle-" + sha256(packed_bytes).hexdigest() + ".png"
        ob.data.filepath_raw = logical
        ob.data.pack(data=packed_bytes, data_len=len(packed_bytes))
        assert len(ob.data.packed_files) == 1
        assert ob.data.packed_file.data == packed_bytes
    return ob


def create_fixture(directory, source):
    directory.mkdir()
    for fname, w, h, seed in (("wide.png", 7, 3, 0), ("tall.png", 3, 7, 1), ("back.png", 5, 4, 2)):
        (directory / fname).write_bytes(asymmetric_png(w, h, seed))
    scene, layer = bpy.context.scene, bpy.context.view_layer
    cube = bpy.data.objects["Cube"]
    cube.location = (0.31, -0.25, 0.12)
    cube.scale = (0.65, 0.73, 0.79)
    scene.cursor.location = (-1.75, 0.625, 1.25)

    front = make_native_image(directory / "wide.png", "Front Blueprint", "FRONT", (0.25, 0.35, -0.65))
    front.empty_display_size = 3.75
    front.empty_image_offset = (-0.33, -0.72)
    front.color = (0.61, 0.82, 0.43, 0.375)
    front.rotation_mode = "ZYX"
    front.scale = (0.875, 1.15, 1.325)
    front.data.display_aspect = (1.25, 0.75)
    front["ref02_marker"] = "non-default size, offset, tint and pixel aspect"

    right = make_native_image(directory / "tall.png", "Right Blueprint", "RIGHT", (-0.15, 0.25, -0.5),
                              background=True)
    right.empty_display_size = 4.25
    right.empty_image_offset = (-0.62, -0.35)
    right.color = (1.0, 0.75, 0.83, 0.64)
    right.rotation_mode = "QUATERNION"
    right.scale = (0.75, -1.125, -1.275)
    right.show_empty_image_perspective = False
    right.show_empty_image_only_axis_aligned = True
    right.data.display_aspect = (0.8, 1.30)

    back = make_native_image(directory / "back.png", "Back Blueprint", "BACK", (1.25, -0.15, -0.25))
    back.empty_display_size = 3.25
    back.empty_image_offset = (-0.41, -0.54)
    back.color = (0.89, 0.66, 0.74, 0.45)
    back.rotation_mode = "AXIS_ANGLE"
    back.scale = (1.075, 0.92, 1.0)
    back.empty_image_side = "FRONT"
    back.use_empty_image_alpha = False
    back.show_in_front = True   # Object display overrides raw empty_image_depth.
    back.data.alpha_mode = "PREMUL"

    def clone(original, name):
        ob = original.copy()
        ob.name = name
        scene.collection.objects.link(ob)
        return ob

    parent = bpy.data.objects.new("Transform Parent", None)
    scene.collection.objects.link(parent)
    parent.rotation_euler = Euler((.23, .13, .71))
    parent.scale = (0.75, 1.2, 1.3)
    parent.location = (1.1, 0.2, -0.3)
    parented = clone(front, "Parented Blueprint")
    parented.parent = parent
    # Matrix becomes sheared under rotated non-uniformly scaled parent.
    child = clone(front, "Has Child")
    extra = bpy.data.objects.new("Dependent Child", None)
    scene.collection.objects.link(extra)
    extra.parent = child
    rotated_lock = clone(front, "Rotation Locked")
    rotated_lock.lock_rotation[0] = True
    locked = clone(front, "Selection Locked")
    locked.hide_select = True
    hidden = clone(front, "Hidden Blueprint")
    hidden.hide_set(True)
    rotated_delta = clone(front, "Delta Rotation")
    rotated_delta.delta_rotation_euler[1] = 0.21
    constrained = clone(front, "Constrained Blueprint")
    constrained.constraints.new(type="COPY_LOCATION").target = cube
    external = make_native_image(directory / "wide.png", "Unpacked Native", "TOP",
                                 (0, 0, 2), packed=False)
    assert external.data.packed_file is None

    for ob in layer.objects:
        if ob.select_get():
            ob.select_set(False)
    cube.select_set(True)
    front.select_set(True)
    layer.objects.active = front
    layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True) == {"FINISHED"}


def image_view(ob):
    image = ob.data
    packed = image.packed_file
    # Reading unpacked dimensions/pixels can trigger file access. Preserve the
    # distinction by never touching them, in oracle or production comparison.
    return {
        "type": ob.type, "display": ob.empty_display_type,
        **{key: getattr(ob, prop) for key, prop in DISPLAY_NAMES.items()},
        "showInFront": ob.show_in_front, "displaySize": ob.empty_display_size,
        "offset": list(ob.empty_image_offset), "useAlpha": ob.use_empty_image_alpha,
        "color": list(ob.color), "matrixWorld": [list(row) for row in ob.matrix_world],
        "location": list(ob.location), "scale": list(ob.scale), "rotationMode": ob.rotation_mode,
        "rotationEuler": list(ob.rotation_euler), "rotationQuaternion": list(ob.rotation_quaternion),
        "rotationAxisAngle": list(ob.rotation_axis_angle),
        "deltaRotationEuler": list(ob.delta_rotation_euler),
        "deltaRotationQuaternion": list(ob.delta_rotation_quaternion),
        "deltaLocation": list(ob.delta_location), "deltaScale": list(ob.delta_scale),
        "matrixParentInverse": [list(row) for row in ob.matrix_parent_inverse],
        "locks": [list(ob.lock_location), list(ob.lock_rotation), list(ob.lock_scale)],
        "hidden": bool(ob.hide_get()), "visible": bool(ob.visible_get()), "hideSelect": ob.hide_select,
        "parent": ob.parent.name if ob.parent else None,
        "customMarker": ob.get("ref02_marker"),
        "image": {
            "name": image.name, "source": image.source,
            "dimensions": list(image.size) if packed else None,
            "displayAspect": list(image.display_aspect), "alphaMode": image.alpha_mode,
            "format": image.file_format if packed else None,
            "packedDigest": sha256(packed.data).hexdigest() if packed else None,
            "packedSize": packed.size if packed else None,
            "packedPaths": [item.filepath for item in image.packed_files],
            "pixels": list(image.pixels) if packed else None,
            "unpackedHasData": bool(image.has_data) if not packed else None,
        },
    }


def state():
    scene, layer = bpy.context.scene, bpy.context.view_layer
    layer.update()
    mesh = bpy.data.objects["Cube"].data
    return {
        "blender": bpy.app.version_string, "cursor": list(scene.cursor.location),
        "objects": {ob.name: {"type": ob.type, "matrix": [list(row) for row in ob.matrix_world]}
                    for ob in layer.objects},
        "referenceImages": {ob.name: image_view(ob) for ob in layer.objects
                            if ob.type == "EMPTY" and ob.empty_display_type == "IMAGE" and ob.data},
        "meshes": {"Cube": {"vertices": [list(v.co) for v in mesh.vertices],
                            "edges": [list(e.vertices) for e in mesh.edges],
                            "faces": [list(f.vertices) for f in mesh.polygons],
                            "uv": {uv.name: [list(l.uv) for l in uv.data] for uv in mesh.uv_layers}}},
        "images": sorted(img.name for img in bpy.data.images if img.type != "RENDER_RESULT"),
        "selected": sorted(ob.name for ob in layer.objects if ob.select_get()),
        "active": layer.objects.active.name if layer.objects.active else None,
    }


def update(target, q, values):
    # Native view preset from active RegionView3D quaternion. RNA assignments
    # intentionally separate from production transaction logic.
    ob = bpy.data.objects[target]
    for key, prop in DISPLAY_NAMES.items():
        setattr(ob, prop, values[key])
    if q is not None:
        if ob.rotation_mode == "QUATERNION":
            ob.rotation_quaternion = q
        elif ob.rotation_mode == "AXIS_ANGLE":
            axis, angle = q.to_axis_angle()
            ob.rotation_axis_angle = (angle, *axis)
        else:
            ob.rotation_euler = q.to_euler(ob.rotation_mode)
    bpy.context.view_layer.update()
    return image_view(ob)


def source_plane(ref):
    # v4.3.2 overlay_image_calc_aspect + OVERLAY_image_empty_cache_populate:
    # https://github.com/blender/blender/blob/v4.3.2/source/blender/draw/engines/overlay/overlay_image.cc
    w, h = ref["image"]["dimensions"]
    ax, ay = ref["image"]["displayAspect"]
    size = ref["displaySize"]
    width, height = w * ax, h * ay
    span = max(width, height)
    width, height = width / span * size, height / span * size
    ox, oy = ref["offset"]
    world = Matrix(ref["matrixWorld"])
    return {"localSpan": [width, height],
            "bottomLeft": list(world @ Vector((width * ox, height * oy, 0))),
            "bottomRight": list(world @ Vector((width * (ox + 1), height * oy, 0))),
            "topLeft": list(world @ Vector((width * ox, height * (oy + 1), 0))),
            "topRight": list(world @ Vector((width * (ox + 1), height * (oy + 1), 0)))}


def source_visibility(ref, q, perspective=False, view_origin=None):
    # Published v4.3.2 object.cc BKE_object_empty_image_* computational
    # predicates. This is a source-backed visibility oracle, not GPU output:
    # https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/object.cc
    frame = ref["showPerspective" if perspective else "showOrthographic"]
    if not frame:
        return False
    world = Matrix(ref["matrixWorld"])
    camera_z = q @ Vector((0, 0, 1))
    normal = world.col[2].to_3d()
    view_dir = Vector(view_origin) - world.translation if perspective else camera_z
    dot = normal.dot(view_dir)
    eps = 0.0 if perspective else 1e-5
    if ref["side"] == "FRONT" and dot < eps:
        return False
    if ref["side"] == "BACK" and dot > -eps:
        return False
    if ref["onlyAxisAligned"]:
        d = normal.normalized()
        if (d - d.dot(camera_z) * camera_z).length_squared > 1e-5:
            return False
    return ref["color"][3] > 0 or not ref["useAlpha"]


def run_oracle():
    axes = native_axes()
    # Shift the perspective camera independently of its orientation; this
    # distinguishes Blender's point-of-view-side test from its direction-based
    # axis lock. Include a near-aligned and a slightly off-axis camera.
    perspective_cameras = {axis: (q, q @ Vector((4, 0, 11))) for axis, q in axes.items()}
    perspective_cameras["FRONT_NEAR"] = (axes["FRONT"] @ Euler((0.001, 0, 0)).to_quaternion(),
                                  Vector((4, -10, 1)))
    perspective_cameras["FRONT_TILTED"] = (axes["FRONT"] @ Euler((0.01, 0, 0)).to_quaternion(),
                                    Vector((4, -10, 1)))
    def samples(ref):
        return {key: source_visibility(ref, q, True, pos)
                for key, (q, pos) in perspective_cameras.items()}

    baseline = state()
    out = {
        "nativeAxes": {k: [list(q @ Vector(v)) for v in
                          ((1, 0, 0), (0, 1, 0), (0, 0, 1))] for k, q in axes.items()},
        "baseline": baseline,
        "perspectiveCameras": {k: {
            "axes": [list(q @ Vector(v)) for v in ((1,0,0),(0,1,0),(0,0,1))],
            "origin": list(origin),
        } for k, (q, origin) in perspective_cameras.items()},
        "perspectiveVisible": {k: samples(baseline["referenceImages"][k])
                               for k in ("Front Blueprint", "Right Blueprint", "Back Blueprint")},
        "updates": [],
        "planes": {k: source_plane(baseline["referenceImages"][k])
                   for k in ("Front Blueprint", "Right Blueprint", "Back Blueprint")},
        "orthographicVisible": {
            k: {axis: source_visibility(baseline["referenceImages"][k], q)
                for axis, q in axes.items()}
            for k in ("Front Blueprint", "Right Blueprint", "Back Blueprint")
        },
    }
    cases = [
        ("Front Blueprint", "FRONT", "FRONT", "FRONT", True, True, True),
        ("Front Blueprint", "RIGHT", "BACK", "BACK", False, True, True),
        ("Front Blueprint", "BACK", "DEFAULT", "DOUBLE_SIDED", True, False, False),
        ("Front Blueprint", "LEFT", "DEFAULT", "FRONT", False, False, True),
        ("Front Blueprint", "TOP", "BACK", "DOUBLE_SIDED", True, True, False),
        ("Front Blueprint", "BOTTOM", "FRONT", "FRONT", True, True, True),
        ("Right Blueprint", "FRONT", "DEFAULT", "BACK", True, True, False),
        ("Back Blueprint", "RIGHT", "DEFAULT", "BACK", True, False, True),
        ("Parented Blueprint", None, "FRONT", "BACK", False, True, False),
        ("Rotation Locked", None, "BACK", "BACK", True, True, True),
        ("Constrained Blueprint", None, "FRONT", "FRONT", True, False, True),
    ]
    for obj, preset, depth, side, perspective, ortho, axis_only in cases:
        vals = dict(depth=depth, side=side, showPerspective=perspective,
                    showOrthographic=ortho, onlyAxisAligned=axis_only,
                    orientation=preset)
        old = image_view(bpy.data.objects[obj])
        native = update(obj, axes.get(preset), vals)
        assert all(native[k] == vals[k] for k in DISPLAY_NAMES)
        assert native["image"] == old["image"]
        assert native["location"] == old["location"] and native["scale"] == old["scale"]
        if preset is None:
            assert native["matrixWorld"] == old["matrixWorld"]
        out["updates"].append({"object": obj, "options": vals, "native": native,
                               "plane": source_plane(native),
                               "orthographicVisible": {axis: source_visibility(native, q)
                                                       for axis, q in axes.items()},
                               "perspectiveVisible": samples(native)})
    return out


def main():
    mode, *args = sys.argv[sys.argv.index("--") + 1:]
    if mode == "create":
        create_fixture(*map(Path, args))
    elif mode in ("oracle", "inspect"):
        report, = map(Path, args)
        data = run_oracle() if mode == "oracle" else state()
        report.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False), encoding="utf8")
    else:
        raise ValueError("unknown verifier mode")


if __name__ == "__main__":
    main()
