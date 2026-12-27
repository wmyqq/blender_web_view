"""Independent real Blender verification for the KEY-01 leaf.

Run with:
  blender -b --factory-startup --python-exit-code 1 \
    --python test/modules/key-01/verify_native_shape_keys.py

Set KEY01_MODULE to an alternate leaf file for isolated worktrees. This script
calls the leaf directly: no app route, browser, or revision journal is assumed.
"""
import hashlib
import importlib.util
import os
from pathlib import Path
import tempfile

import bpy


ROOT = Path(__file__).resolve().parents[3]
MODULE = Path(os.environ.get("KEY01_MODULE", ROOT / "server/modules/key-01/shape_keys.py"))
spec = importlib.util.spec_from_file_location("key01_leaf", MODULE)
leaf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(leaf)


def point_data(points):
    return tuple(tuple(float(v) for v in point.co) for point in points)


def key_state(obj):
    keys = obj.data.shape_keys
    if keys is None:
        return None
    return (
        keys.name, keys.use_relative, keys.reference_key.name, keys.eval_time,
        obj.active_shape_key_index,
        tuple(
            (k.name, k.relative_key.name if k.relative_key else None, point_data(k.data),
             k.value, k.slider_min, k.slider_max, k.mute, k.vertex_group,
             k.interpolation)
            for k in keys.key_blocks
        ),
    )


def mesh_state(obj):
    mesh = obj.data
    return (
        point_data(mesh.vertices), tuple(tuple(e.vertices) for e in mesh.edges),
        tuple(tuple(p.vertices) for p in mesh.polygons),
        tuple((p.material_index, p.use_smooth) for p in mesh.polygons),
        tuple((e.use_seam, e.use_edge_sharp) for e in mesh.edges),
        tuple((layer.name, tuple(tuple(e.uv) for e in layer.data))
              for layer in mesh.uv_layers),
        tuple(slot.material.name if slot.material else None for slot in obj.material_slots),
        tuple((m.name, m.type) for m in obj.modifiers),
        tuple(tuple(row) for row in obj.matrix_world),
        tuple(g.name for g in obj.vertex_groups),
        tuple((v.index, tuple((g.group, g.weight) for g in v.groups)) for v in mesh.vertices),
        obj.get("fixture"),
    )


def scene_state():
    bpy.context.view_layer.update()
    state = {}
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            state[obj.name] = (mesh_state(obj), key_state(obj))
        else:
            state[obj.name] = (obj.type, tuple(tuple(row) for row in obj.matrix_world))
    return (
        tuple(sorted(state.items())), tuple(sorted(bpy.data.meshes.keys())),
        tuple(sorted(bpy.data.shape_keys.keys())),
        tuple(sorted(o.name for o in bpy.context.selected_objects)),
        bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
    )


def file_hash(file):
    return hashlib.sha256(Path(file).read_bytes()).hexdigest()


def fixture(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (2, 0, 0), (2.7, 1.3, .2), (0, 1, 0),
                      (3, 1, .6)], [], [(0, 1, 2, 3), (1, 4, 2)])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (1.5, -2.75, 3.125)
    obj.rotation_euler = (.1, -.3, .2)
    obj.scale = (.85, 1.2, 1.5)
    obj["fixture"] = "KEY-01 must not alter unrelated metadata"
    group = obj.vertex_groups.new(name="Mask")
    group.add([1, 3], .65, "REPLACE")
    uv = mesh.uv_layers.new(name="保留 UV")
    for i, corner in enumerate(uv.data):
        corner.uv = (.13 * i, .1 - .079 * i)
    mesh.materials.append(bpy.data.materials.get("Fixture Mat") or bpy.data.materials.new("Fixture Mat"))
    mesh.polygons[1].use_smooth = True
    mesh.edges[0].use_seam = True
    mesh.edges[-1].use_edge_sharp = True
    obj.modifiers.new("Preserved mirror", "MIRROR")
    mesh.update()
    bpy.context.view_layer.update()
    return obj


def activate(obj):
    for other in bpy.context.selected_objects:
        other.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()


def metadata(obj):
    result = leaf.inspect_shape_keys(obj)
    if obj.type != "MESH":
        assert result is None
        return result
    assert isinstance(result, dict), repr(result)
    assert {"basis", "active", "useRelative", "keys", "editable", "block"} <= result.keys(), repr(result)
    assert isinstance(result["editable"], bool)
    assert isinstance(result["useRelative"], bool)
    keys = obj.data.shape_keys
    if keys is None:
        assert result["basis"] is None and result["active"] is None and result["keys"] == []
        return result
    assert result["basis"] == keys.reference_key.name
    assert result["active"] == (obj.active_shape_key.name if obj.active_shape_key else None)
    assert result["useRelative"] is keys.use_relative
    assert len(result["keys"]) == len(keys.key_blocks)
    for data, key in zip(result["keys"], keys.key_blocks):
        assert data["name"] == key.name
        assert data["relativeKey"] == (key.relative_key.name if key.relative_key else None)
        assert data["isBasis"] == (key == keys.reference_key)
        assert abs(data["value"] - key.value) < 1e-6
        assert abs(data["sliderMin"] - key.slider_min) < 1e-6
        assert abs(data["sliderMax"] - key.slider_max) < 1e-6
        assert data["mute"] == key.mute
    return result


def reject(obj, handler, payload):
    before = scene_state()
    try:
        handler(obj, payload)
    except (ValueError, TypeError, RuntimeError) as err:
        assert str(err), repr(err)
    else:
        raise AssertionError("Invalid mutation accepted: " + repr(payload))
    assert scene_state() == before, "Rejected mutation modified Blender state: " + repr(payload)


def store(path):
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    assert result == {"FINISHED"} and path.exists()


def reopen(path):
    result = bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
    assert result == {"FINISHED"}
    bpy.context.view_layer.update()


def assert_create_rename_read():
    obj = fixture("KEY01 Editable")
    activate(obj)
    bystander = bpy.data.objects["Cube"]
    bystander_source = mesh_state(bystander), key_state(bystander)
    geometry = mesh_state(obj)
    scene_before = scene_state()
    initial = metadata(obj)
    assert initial["editable"] is True and initial["block"] is None
    assert scene_state() == scene_before, "Inspection created or changed native keys"

    for bad in ({}, {"name": None}, {"name": True}, {"name": ""},
                {"name": " lead"}, {"name": "trail "}, {"name": "bad\nname"},
                {"name": "a" * 64}, {"name": "中" * 22},
                {"name": "Good", "value": .5}, {"name": "Good", "confirm": False}):
        reject(obj, leaf.create_shape_key, bad)
    print("PASS initial read + malformed and cancel-like payload rejection without mutation")

    result = leaf.create_shape_key(obj, {"name": "眨眼"})
    assert result == metadata(obj)
    keys = obj.data.shape_keys.key_blocks
    assert list(keys.keys()) == ["Basis", "眨眼"]
    assert keys["眨眼"].relative_key == keys["Basis"] == obj.data.shape_keys.reference_key
    assert point_data(keys["Basis"].data) == geometry[0] == point_data(keys["眨眼"].data)
    assert mesh_state(obj) == geometry
    assert (mesh_state(bystander), key_state(bystander)) == bystander_source
    print("PASS native implicit Basis and relative key creation preserves geometry and bystander")

    # New relative key must use un-deformed Basis even when another existing
    # key contributes real evaluated geometry. Set native RNA directly only
    # to create the test input; KEY-01 is not responsible for editing values.
    keys["眨眼"].data[2].co.z += .625
    keys["眨眼"].value = .8
    keys["眨眼"].slider_min = -.5
    keys["眨眼"].slider_max = 1.5
    keys["眨眼"].vertex_group = "Mask"
    keys["眨眼"].mute = False
    bpy.context.view_layer.update()
    basis_geometry = point_data(keys["Basis"].data)
    existing = key_state(obj)[-1]
    created = leaf.create_shape_key(obj, {"name": "Smile"})
    assert created == metadata(obj)
    keys = obj.data.shape_keys.key_blocks
    assert key_state(obj)[-1][:-1] == existing
    assert point_data(keys["Smile"].data) == basis_geometry
    assert keys["Smile"].relative_key == keys["Basis"]
    # Existing native references must follow a rename of the referred key,
    # without moving positions or altering unrelated keys.
    keys["Smile"].relative_key = keys["眨眼"]
    before_rename = key_state(obj)
    result = leaf.rename_shape_key(obj, {"key": "眨眼", "newName": "Blink"})
    assert result == metadata(obj)
    keys = obj.data.shape_keys.key_blocks
    after_rename = key_state(obj)
    assert list(keys.keys()) == ["Basis", "Blink", "Smile"]
    assert keys["Smile"].relative_key == keys["Blink"]
    assert after_rename[-1][0] == before_rename[-1][0]
    assert after_rename[-1][1][2:] == before_rename[-1][1][2:]
    assert after_rename[-1][2][2:] == before_rename[-1][2][2:]
    assert mesh_state(obj) == geometry
    print("PASS second key uses Basis (not current mix); rename preserves native references, coordinates and other mesh data")

    # The Basis name is a label, not the underlying reference identity.
    # Renaming the real Basis must update relative-key name projections while
    # retaining the existing reference datablock (including native coordinates).
    base_before = key_state(obj)
    basis_pointer = keys["Basis"].as_pointer()
    assert leaf.rename_shape_key(obj, {"key": "Basis", "newName": "Reference"}) == metadata(obj)
    keys = obj.data.shape_keys.key_blocks
    assert obj.data.shape_keys.reference_key.as_pointer() == basis_pointer
    assert keys["Blink"].relative_key == keys["Reference"]
    assert keys["Smile"].relative_key == keys["Blink"]
    assert key_state(obj)[-1][0][2:] == base_before[-1][0][2:]
    assert leaf.rename_shape_key(obj, {"key": "Reference", "newName": "Basis"}) == metadata(obj)
    assert key_state(obj) == base_before
    print("PASS Basis rename preserves reference identity and downstream relationships")

    for bad in ({"name": "Basis"}, {"name": "Blink"}, {"name": "Smile"}):
        reject(obj, leaf.create_shape_key, bad)
    for bad in ({}, {"key": "Blink"}, {"key": "Missing", "newName": "New"},
                {"key": "Basis", "newName": "Smile"}, {"key": "Blink", "newName": "Blink"},
                {"key": "Blink", "newName": "Smile"}, {"key": "Blink", "newName": "Bad\x00"},
                {"key": "Blink", "newName": "New", "confirm": False}):
        reject(obj, leaf.rename_shape_key, bad)
    print("PASS duplicate, stale target, name collision and no-op rename are rejected")

    explicit = fixture("KEY01 Explicit Basis")
    activate(explicit)
    assert leaf.create_shape_key(explicit, {"name": "Basis"}) == metadata(explicit)
    assert list(explicit.data.shape_keys.key_blocks.keys()) == ["Basis"]
    assert leaf.rename_shape_key(explicit, {"key": "Basis", "newName": "Original Reference"}) == metadata(explicit)
    # An unused literal Basis label is allowed as an ordinary new relative key
    # if the true reference now has another name.
    assert leaf.create_shape_key(explicit, {"name": "Basis"}) == metadata(explicit)
    explicit_keys = explicit.data.shape_keys.key_blocks
    assert explicit.data.shape_keys.reference_key.name == "Original Reference"
    assert explicit_keys["Basis"].relative_key == explicit_keys["Original Reference"]
    utf8_limit = "中" * 21
    assert leaf.create_shape_key(explicit, {"name": utf8_limit}) == metadata(explicit)
    assert explicit.data.shape_keys.key_blocks.get(utf8_limit) is not None
    print("PASS explicit Basis-only creation, ordinary Basis label after reference rename, and 63-byte UTF-8 name")
    return obj


def assert_unsupported():
    cube = bpy.data.objects["Cube"]
    # The blocker must be reported by real native inspection and enforced
    # by mutation; both create and rename rejection preserve every mesh.
    fixtures = []
    obj = fixture("KEY01 Shared")
    activate(obj)
    obj.shape_key_add(name="Basis", from_mix=False)
    obj.shape_key_add(name="Old", from_mix=False)
    shared = obj.copy()
    shared.name = "KEY01 Shared Bystander"
    bpy.context.scene.collection.objects.link(shared)
    fixtures.append(obj)

    for kind in ("Absolute", "Hidden", "Select Lock", "Driven"):
        obj = fixture("KEY01 " + kind)
        activate(obj)
        obj.shape_key_add(name="Basis", from_mix=False)
        old = obj.shape_key_add(name="Old", from_mix=False)
        if kind == "Absolute":
            obj.data.shape_keys.use_relative = False
        elif kind == "Hidden":
            obj.hide_set(True)
        elif kind == "Select Lock":
            obj.hide_select = True
        else:
            fcurve = old.driver_add("value")
            fcurve.driver.expression = "0.25"
        fixtures.append(obj)

    for obj in fixtures:
        if not obj.hide_get() and not obj.hide_select:
            activate(obj)
        assert metadata(obj)["editable"] is False and metadata(obj)["block"], obj.name
        reject(obj, leaf.create_shape_key, {"name": "New"})
        reject(obj, leaf.rename_shape_key, {"key": "Old", "newName": "New"})
    # A direct native dependency can exist even when obj, mesh and keys
    # individually have simple local ownership; guard against hidden name
    # dependencies instead of mutating external users.
    dependency_target = fixture("KEY01 Dependency Target")
    activate(dependency_target)
    dependency_target.shape_key_add(name="Basis", from_mix=False)
    dependency_target.shape_key_add(name="Old", from_mix=False)
    dependent = fixture("KEY01 Dependency Consumer")
    boolean = dependent.modifiers.new("External object reference", "BOOLEAN")
    boolean.object = dependency_target
    bpy.context.view_layer.update()
    assert dependency_target in bpy.data.user_map(subset={dependency_target})
    assert dependent in bpy.data.user_map(subset={dependency_target})[dependency_target]
    assert metadata(dependency_target)["editable"] is False
    reject(dependency_target, leaf.create_shape_key, {"name": "New"})
    reject(dependency_target, leaf.rename_shape_key, {"key": "Old", "newName": "New"})
    print("PASS live external native ID dependency is blocked before mutation")

    camera = bpy.data.objects["Camera"]
    assert metadata(camera) is None
    reject(camera, leaf.create_shape_key, {"name": "New"})
    reject(camera, leaf.rename_shape_key, {"key": "Old", "newName": "New"})
    print("PASS shared, absolute, hidden/select-locked, driven and nonmesh targets rejected")

    # Genuine edit mode is not a valid mutation target under this leaf.
    activate(cube)
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert metadata(cube)["editable"] is False
        reject(cube, leaf.create_shape_key, {"name": "New"})
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    print("PASS genuine Blender edit-mode mutation rejected")


def assert_native_reopen_and_checkpoint(obj):
    activate(obj)
    with tempfile.TemporaryDirectory(prefix="key01-native-") as folder:
        folder = Path(folder)
        original_path = folder / "baseline.blend"
        edited_path = folder / "edited.blend"
        original_key_state = key_state(obj)
        original_geometry = mesh_state(obj)
        baseline = scene_state()
        source_name = obj.name
        store(original_path)
        original_hash = file_hash(original_path)

        # Cancel is represented by a read without a mutation. Real HTTP
        # cancel/expiry/undo is not wired to this leaf and cannot be proven here.
        before = scene_state()
        assert metadata(obj)["editable"] is True
        assert scene_state() == before and file_hash(original_path) == original_hash
        reject(obj, leaf.rename_shape_key, {"key": "Absent", "newName": "New"})
        assert file_hash(original_path) == original_hash

        leaf.rename_shape_key(obj, {"key": "Blink", "newName": "Blink Final"})
        expected = key_state(obj)
        assert expected != original_key_state
        store(edited_path)
        edited_hash = file_hash(edited_path)
        assert edited_hash != original_hash and file_hash(original_path) == original_hash
        reopen(edited_path)
        actual = bpy.data.objects[source_name]
        assert key_state(actual) == expected and mesh_state(actual) == original_geometry
        assert metadata(actual)["keys"][1]["name"] == "Blink Final"
        assert file_hash(edited_path) == edited_hash
        print("PASS real compressed .blend save/reopen retains exact native relative keys and mesh")

        # Check native checkpoint restore: independent prior version stays
        # byte-identical and restores native keys/metadata. This is not an HTTP
        # or revision-journal undo acceptance test.
        reopen(original_path)
        actual = bpy.data.objects[source_name]
        assert key_state(actual) == original_key_state and mesh_state(actual) == original_geometry
        assert metadata(actual)["keys"][1]["name"] == "Blink"
        assert file_hash(original_path) == original_hash and file_hash(edited_path) == edited_hash
        assert scene_state() == baseline
        print("PASS untouched baseline checkpoint reopens to exact original native data; no-file-write cancel/reject")


def assert_linked_rejected():
    local = fixture("KEY01 Native Library Fixture")
    activate(local)
    local.shape_key_add(name="Basis", from_mix=False)
    local.shape_key_add(name="Old", from_mix=False)
    with tempfile.TemporaryDirectory(prefix="key01-library-") as folder:
        lib_path = Path(folder) / "foreign.blend"
        bpy.data.libraries.write(str(lib_path), {local})
        with bpy.data.libraries.load(str(lib_path), link=True) as (data_from, data_to):
            assert local.name in data_from.objects
            data_to.objects = [local.name]
        linked = next(o for o in data_to.objects if o and o.library)
        bpy.context.scene.collection.objects.link(linked)
        bpy.context.view_layer.update()
        assert linked.library is not None
        assert metadata(linked)["editable"] is False and metadata(linked)["block"]
        reject(linked, leaf.create_shape_key, {"name": "New"})
        reject(linked, leaf.rename_shape_key, {"key": "Old", "newName": "New"})
    print("PASS native externally linked Library object is read-only")


if __name__ == "__main__":
    print("KEY01 Blender", bpy.app.version_string)
    obj = assert_create_rename_read()
    assert_unsupported()
    assert_native_reopen_and_checkpoint(obj)
    assert_linked_rejected()
    print("KEY01_NATIVE_PASS")
