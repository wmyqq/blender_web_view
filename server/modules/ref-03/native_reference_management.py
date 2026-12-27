"""REF-03: native Blender IMAGE Empty transforms, restrictions and hierarchy.

The worker is responsible for authenticated exact-name lookup, revision,
checkpoint and Undo. This module only changes native target Object RNA / Base
visibility. It never opens, decodes, replaces or repacks an Image.
"""

from math import atan2, hypot, isclose, isfinite, pi, sqrt

import bpy
from mathutils import Matrix, Quaternion, Vector


_EULER_MODES = {"XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"}
_TRANSFORM = {"location", "rotation", "scale"}
_FLAGS = {
    "lockLocation": "lock_location",
    "lockRotation": "lock_rotation",
    "lockScale": "lock_scale",
    "lockRotationW": "lock_rotation_w",
    "lockRotations4D": "lock_rotations_4d",
    "hideSelect": "hide_select",
}
_TRIPLETS = {"lockLocation", "lockRotation", "lockScale"}
_TRANSFORM_PROPS = ("location", "rotation_euler", "rotation_quaternion",
                    "rotation_axis_angle", "scale")
_PARENT_PROPS = ("parent", "parent_type", "matrix_parent_inverse")
_LIMIT = 10000.0
_MIN_SCALE = .0001
_QUAT_TOL = 1e-5
_CHANNEL_TOL = 1e-6
_MATRIX_TOL = 2e-5


def _need(condition, message):
    if not condition:
        raise ValueError("参考图像管理：" + message)


def _local_writable(value):
    return bool(value is not None and value.is_editable and value.library is None
                and value.override_library is None and not value.is_evaluated
                and not value.is_runtime_data and not value.is_missing)


def _writable(ob, props):
    return not any(ob.is_property_readonly(prop) for prop in props)


def _finite(values):
    return all(isfinite(n) for n in values)


def _matrix_finite(matrix):
    return _finite(n for row in matrix for n in row)


def _close_matrix(a, b, tol=_MATRIX_TOL):
    return all(isclose(aa, bb, rel_tol=tol, abs_tol=tol)
               for row, rr in zip(a, b) for aa, bb in zip(row, rr))


def _inverse(matrix):
    if not _matrix_finite(matrix):
        return None
    try:
        inv = matrix.inverted()
    except (ValueError, OverflowError):
        return None
    identity = Matrix.Identity(4)
    return inv if (_matrix_finite(inv)
                   and _close_matrix(matrix @ inv, identity)
                   and _close_matrix(inv @ matrix, identity)) else None


def _rotation_channel(ob):
    if ob.rotation_mode == "QUATERNION":
        return "rotation_quaternion"
    if ob.rotation_mode == "AXIS_ANGLE":
        return "rotation_axis_angle"
    return "rotation_euler"


def _unit(q):
    values = tuple(q)
    length = hypot(*values)
    _need(isfinite(length) and length > 0, "旋转四元数无效")
    return Quaternion(tuple(x / length for x in values))


def _native_quaternion(ob):
    if ob.rotation_mode == "QUATERNION":
        return _unit(ob.rotation_quaternion)
    if ob.rotation_mode == "AXIS_ANGLE":
        angle, *axis = ob.rotation_axis_angle
        _need(_finite((angle, *axis)), "原生轴角旋转无效")
        return Quaternion(axis, angle) if any(axis) else Quaternion()
    _need(_finite(ob.rotation_euler), "原生欧拉旋转无效")
    return ob.rotation_euler.to_quaternion()


def _same_rotation(a, b):
    # Compare orientations (q and -q are identical), not component signs.
    return _close_matrix(a.to_matrix(), b.to_matrix(), _CHANNEL_TOL)


def _locked_channels(new, old, locks, label, *, angle=False):
    result = list(new)
    axes = ("W", "X", "Y", "Z") if len(old) == 4 else ("X", "Y", "Z")
    for i, locked in enumerate(locks):
        if locked:
            _need(isclose(result[i], old[i], rel_tol=0, abs_tol=_CHANNEL_TOL if angle else 0),
                  label + " " + axes[i] + " 通道已锁定")
            result[i] = old[i]
    return tuple(result)


def _axis_angle_candidates(q, old_angle):
    # Native W can round to 1.0 while XYZ still encodes a small but real
    # rotation. atan2 preserves that angle instead of using acos(W).
    w, *xyz = q
    length = hypot(*xyz)
    angle = 2 * atan2(length, w)
    axis = tuple(v / length for v in xyz) if length else (0.0, 0.0, 1.0)
    # The unrotated angle has no unique axis. The previous authored axis can
    # still be used, so keep it available for the caller's lock validation.
    for sign in (1, -1):
        candidate = sign * angle
        turns = round((old_angle - candidate) / (2 * pi))
        for offset in (0, -1, 1):
            yield (candidate + (turns + offset) * 2 * pi, *(sign * v for v in axis))


def _planned_rotation(ob, requested):
    """Convert a unit orientation to the *current* native rotation mode.

    Euler locks are checked against the compatible native representation;
    native 4D mode locks actual W/XYZ channels without switching rotation mode.
    Non-Euler 3D locks use the compatible XYZ decomposition.
    """
    before = _native_quaternion(ob)
    channel = _rotation_channel(ob)
    old = tuple(getattr(ob, channel))
    if _same_rotation(before, requested):
        return channel, old

    axes = tuple(ob.lock_rotation)
    if ob.rotation_mode in _EULER_MODES:
        proposed = requested.to_euler(ob.rotation_mode, ob.rotation_euler)
        return channel, _locked_channels(proposed, old, axes, "旋转", angle=True)
    if not ob.lock_rotations_4d and any(axes):
        compatible = before.to_euler("XYZ")
        proposed = requested.to_euler("XYZ", compatible)
        _locked_channels(proposed, tuple(compatible), axes, "旋转", angle=True)

    locks = (bool(ob.lock_rotation_w), *axes) if ob.lock_rotations_4d else (False,) * 4
    if ob.rotation_mode == "QUATERNION":
        if requested.dot(Quaternion(old)) < 0:
            requested = -requested
        for candidate in (requested, -requested):
            try:
                return channel, _locked_channels(candidate, old, locks, "旋转", angle=True)
            except ValueError:
                continue
        raise ValueError("参考图像管理：四元数旋转通道已锁定")

    candidates = list(_axis_angle_candidates(requested, old[0]))
    if _same_rotation(requested, Quaternion()):
        candidates.append((round(old[0] / (2 * pi)) * 2 * pi, *old[1:]))
    candidates.sort(key=lambda vv: sum((v - p) ** 2 for v, p in zip(vv, old)))
    for candidate in candidates:
        try:
            return channel, _locked_channels(candidate, old, locks, "旋转", angle=True)
        except ValueError:
            continue
    raise ValueError("参考图像管理：轴角旋转通道已锁定")


def _descendants(ob):
    result = set()
    pending = list(ob.children)
    while pending:
        other = pending.pop()
        if other != ob and other not in result:
            result.add(other)
            pending.extend(other.children)
    return result


def _dependents(ob, owners):
    """Native reverse ID dependency graph including constraints and drivers.

    Collections may lead to collection instances via ID links. Scene itself
    owns objects but isn't a dependency for this local hierarchy operation.
    """
    result = {ob}
    pending = [ob]
    while pending:
        for owner in owners.get(pending.pop(), ()):
            if owner not in result and not isinstance(owner, bpy.types.Scene):
                result.add(owner)
                pending.append(owner)
    return result


def _neutral_moves(dependents, descendants, ob):
    # Transformed descendants move with their parent by design. Do not
    # silently change unrelated constraints, drivers or collection instances.
    return all(owner == ob or owner in descendants or isinstance(owner, bpy.types.Collection)
               for owner in dependents)


def _context(ob, reference_image_state, *, preview=False):
    if ob is None:
        return None
    layer = bpy.context.view_layer
    if layer.objects.get(ob.name) != ob:
        return None
    reference = reference_image_state(ob, preview=preview)
    if reference is None or not (ob.type == "EMPTY" and ob.empty_display_type == "IMAGE"):
        return None
    return layer, reference


def _base_editable(ob, reference, preview):
    # REF01 'editable' folds in visible/selectable. Do not use it here: the
    # exact name path must let users reveal and unlock even an unselectable Empty.
    return bool(not preview and bpy.context.mode == "OBJECT" and ob.mode == "OBJECT"
                and _local_writable(ob) and _local_writable(ob.data)
                and reference["packed"] and reference["dimensions"] is not None
                and (reference["format"], reference["mime"]) in
                {("PNG", "image/png"), ("JPEG", "image/jpeg")})


def _transform_context(ob, layer, base):
    return bool(base and ob.visible_get(view_layer=layer) and not ob.hide_select
                and ob in bpy.context.selectable_objects
                and ob.animation_data is None and len(ob.constraints) == 0
                and (ob.parent is None or ob.parent_type == "OBJECT")
                and _writable(ob, ("location", "scale", _rotation_channel(ob))))


def _parent_candidate(ob, candidate, layer, forbidden):
    return (candidate != ob.parent and candidate not in forbidden
            and candidate.mode == "OBJECT"
            and layer.objects.get(candidate.name) == candidate
            and _local_writable(candidate) and _inverse(candidate.matrix_world) is not None)


def reference_management_state(ob, reference_image_state, *, preview=False):
    """Flat native reference state, independent from display-only editability.

    Rotation is normalized WXYZ (object local, before parent/deltas). Euler
    objects also expose the precise authored radians rather than re-extracting
    a different but equivalent set of angles. Matrix is Blender Z-up row-major.
    """
    ctx = _context(ob, reference_image_state, preview=preview)
    if ctx is None:
        return None
    layer, reference = ctx
    raw = (*ob.location, *ob.scale)
    if not _finite(raw) or not _matrix_finite(ob.matrix_world):
        return None
    try:
        orientation = _native_quaternion(ob)
    except ValueError:
        return None

    base = _base_editable(ob, reference, preview)
    safe_transform = _transform_context(ob, layer, base)
    can_parent = safe_transform and _writable(ob, _PARENT_PROPS)
    movable, eligible = False, []
    if safe_transform:
        children = _descendants(ob)
        dependents = _dependents(ob, bpy.data.user_map()) | children
        movable = _neutral_moves(dependents, children, ob)
        can_parent = can_parent and movable
        if can_parent:
            eligible = [candidate.name for candidate in layer.objects
                        if _parent_candidate(ob, candidate, layer, dependents)]
            eligible.sort()
    return {
        "name": ob.name,
        "location": list(ob.location),
        "rotation": list(orientation),
        "rotationMode": ob.rotation_mode,
        "rotationEuler": list(ob.rotation_euler) if ob.rotation_mode in _EULER_MODES else None,
        "scale": list(ob.scale),
        "matrixWorld": [list(row) for row in ob.matrix_world],
        **{key: list(getattr(ob, prop)) if key in _TRIPLETS else bool(getattr(ob, prop))
           for key, prop in _FLAGS.items()},
        "hidden": bool(ob.hide_get(view_layer=layer)),
        "visible": bool(ob.visible_get(view_layer=layer)),
        "parent": ob.parent.name if ob.parent is not None else None,
        "eligibleParents": eligible,
        "canTransform": bool(movable),
        "canManageFlags": bool(base and _writable(ob, _FLAGS.values())),
        "canHide": base,
        "canParent": bool(can_parent),
    }


def _options(data):
    _need(type(data) is dict and type(data.get("action")) is str, "操作参数无效")
    action = data["action"]
    fields = set(data) - {"action"}
    if action == "transform":
        _need(bool(fields) and fields <= _TRANSFORM, "变换字段必须是位置、旋转或缩放")
    elif action == "flags":
        _need(bool(fields) and fields <= _FLAGS.keys(), "锁定设置包含未知字段")
        for key in fields:
            val = data[key]
            if key in _TRIPLETS:
                _need(type(val) is list and len(val) == 3 and all(type(x) is bool for x in val),
                      "轴锁定须包含三个布尔值")
            else:
                _need(type(val) is bool, "对象锁定设置须为布尔值")
    elif action == "visibility":
        _need(fields == {"hidden"} and type(data["hidden"]) is bool, "隐藏参数无效")
    elif action == "parent":
        _need(fields == {"parent", "keepWorld"} and type(data["keepWorld"]) is bool
              and (data["parent"] is None or type(data["parent"]) is str
                   and 0 < len(data["parent"].encode("utf-8", errors="replace")) <= 63),
              "父级名称或保持世界变换选项无效")
    else:
        _need(False, "未知操作")
    return action


def _vector(raw, length, bound, label):
    _need(type(raw) is list and len(raw) == length
          and all(type(n) in (int, float) and -bound <= n <= bound and isfinite(n) for n in raw),
          label)
    return raw


def _transform_plan(ob, data):
    plan = {}
    requested = None
    if "location" in data:
        xyz = Vector(_vector(data["location"], 3, _LIMIT, "位置必须为 ±10000 内的三个有限数"))
        plan["location"] = _locked_channels(xyz, tuple(ob.location), ob.lock_location, "位置")
    if "scale" in data:
        xyz = _vector(data["scale"], 3, _LIMIT, "缩放必须为 ±10000 内的三个有限数")
        _need(all(abs(num) >= _MIN_SCALE for num in xyz), "带符号缩放的每个轴绝对值至少为 0.0001")
        plan["scale"] = _locked_channels(Vector(xyz), tuple(ob.scale), ob.lock_scale, "缩放")
    if "rotation" in data:
        wxyz = _vector(data["rotation"], 4, 1 + _QUAT_TOL, "旋转必须为 WXYZ 单位四元数")
        _need(abs(sqrt(sum(n * n for n in wxyz)) - 1) <= _QUAT_TOL, "旋转必须为 WXYZ 单位四元数")
        requested = _unit(wxyz)
        prop, values = _planned_rotation(ob, requested)
        plan[prop] = values
    # RNA stores transforms as float32. Quantize before no-op checking.
    plan = {prop: tuple(Vector(val)) for prop, val in plan.items()}
    plan = {prop: val for prop, val in plan.items() if val != tuple(getattr(ob, prop))}
    return plan, requested


def _decompose_world(ob, world, basis):
    # Blender evaluates Object transforms as:
    #   T(location + delta_location) * R(delta) * R(rotation)
    #     * diag(scale * delta_scale)
    # Recover the active delta rotation from the authored native basis.
    # This preserves even AXIS_ANGLE delta rotation, which lacks a matching
    # public RNA axis-angle property in Blender 4.3.2.
    delta_scale = tuple(ob.delta_scale)
    effective_scale = tuple(s * d for s, d in zip(ob.scale, delta_scale))
    _need(_finite(effective_scale) and all(effective_scale), "不能分解奇异局部变换")
    delta_basis = Matrix(tuple(basis.col[i].to_3d() / value
                               for i, value in enumerate(effective_scale))).transposed()
    base_rotation = _native_quaternion(ob)
    delta_mat = delta_basis @ base_rotation.to_matrix().transposed()
    delta_rotation = _unit(delta_mat.to_quaternion())
    _need(_close_matrix(delta_mat, delta_rotation.to_matrix()), "原生增量旋转不可可靠分解")

    # Preserve the authored signed-scale pattern where mathematically possible.
    # When the world determinant flips, a sign must flip on one axis.
    columns = [world.col[i].to_3d() for i in range(3)]
    scale = [col.length * (-1 if old < 0 else 1) for col, old in zip(columns, effective_scale)]
    _need(_finite(scale) and all(scale), "不能分解奇异世界变换")
    if (world.to_3x3().determinant() < 0) != (scale[0] * scale[1] * scale[2] < 0):
        i = min(range(3), key=lambda j: abs(scale[j]))
        scale[i] = -scale[i]
    effective_rotation = _unit(Matrix(tuple(col / value for col, value in zip(columns, scale)))
                               .transposed().to_quaternion())
    rebuilt = Matrix.LocRotScale(world.translation, effective_rotation, Vector(scale))
    _need(_close_matrix(world, rebuilt), "世界变换含原生位置/旋转/缩放不能表达的剪切；请选择保持局部")

    location = world.translation - ob.delta_location
    base_scale = Vector(tuple(s / d for s, d in zip(scale, delta_scale)))
    _need(_finite((*location, *base_scale)) and all(base_scale), "所得局部变换为非有限或零缩放")
    local_rotation = _unit(delta_rotation.conjugated() @ effective_rotation)
    chan, values = _planned_rotation(ob, local_rotation)
    return {
        "location": _locked_channels(location, tuple(ob.location), ob.lock_location, "位置", angle=True),
        "scale": _locked_channels(base_scale, tuple(ob.scale), ob.lock_scale, "缩放", angle=True),
        chan: values,
    }


def _parent_plan(ob, new_parent, keep_world, world):
    basis = ob.matrix_basis.copy()
    inverse = Matrix.Identity(4)
    channels = {}
    if new_parent is not None:
        parent_world = new_parent.matrix_world.copy()
        invert_parent = _inverse(parent_world)
        _need(invert_parent is not None, "父级世界矩阵不可逆")
        if keep_world:
            invert_basis = _inverse(basis)
            _need(invert_basis is not None, "局部变换不可逆，不能保持世界变换")
            inverse = invert_parent @ world @ invert_basis
            _need(_matrix_finite(inverse)
                  and _close_matrix(parent_world @ inverse @ basis, world),
                  "父级逆矩阵无法可靠保持世界变换")
        expected = world if keep_world else parent_world @ basis
    else:
        expected = world if keep_world else basis
        if keep_world and not _close_matrix(basis, world):
            channels = _decompose_world(ob, world, basis)

    _need(_matrix_finite(expected), "所得世界变换非有限")
    return inverse, channels, expected


def _selection_state(ob, layer):
    return ob.select_get(view_layer=layer), layer.objects.active


def _restore_selection(ob, layer, saved):
    selected, active = saved
    if ob.select_get(view_layer=layer) != selected:
        ob.select_set(selected, view_layer=layer)
    if layer.objects.active != active:
        layer.objects.active = active


def manage_reference(ob, data, reference_image_state):
    """Apply one exact, sparse action, returning new native RNA readback."""
    action = _options(data)
    ctx = _context(ob, reference_image_state)
    _need(ctx is not None, "未找到当前视图层的有效参考图")
    layer, _ = ctx
    layer.update()
    before = reference_management_state(ob, reference_image_state)
    _need(before is not None, "原生目标属性无效")
    image = ob.data
    world = ob.matrix_world.copy()
    saved_selection = _selection_state(ob, layer)
    updates = {}
    prior = {}
    expected = world
    child_world = {}
    requested_q = None

    if action == "transform":
        _need(before["canTransform"], "需要可选、非约束、非动画且无外部变换依赖的本地已打包参考图")
        updates, requested_q = _transform_plan(ob, data)
        _need(bool(updates), "参考图变换没有改变")
        expected = None
    elif action == "flags":
        _need(before["canManageFlags"], "参考图锁定属性只读")
        updates = {_FLAGS[k]: tuple(data[k]) if k in _TRIPLETS else data[k]
                   for k in _FLAGS if k in data and data[k] != before[k]}
        _need(bool(updates), "参考图锁定状态没有改变")
    elif action == "visibility":
        _need(before["canHide"], "参考图视图层可见性只读")
        _need(data["hidden"] != before["hidden"], "参考图视图层可见性没有改变")
    else:
        _need(before["canParent"], "需要可选、非约束、非动画且无外部变换依赖的本地已打包参考图")
        name = data["parent"]
        _need(name != before["parent"], "参考图父级没有改变")
        _need(name is None or name in before["eligibleParents"],
              "指定父级无效、不可逆或会造成原生依赖循环")
        new_parent = layer.objects.get(name) if name is not None else None
        keep_world = data["keepWorld"]
        inverse, channels, expected = _parent_plan(ob, new_parent, keep_world, world)
        children = _descendants(ob)
        if keep_world:
            child_world = {child: child.matrix_world.copy() for child in children
                           if layer.objects.get(child.name) == child}
        updates = {"parent": new_parent, "parent_type": "OBJECT",
                   "matrix_parent_inverse": inverse, **channels}

    def read_property(attr):
        value = getattr(ob, attr)
        if attr in _TRANSFORM_PROPS or attr in (_FLAGS[key] for key in _TRIPLETS):
            return tuple(value)
        if attr == "matrix_parent_inverse":
            return value.copy()
        return value

    for attr in updates:
        prior[attr] = read_property(attr)

    try:
        for attr, value in updates.items():
            setattr(ob, attr, value)
        if action == "visibility":
            ob.hide_set(data["hidden"], view_layer=layer)
        layer.update()

        for attr, value in updates.items():
            actual = read_property(attr)
            if attr == "matrix_parent_inverse":
                match = _close_matrix(actual, value)
            elif attr in _TRANSFORM_PROPS:
                match = _close_matrix([actual], [value], _CHANNEL_TOL)
            else:
                match = actual == value
            _need(match, "原生参考图属性读回不一致")

        _need(ob.data == image and _matrix_finite(ob.matrix_world)
              and (expected is None or _close_matrix(ob.matrix_world, expected))
              and all(_close_matrix(child.matrix_world, old) for child, old in child_world.items())
              and (requested_q is None or _same_rotation(_native_quaternion(ob), requested_q)),
              "原生世界变换或依赖读回不一致")
        after = reference_management_state(ob, reference_image_state)
        _need(after is not None and after["hidden"] == data.get("hidden", before["hidden"]),
              "原生视图层隐藏状态读回不一致")
        return after
    except Exception:
        for attr, value in prior.items():
            setattr(ob, attr, value)
        if action == "visibility":
            ob.hide_set(before["hidden"], view_layer=layer)
        layer.update()
        _restore_selection(ob, layer, saved_selection)
        raise
