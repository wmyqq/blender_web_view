"""REF-02: native display metadata and six view-aligned IMAGE Empty presets.

This leaf only reads/writes native RNA on an existing packed reference image.
REF-01 supplies the safe still-image metadata reader and bytes route. The
existing worker owns revision fences, checkpoint save and journal rollback.
"""

from math import isclose, isfinite

import bpy
from mathutils import Matrix


# Columns: local image right (+X), image up (+Y), front-facing normal (+Z).
# Blender's view-aligned Empty creation uses inverse RegionView3D rotation.
_VIEW_AXES = {
    "FRONT": ((1, 0, 0), (0, 0, 1), (0, -1, 0)),
    "BACK": ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
    "RIGHT": ((0, 1, 0), (0, 0, 1), (1, 0, 0)),
    "LEFT": ((0, -1, 0), (0, 0, 1), (-1, 0, 0)),
    "TOP": ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
    "BOTTOM": ((1, 0, 0), (0, -1, 0), (0, 0, -1)),
}

_FLAGS = {
    "depth": "empty_image_depth",
    "side": "empty_image_side",
    "showPerspective": "show_empty_image_perspective",
    "showOrthographic": "show_empty_image_orthographic",
    "onlyAxisAligned": "show_empty_image_only_axis_aligned",
}
_DEPTHS = ("DEFAULT", "FRONT", "BACK")
_SIDES = ("DOUBLE_SIDED", "FRONT", "BACK")
_ALPHA_MODES = ("STRAIGHT", "PREMUL", "CHANNEL_PACKED", "NONE")
_FORMATS = {"PNG": "image/png", "JPEG": "image/jpeg"}
_EPS = 2e-6
_ORIENT_GUARD = "有父级、子物体、依赖、约束、动画、旋转锁或非标准增量变换时不能应用轴向预设"


def _need(condition, message):
    if not condition:
        raise ValueError("参考图像视口：" + message)


def _all_finite(numbers):
    return all(isfinite(n) for n in numbers)


def _close_matrix(a, b, n):
    return all(isclose(a[r][c], b[r][c], rel_tol=_EPS, abs_tol=_EPS)
               for r in range(n) for c in range(n))


def _axis_matrix(preset):
    return Matrix(_VIEW_AXES[preset]).transposed()


def _unshared_rotation(ob):
    delta_quat = tuple(ob.delta_rotation_quaternion)
    return (
        ob.parent is None
        and len(ob.constraints) == 0
        and all(x == 0.0 for x in ob.delta_rotation_euler)
        and delta_quat in ((1.0, 0.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 0.0))
        and tuple(ob.delta_scale) == (1.0, 1.0, 1.0)
    )


def _other_users(ob):
    # A linked collection owns the Empty by design. If another Object/ID
    # references it (e.g. a Boolean coordinate target, driver, or constraint),
    # moving its orientation can change unrelated evaluated scene content.
    # RNA constraint targets can be weak ID links: they need not increment
    # ob.users. Consult the native ID user map, including these dependencies.
    return any(not isinstance(owner, (bpy.types.Collection, bpy.types.Scene))
               for owner in bpy.data.user_map(subset={ob}).get(ob, ()))


def _orientation_editable(ob):
    return (
        _unshared_rotation(ob)
        and len(ob.children) == 0
        and ob.animation_data is None
        and not any(ob.lock_rotation)
        and not ob.lock_rotation_w
        and _all_finite(ob.scale)
        and all(abs(x) > _EPS for x in ob.scale)
        and not _other_users(ob)
    )


def _orientation(ob, world):
    # A safe root may have signed/non-uniform scale. Classify its authored
    # orientation after removing signed scale; rendering still uses the
    # unmodified world matrix and so preserves deliberate image mirroring.
    scale = (tuple(ob.scale) if _unshared_rotation(ob) else
             tuple(world.col[c].to_3d().length for c in range(3)))
    if not _all_finite(scale) or any(abs(n) <= _EPS for n in scale):
        return None
    basis = Matrix(tuple(tuple(world[r][c] / scale[c] for c in range(3))
                         for r in range(3)))
    for name in _VIEW_AXES:
        if _close_matrix(basis, _axis_matrix(name), 3):
            return name
    return None


def reference_viewport_state(ob, reference_image_state, *, preview=False):
    """Native world matrix, layer visibility and image drawing properties.

    Matrix values are four row-major rows (translation in column 3). Do not
    call Image.size, Image.pixels or load/reload: REF-01 can safely supply the
    resident or packed-header dimensions without resolving any external path.
    Unpacked/unsupported images may have metadata but must not become textures.
    """
    reference = reference_image_state(ob, preview=preview)
    if reference is None:
        return None

    layer = bpy.context.view_layer
    if layer.objects.get(ob.name) != ob:
        return None
    world = ob.matrix_world
    matrix_rows = [list(row) for row in world]
    aspect = list(ob.data.display_aspect)
    tint = list(ob.color[:3])
    alpha_mode = ob.data.alpha_mode

    # Even an imported corrupt/nonfinite Object must not poison the JSON
    # snapshot. Don't expose a texture if its display transform is unusable.
    if (not _all_finite(n for row in matrix_rows for n in row)
            or not _all_finite((*aspect, *tint))
            or any(n <= 0 for n in aspect)
            or alpha_mode not in _ALPHA_MODES):
        return None

    packed_still = (
        reference["packed"]
        and reference["dimensions"] is not None
        and reference["format"] in _FORMATS
        and reference["mime"] == _FORMATS[reference["format"]]
    )
    editable = bool(packed_still and reference["editable"]
                    and not any(ob.is_property_readonly(prop) for prop in _FLAGS.values()))
    return {
        **reference,
        "matrixWorld": matrix_rows,
        "displayAspect": aspect,
        "alphaMode": alpha_mode,
        "tint": tint,
        "inFront": bool(ob.show_in_front),
        "visible": bool(ob.visible_get(view_layer=layer)),
        "editable": editable,
        "orientation": _orientation(ob, world),
        "canOrient": bool(editable and _orientation_editable(ob)),
    }


def _options(data):
    _need(type(data) is dict and set(data) == set(_FLAGS) | {"orientation"},
          "参数不完整或包含不支持字段")
    _need(type(data["depth"]) is str and data["depth"] in _DEPTHS, "深度模式无效")
    _need(type(data["side"]) is str and data["side"] in _SIDES, "显示侧无效")
    _need(all(type(data[key]) is bool for key in
              ("showPerspective", "showOrthographic", "onlyAxisAligned")),
          "透视、正交和仅轴对齐必须为布尔值")
    value = data["orientation"]
    _need(value is None or type(value) is str and value in _VIEW_AXES,
          "视图轴向预设无效")


def _rotation_channel(ob):
    if ob.rotation_mode == "QUATERNION":
        return "rotation_quaternion"
    if ob.rotation_mode == "AXIS_ANGLE":
        return "rotation_axis_angle"
    return "rotation_euler"


def _set_orientation(ob, rotation, channel):
    quat = rotation.to_quaternion()
    if channel == "rotation_quaternion":
        ob.rotation_quaternion = quat
    elif channel == "rotation_axis_angle":
        axis, angle = quat.to_axis_angle()
        ob.rotation_axis_angle = (angle, *axis)
    else:
        # Preserve every existing object's authored Euler order.
        ob.rotation_euler = quat.to_euler(ob.rotation_mode)


def update_reference_viewport(ob, data, reference_image_state):
    """Change native IMAGE Empty visualization and optional view preset.

    Does not save, fetch or replace an image. A null orientation is purely a
    display-property update even for parented or constrained local references.
    """
    _options(data)
    before = reference_viewport_state(ob, reference_image_state)
    _need(before is not None and before["editable"] and before["visible"],
          "目标参考图不可修改；需要当前场景中可见且已打包的 PNG/JPEG")
    _need(not before["inFront"] or data["depth"] == before["depth"],
          "对象启用 In Front 时保留原有图像深度")
    preset = data["orientation"]
    rotate = preset is not None and preset != before["orientation"]
    if preset is not None:
        _need(before["canOrient"], _ORIENT_GUARD)
    flag_changed = any(data[key] != before[key] for key in _FLAGS)
    _need(flag_changed or rotate, "显示参数没有变化")

    old_flags = {key: getattr(ob, attr) for key, attr in _FLAGS.items()}
    expected = ob.matrix_world.copy()
    old_loc, old_scale = tuple(ob.location), tuple(ob.scale)
    old_image = ob.data
    channel = _rotation_channel(ob)
    old_rotation = tuple(getattr(ob, channel))
    layer = bpy.context.view_layer

    try:
        for key, attr in _FLAGS.items():
            if old_flags[key] != data[key]:
                setattr(ob, attr, data[key])

        if rotate:
            rotation = _axis_matrix(preset)
            for r in range(3):
                for c in range(3):
                    expected[r][c] = rotation[r][c] * old_scale[c]
            _set_orientation(ob, rotation, channel)
            layer.update()

        after = reference_viewport_state(ob, reference_image_state)
        # REF-01 kind is derived, not stored independently in Blender.
        changed_keys = set(_FLAGS) | {"kind"}
        expected_kind = ("BACKGROUND" if data["depth"] == "BACK" and
                         data["side"] == "FRONT" else "REFERENCE")
        if rotate:
            changed_keys |= {"matrixWorld", "orientation"}
        _need(after is not None
              and all(after[key] == data[key] for key in _FLAGS)
              and after["kind"] == expected_kind
              and all(after[key] == before[key] for key in before if key not in changed_keys)
              and ob.data == old_image
              and tuple(ob.location) == old_loc and tuple(ob.scale) == old_scale
              and (_close_matrix(after["matrixWorld"], expected, 4) if rotate else
                   after["matrixWorld"] == before["matrixWorld"])
              and (preset is None or preset == after["orientation"]),
              "原生属性或轴向读回不一致")
        return after
    except Exception:
        for key, attr in _FLAGS.items():
            if getattr(ob, attr) != old_flags[key]:
                setattr(ob, attr, old_flags[key])
        if rotate:
            setattr(ob, channel, old_rotation)
            layer.update()
        raise
