"""Isolated PHY-01 native adapter; caller supplies bpy and owns document edits/saving.

Object additions/removals use a temporary active-object and selection context.
The first native addition can create a world; removing a body retains its world.
Nothing here sets frames, bakes/frees cache, or configures constraints.
Native kinematic/enabled flags, margin, shape source, damping, sleep and
collision groups remain outside this first adapter. Body RNA presence is not
membership in the scene's simulation collection: existing detached bodies
are not silently linked back by a property edit.
"""
import math
import struct


_BODY_FIELDS = ("type", "mass", "friction", "restitution", "collision_shape")
_WORLD_FIELDS = ("time_scale", "substeps_per_frame", "solver_iterations")
_SCENE_FIELDS = ("gravity", "use_gravity")
_TYPES = {"ACTIVE", "PASSIVE"}
_SHAPES = {"BOX", "SPHERE", "CAPSULE", "CYLINDER", "CONE", "CONVEX_HULL", "MESH"}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _registered_patch(settings, fields):
    _require(isinstance(settings, dict) and bool(settings), "Expected a nonempty settings object")
    _require(all(isinstance(key, str) for key in settings), "Setting keys must be strings")
    extra = sorted(settings.keys() - set(fields))
    _require(not extra, "Unregistered settings: " + ", ".join(extra))
    return dict(settings)


def _native_property(owner, key):
    field = owner.bl_rna.properties.get(key)
    _require(field is not None, f"{key} is unavailable in this Blender build")
    _require(not field.is_readonly, f"{key} is read-only in this Blender build")
    return field


def _finite(value, label):
    # bool must not be implicitly accepted as a mass, coefficient, or gravity.
    _require(type(value) in (float, int), f"{label} must be a finite number")
    try:
        value = float(value)
    except OverflowError:
        raise ValueError(f"{label} must be a finite number") from None
    _require(math.isfinite(value), f"{label} must be a finite number")
    return value


def _float(owner, key, value, *, policy=None):
    field = _native_property(owner, key)
    value = _finite(value, key)
    if policy is not None:
        low, high = policy
        _require(low <= value <= high, f"{key} must be between {low:g} and {high:g} (adapter policy)")
    # Check the input itself before rounding. The exposed 0.001 kg minimum
    # is an exception when the RNA float32 limit rounds that decimal upward.
    minimum=field.hard_min
    if key == "mass" and math.isclose(minimum,.001,rel_tol=0,abs_tol=1e-9):
        minimum=.001
    _require(minimum <= value <= field.hard_max,
             f"{key} is outside Blender's range [{minimum:g}, {field.hard_max:g}]")
    try:
        native = struct.unpack("=f", struct.pack("=f", value))[0]
    except OverflowError:
        raise ValueError(f"{key} exceeds Blender's numeric range") from None
    _require(field.hard_min <= native <= field.hard_max,
             f"{key} is outside Blender's range [{field.hard_min:g}, {field.hard_max:g}]")
    return native


def _integer(owner, key, value):
    field = _native_property(owner, key)
    _require(type(value) is int and field.hard_min <= value <= field.hard_max,
             f"{key} must be an integer in [{field.hard_min}, {field.hard_max}]")
    return value


def _enum(owner, key, value, supported):
    field = _native_property(owner, key)
    _require(isinstance(value,str) and value in supported and
             any(item.identifier == value for item in field.enum_items),
             f"Unsupported rigid-body {key}")
    return value


def _editable_local(value):
    return (getattr(value,"is_editable",False) and getattr(value,"library",None) is None and
            getattr(value,"override_library",None) is None)


def _scene_context(bpy):
    context = bpy.context
    _require(context.mode == "OBJECT", "Rigid-body properties require Object mode")
    scene = context.scene
    _require(_editable_local(scene), "Expected an editable local scene")
    world = scene.rigidbody_world
    _require(world is None or not world.point_cache.is_baked, "Baked rigid-body world is read-only to this adapter")
    return context, scene


def _body_context(bpy, obj):
    context, scene = _scene_context(bpy)
    _require(_editable_local(obj) and getattr(obj,"type",None) == "MESH", "Expected an editable local mesh object")
    _require(scene.objects.get(obj.name) == obj and context.view_layer.objects.get(obj.name) == obj,
             "Rigid-body target must be in the current scene and view layer")
    # The rigid-body RNA lives on the Object datablock, not on the scene.
    # Editing a shared object here would also edit every other scene using it.
    _require(len(obj.users_scene) == 1, "Rigid-body edits require a single-scene object")
    return context, scene


def _native_operator(operator, label, **arguments):
    if not operator.poll():
        raise RuntimeError(f"Cannot invoke Blender {label} in this context")
    result = operator(**arguments)
    if "FINISHED" not in result:
        raise RuntimeError(f"Blender {label} did not finish: {sorted(result)}")


def _object_operator(context, operator, obj, label, **arguments):
    layer = context.view_layer
    active = layer.objects.active
    selection = [(item,item.select_get(view_layer=layer)) for item in layer.objects]
    try:
        with context.temp_override(object=obj,active_object=obj,
                                   selected_objects=[obj],selected_editable_objects=[obj]):
            _native_operator(operator,label,**arguments)
    finally:
        for item, selected in selection:
            if item.select_get(view_layer=layer) != selected:
                item.select_set(selected,view_layer=layer)
        if layer.objects.active != active:
            layer.objects.active = active


def _set_fields(patches):
    completed=[]
    try:
        for target,key,value in patches:
            old=getattr(target,key)
            completed.append((target,key,tuple(old) if key == "gravity" else old))
            setattr(target,key,value)
    except Exception as error:
        try:
            for target,key,old in reversed(completed):
                setattr(target,key,old)
        except Exception as rollback:
            raise RuntimeError("Native setting failed and rollback was incomplete") from rollback
        raise RuntimeError("Native setting failed; prior values were restored") from error


def read_body(obj):
    """Return native properties or None, without creating a body.

    Passive mass may be present in RNA readback but is not configurable here
    and is not a dynamic mass for a passive body. This reports stored RNA,
    not whether a particular scene's simulation collection contains the object.
    """
    body=obj.rigid_body
    return None if body is None else {key:getattr(body,key) for key in _BODY_FIELDS}


def apply_body(bpy,obj,settings):
    """Create or update a native body after validating the whole patch.

    A first addition requires explicit ACTIVE/PASSIVE type. Friction and
    restitution follow a conservative [0, 1] adapter policy even where RNA
    permits a larger value. Mass is supported for ACTIVE bodies only.
    """
    context,scene=_body_context(bpy,obj)
    data=_registered_patch(settings,_BODY_FIELDS)
    old_body=obj.rigid_body
    current_type=old_body.type if old_body is not None else None
    body_type=data.get("type",current_type)
    _require(body_type is not None,"A new rigid body requires explicit ACTIVE or PASSIVE type")
    owner=bpy.types.RigidBodyObject
    body_type=_enum(owner,"type",body_type,_TYPES)
    if "mass" in data:
        _require(body_type == "ACTIVE","Mass is configurable for ACTIVE bodies only")
        data["mass"]=_float(owner,"mass",data["mass"],policy=(.001,math.inf))
    for key in ("friction","restitution"):
        if key in data:
            data[key]=_float(owner,key,data[key],policy=(0,1))
    if "collision_shape" in data:
        data["collision_shape"]=_enum(owner,"collision_shape",data["collision_shape"],_SHAPES)
    new=old_body is None
    had_world=scene.rigidbody_world is not None
    try:
        if new:
            _object_operator(context,bpy.ops.rigidbody.object_add,obj,"rigidbody.object_add",type=body_type)
        if obj.rigid_body is None:
            raise RuntimeError("Blender did not create the target rigid body")
        _set_fields((obj.rigid_body,key,data[key]) for key in _BODY_FIELDS
                    if key in data and not (new and key == "type"))
    except Exception:
        if new:
            try:
                if obj.rigid_body is not None:
                    _object_operator(context,bpy.ops.rigidbody.object_remove,obj,"rigidbody.object_remove")
                if not had_world and scene.rigidbody_world is not None:
                    _native_operator(bpy.ops.rigidbody.world_remove,"rigidbody.world_remove")
            except Exception as rollback:
                raise RuntimeError("Rigid-body addition failed and rollback was incomplete") from rollback
        raise
    return read_body(obj)


def remove_body(bpy,obj):
    """Remove one native body, retaining its world; return False if none exists."""
    context,_=_body_context(bpy,obj)
    if obj.rigid_body is None:
        return False
    _object_operator(context,bpy.ops.rigidbody.object_remove,obj,"rigidbody.object_remove")
    if obj.rigid_body is not None:
        raise RuntimeError("Blender did not remove the target rigid body")
    return True


def read_world(scene):
    """Read scene/global settings without creating a world or touching playback."""
    world=scene.rigidbody_world
    return {"exists":world is not None,"gravity":list(scene.gravity),"use_gravity":scene.use_gravity,
            **{key:None if world is None else getattr(world,key) for key in _WORLD_FIELDS}}


def apply_world(bpy,settings):
    """Update the active scene/world. Pure scene gravity edits need no world."""
    _,scene=_scene_context(bpy)
    data=_registered_patch(settings,(*_SCENE_FIELDS,*_WORLD_FIELDS))
    if "gravity" in data:
        gravity=data["gravity"]
        _require(isinstance(gravity,(list,tuple)) and len(gravity) == 3,"Gravity needs three components")
        data["gravity"]=tuple(_float(bpy.types.Scene,"gravity",value) for value in gravity)
    if "use_gravity" in data:
        _native_property(bpy.types.Scene,"use_gravity")
        _require(type(data["use_gravity"]) is bool,"use_gravity must be a boolean")
    owner=bpy.types.RigidBodyWorld
    if "time_scale" in data:
        data["time_scale"]=_float(owner,"time_scale",data["time_scale"])
    for key in ("substeps_per_frame","solver_iterations"):
        if key in data:
            data[key]=_integer(owner,key,data[key])

    create=scene.rigidbody_world is None and any(key in data for key in _WORLD_FIELDS)
    try:
        if create:
            _native_operator(bpy.ops.rigidbody.world_add,"rigidbody.world_add")
            if scene.rigidbody_world is None:
                raise RuntimeError("Blender did not create a rigid-body world")
        edits=[(scene,key,data[key]) for key in _SCENE_FIELDS if key in data]
        edits.extend((scene.rigidbody_world,key,data[key]) for key in _WORLD_FIELDS if key in data)
        _set_fields(edits)
    except Exception:
        if create and scene.rigidbody_world is not None:
            try:
                _native_operator(bpy.ops.rigidbody.world_remove,"rigidbody.world_remove")
            except Exception as rollback:
                raise RuntimeError("Rigid-body world creation failed and rollback was incomplete") from rollback
        raise
    return read_world(scene)
