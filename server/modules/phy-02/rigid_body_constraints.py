"""Isolated PHY-02 adapter for Blender's native fixed and hinge constraints.

The caller owns the editable EMPTY carrier, its transform (including the
hinge's local Z axis), revision handling, and any file save/reopen. This
adapter accepts object references, never resolves a permissive string or
modifies the rigid bodies themselves. No cache operations or frame changes.
"""
import math
import struct


_TYPES = ("FIXED", "HINGE")
_REFS = ("object1", "object2")
_HINGE = ("use_limit_ang_z", "limit_ang_z_lower", "limit_ang_z_upper")
_FIELDS = ("type", *_REFS, *_HINGE)


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _editable_local(value):
    return (getattr(value, "is_editable", False)
            and getattr(value, "library", None) is None
            and getattr(value, "override_library", None) is None)


def _object_context(bpy, context, obj, kind, label, *, in_view_layer):
    _require(isinstance(obj, bpy.types.Object) and _editable_local(obj) and obj.type == kind,
             f"{label} must be an editable local {kind} object")
    _require(context.scene.objects.get(obj.name) == obj,
             f"{label} must be in the active scene")
    if in_view_layer:
        _require(context.view_layer.objects.get(obj.name) == obj,
                 f"{label} must be in the active view layer")
        _require(not obj.hide_select and obj.visible_get(view_layer=context.view_layer),
                 f"{label} must be selectable in the active view layer")
    _require(len(obj.users_scene) == 1, f"{label} must be a single-scene object")


def _native_property(owner, key, kind):
    field = owner.bl_rna.properties.get(key)
    _require(field is not None and field.type == kind and not field.is_readonly,
             f"Writable native {key} is unavailable in this Blender build")
    return field


def _angle(owner, key, value):
    field = _native_property(owner, key, "FLOAT")
    _require(type(value) in (float, int), f"{key} must be a finite angle in radians")
    try:
        value = float(value)
    except OverflowError:
        raise ValueError(f"{key} must be a finite angle in radians") from None
    _require(math.isfinite(value) and field.hard_min <= value <= field.hard_max,
             f"{key} is outside Blender's range [{field.hard_min:g}, {field.hard_max:g}] radians")
    try:
        native = struct.unpack("=f", struct.pack("=f", value))[0]
    except OverflowError:
        raise ValueError(f"{key} exceeds Blender's numeric range") from None
    _require(field.hard_min <= native <= field.hard_max, f"{key} exceeds Blender's native range")
    return native


def _isolated_constraint_collection(bpy, scene, world):
    collection = world.constraints
    if collection is None:
        return
    _require(_editable_local(collection) and collection != world.collection,
             "Expected a dedicated editable local constraints collection")
    for other in bpy.data.scenes:
        if other == scene:
            continue
        other_world = other.rigidbody_world
        _require(other_world is None or
                 (collection != other_world.constraints and collection != other_world.collection),
                 "Constraints collection must not be shared by another rigid-body world")
        _require(other.collection != collection and
                 all(child != collection for child in other.collection.children_recursive),
                 "Constraints collection must not be linked to another scene")


def _admit(bpy, carrier, settings):
    context = bpy.context
    _require(context.mode == "OBJECT", "Rigid-body constraints require Object mode")
    scene = context.scene
    _require(_editable_local(scene), "Expected an editable local scene")
    _object_context(bpy, context, carrier, "EMPTY", "Constraint carrier", in_view_layer=True)
    world = scene.rigidbody_world
    _require(world is not None and world.collection is not None,
             "Constraint requires a rigid-body world with participating bodies")
    _require(not world.point_cache.is_baked,
             "Baked rigid-body world is read-only to this adapter")
    _isolated_constraint_collection(bpy, scene, world)

    _require(isinstance(settings, dict) and bool(settings), "Expected a nonempty settings object")
    _require(all(isinstance(key, str) for key in settings), "Setting keys must be strings")
    extra = sorted(settings.keys() - set(_FIELDS))
    _require(not extra, "Unregistered constraint settings: " + ", ".join(extra))
    patch = dict(settings)
    current = carrier.rigid_body_constraint
    if current is not None:
        _require(current.type in _TYPES, "Only existing FIXED and HINGE constraints can be edited")
        _require(world.constraints is not None and world.constraints.objects.get(carrier.name) == carrier,
                 "Existing carrier is not registered with this rigid-body world")

    owner = bpy.types.RigidBodyConstraint
    native_type = _native_property(owner, "type", "ENUM")
    kind = patch.get("type", current.type if current is not None else None)
    _require(isinstance(kind, str) and kind in _TYPES
             and any(item.identifier == kind for item in native_type.enum_items),
             "Constraint type must be FIXED or HINGE")
    refs = []
    for key in _REFS:
        _native_property(owner, key, "POINTER")
        ref = patch.get(key, getattr(current, key) if current is not None else None)
        _object_context(bpy, context, ref, "MESH", key, in_view_layer=False)
        _require(ref.rigid_body is not None and ref.rigid_body.type in {"ACTIVE", "PASSIVE"}
                 and world.collection.objects.get(ref.name) == ref,
                 f"{key} must participate in the active rigid-body world")
        refs.append(ref)
    _require(refs[0] != refs[1], "Constraint needs two distinct rigid-body objects")

    if kind == "FIXED":
        _require(not any(key in patch for key in _HINGE), "Angular limits apply to HINGE only")
    else:
        _native_property(owner, _HINGE[0], "BOOLEAN")
        if _HINGE[0] in patch:
            _require(type(patch[_HINGE[0]]) is bool, f"{_HINGE[0]} must be a boolean")
        bounds = []
        for key in _HINGE[1:]:
            field = _native_property(owner, key, "FLOAT")
            value = patch.get(key, getattr(current, key) if current is not None else field.default)
            angle = _angle(owner, key, value)
            if key in patch:
                patch[key] = angle
            bounds.append(float(value))
        _require(bounds[0] <= bounds[1], "Hinge lower angle must not exceed its upper angle")
    return context, world, kind, patch


def _object_operator(context, operator, carrier, label, **args):
    layer = context.view_layer
    active = layer.objects.active
    selection = [(obj, obj.select_get(view_layer=layer)) for obj in layer.objects]
    try:
        # Native constraint_add reads view-layer active state, not merely
        # Python's active_object context override (Blender 4.3.2).
        for obj, selected in selection:
            if selected and obj != carrier:
                obj.select_set(False, view_layer=layer)
        if not carrier.select_get(view_layer=layer):
            carrier.select_set(True, view_layer=layer)
        layer.objects.active = carrier
        with context.temp_override(object=carrier, active_object=carrier,
                                   selected_objects=[carrier], selected_editable_objects=[carrier]):
            if not operator.poll():
                raise RuntimeError(f"Cannot invoke Blender {label} in this context")
            result = operator(**args)
            if "FINISHED" not in result:
                raise RuntimeError(f"Blender {label} did not finish: {sorted(result)}")
    finally:
        for obj, selected in selection:
            if obj.select_get(view_layer=layer) != selected:
                obj.select_set(selected, view_layer=layer)
        if layer.objects.active != active:
            layer.objects.active = active


def _set_fields(constraint, patch, *, new):
    previous = []
    # Set type/pointers before angle limits; enable limits last.
    try:
        for key in ("type", *_REFS, *_HINGE[1:], _HINGE[0]):
            if key in patch and not (new and key == "type"):
                previous.append((key, getattr(constraint, key)))
                setattr(constraint, key, patch[key])
    except Exception as error:
        if not new:
            try:
                for key, value in reversed(previous):
                    setattr(constraint, key, value)
            except Exception as rollback:
                raise RuntimeError("Native constraint update failed and rollback was incomplete") from rollback
        raise RuntimeError("Native constraint update failed") from error


def read_constraint(carrier):
    """Return saved RNA as plain values. Names are readback, not input IDs.

    This does not infer simulation participation or evaluate an axis; inspect
    the carrier's original transform for the native hinge axis.
    """
    constraint = carrier.rigid_body_constraint
    if constraint is None:
        return None
    return {
        "type": constraint.type,
        **{key: obj.name if (obj := getattr(constraint, key)) is not None else None for key in _REFS},
        **({key: getattr(constraint, key) for key in _HINGE} if constraint.type == "HINGE" else {}),
    }


def apply_constraint(bpy, carrier, settings):
    """Create or update a fixed or hinge constraint after full validation.

    Create with type, object1 and object2. Refs must be distinct, native mesh
    bodies directly registered with the same scene world. Use native local-Z
    radian limits for HINGE; absent limits retain the native defaults/current
    values. Existing detached constraints are not silently repaired. A native
    creation failure removes a newly created constraint best-effort but may
    leave Blender's new empty constraints collection. No .blend is written.
    """
    context, world, kind, patch = _admit(bpy, carrier, settings)
    new = carrier.rigid_body_constraint is None
    try:
        if new:
            _object_operator(context, bpy.ops.rigidbody.constraint_add, carrier,
                             "rigidbody.constraint_add", type=kind)
        constraint = carrier.rigid_body_constraint
        if (constraint is None or world.constraints is None
                or world.constraints.objects.get(carrier.name) != carrier):
            raise RuntimeError("Blender did not register the constraint carrier")
        _set_fields(constraint, patch, new=new)
    except Exception:
        if new and carrier.rigid_body_constraint is not None:
            try:
                _object_operator(context, bpy.ops.rigidbody.constraint_remove, carrier,
                                 "rigidbody.constraint_remove")
                if carrier.rigid_body_constraint is not None:
                    raise RuntimeError("New native constraint was not removed")
            except Exception as rollback:
                raise RuntimeError("Constraint addition failed and rollback was incomplete") from rollback
        raise
    return read_constraint(carrier)
