"""Independent native Blender KEY-02 verification.

blender -b --factory-startup --python-exit-code 1 --python test/modules/key-02/verify_native_shape_parameters.py

The fixture uses nonuniform coordinates, disconnected vertices and edges, and
multiple relative keys. It records native data independently of the module. For
worktree isolation, KEY02_MODULE may point to a different leaf file.
"""
import hashlib
import importlib.util
import os
from pathlib import Path
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/key-01"))
MODULE = Path(os.environ.get("KEY02_MODULE", ROOT / "server/modules/key-02/shape_parameters.py"))
spec = importlib.util.spec_from_file_location("key02_leaf", MODULE)
leaf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(leaf)


def coords(points):
    return tuple(tuple(float(v) for v in point.co) for point in points)


def topology(mesh):
    return (tuple(v.index for v in mesh.vertices),
            tuple((e.index, tuple(e.vertices)) for e in mesh.edges),
            tuple((p.index, tuple(p.vertices), tuple(p.loop_indices)) for p in mesh.polygons),
            tuple((loop.index, loop.vertex_index, loop.edge_index) for loop in mesh.loops))


def geometry(obj):
    mesh = obj.data
    return (
        coords(mesh.vertices), topology(mesh),
        tuple((p.material_index, p.use_smooth) for p in mesh.polygons),
        tuple((e.use_seam, e.use_edge_sharp) for e in mesh.edges),
        tuple((layer.name, tuple(tuple(item.uv) for item in layer.data)) for layer in mesh.uv_layers),
        tuple(slot.material.name if slot.material else None for slot in obj.material_slots),
        tuple((m.name, m.type, m.show_viewport, m.show_render) for m in obj.modifiers),
        tuple(tuple(row) for row in obj.matrix_world),
        tuple(g.name for g in obj.vertex_groups),
        tuple((v.index, tuple((g.group, g.weight) for g in v.groups)) for v in mesh.vertices),
        obj.get("fixture"),
    )


def key_coordinates(obj):
    keys = obj.data.shape_keys
    return tuple((k.name, coords(k.data), k.vertex_group, k.interpolation) for k in keys.key_blocks) if keys else ()


def key_values(obj):
    keys = obj.data.shape_keys
    if not keys:
        return None
    return (
        keys.name, keys.use_relative, keys.reference_key.name, keys.eval_time,
        obj.active_shape_key_index, obj.show_only_shape_key,
        tuple((k.name, k.relative_key.name if k.relative_key else None,
               k.value, k.slider_min, k.slider_max, k.mute) for k in keys.key_blocks),
    )


def scene_state():
    bpy.context.view_layer.update()
    state = {}
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            state[obj.name] = (geometry(obj), key_coordinates(obj), key_values(obj))
        else:
            state[obj.name] = (obj.type, tuple(tuple(row) for row in obj.matrix_world))
    return (
        tuple(sorted(state.items())), tuple(sorted(bpy.data.meshes.keys())),
        tuple(sorted(bpy.data.shape_keys.keys())),
        tuple(sorted(o.name for o in bpy.context.selected_objects)),
        bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
    )


def evaluated(obj):
    bpy.context.view_layer.update()
    evaluated_obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated_obj.to_mesh()
    try:
        return coords(mesh.vertices), topology(mesh)
    finally:
        evaluated_obj.to_mesh_clear()


def close_coords(actual, expected):
    assert len(actual) == len(expected), (len(actual), len(expected))
    for i, (actual_point, expected_point) in enumerate(zip(actual, expected)):
        assert len(actual_point) == len(expected_point) == 3
        for axis, (a, b) in enumerate(zip(actual_point, expected_point)):
            assert abs(a - b) < 2e-6, (i, axis, a, b)


def fixture(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (2, 0, 0), (2.7, 1.3, .2), (0, 1, 0),
                     (3, 1, .6), (5, 2, 0), (5, 3, .5), (8, 8, 8)],
                    [(5, 6)], [(0, 1, 2, 3), (1, 4, 2)])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (1.5, -2.75, 3.125)
    obj.rotation_euler = (.1, -.3, .2)
    obj.scale = (.85, 1.2, 1.5)
    obj["fixture"] = "KEY-02 must not alter unrelated metadata"
    group = obj.vertex_groups.new(name="Mask")
    group.add([1, 3], .65, "REPLACE")
    group.add([2], .33, "REPLACE")
    uv = mesh.uv_layers.new(name="保留 UV")
    for i, corner in enumerate(uv.data):
        corner.uv = (.13 * i, .1 - .079 * i)
    mesh.materials.append(bpy.data.materials.get("Fixture Mat") or bpy.data.materials.new("Fixture Mat"))
    mesh.polygons[1].use_smooth = True
    mesh.edges[0].use_seam = True
    mesh.edges[-1].use_edge_sharp = True
    mesh.update()
    basis = obj.shape_key_add(name="Original Reference", from_mix=False)
    grin = obj.shape_key_add(name="微笑", from_mix=False)
    bend = obj.shape_key_add(name="Bend", from_mix=False)
    tail = obj.shape_key_add(name="Tail", from_mix=False)
    grin.data[1].co.x += 1.125
    grin.data[2].co.z += .625
    grin.vertex_group = "Mask"
    bend.data[1].co.y -= .625
    bend.data[3].co.z += 1.875
    tail.data[6].co.x -= 1.25
    tail.data[7].co.z += 2.75
    obj.active_shape_key_index = 3
    bpy.context.view_layer.update()
    return obj


def activate(obj):
    for other in bpy.context.selected_objects:
        other.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()


def native_expected_coordinates(obj):
    """Manual Blender relative-key mix oracle including relative links and mask.
    Does not use the KEY-02 module or evaluated mesh to compute expected values.
    """
    keys = obj.data.shape_keys
    basis = keys.reference_key
    out = [list(p.co) for p in basis.data]
    for k in keys.key_blocks:
        if k == basis or k.mute or not k.value:
            continue
        group = obj.vertex_groups.get(k.vertex_group) if k.vertex_group else None
        for i, (point, relpoint) in enumerate(zip(k.data, k.relative_key.data)):
            factor = k.value
            if group is not None:
                matching = next((g.weight for g in obj.data.vertices[i].groups if g.group == group.index), 0)
                factor *= matching
            for axis in range(3):
                out[i][axis] += factor * (point.co[axis] - relpoint.co[axis])
    return tuple(tuple(p) for p in out)


def file_hash(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def store(path):
    bpy.context.preferences.filepaths.save_version = 0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True) == {"FINISHED"}
    assert path.exists()


def reopen(path):
    assert bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False) == {"FINISHED"}
    bpy.context.view_layer.update()


def inspect(obj):
    result = leaf.inspect_shape_parameters(obj)
    if obj.type != "MESH":
        assert result is None
        return result
    keys = obj.data.shape_keys
    assert isinstance(result, dict)
    assert {"basis", "active", "useRelative", "keys", "editable", "block"} <= result.keys()
    if keys is None:
        assert result["basis"] is None and result["keys"] == []
        return result
    assert result["basis"] == keys.reference_key.name
    assert result["active"] == (obj.active_shape_key.name if obj.active_shape_key else None)
    assert result["useRelative"] == keys.use_relative
    assert len(result["keys"]) == len(keys.key_blocks)
    for row, key in zip(result["keys"], keys.key_blocks):
        assert row["name"] == key.name
        assert row["relativeKey"] == (key.relative_key.name if key.relative_key else None)
        assert row["isBasis"] == (key == keys.reference_key)
        assert abs(row["value"] - key.value) < 1e-6
        assert abs(row["sliderMin"] - key.slider_min) < 1e-6
        assert abs(row["sliderMax"] - key.slider_max) < 1e-6
        assert row["mute"] == key.mute
    return result


def check_evaluation(obj):
    before = scene_state()
    result = leaf.evaluate_shape_keys(obj)
    assert scene_state() == before, "Evaluation mutated native scene or data"
    points, native_topology = evaluated(obj)
    assert native_topology == topology(obj.data)
    assert {"positions", "edges", "faces"} <= result.keys(), repr(result)
    close_coords(result["positions"], points)
    close_coords(points, native_expected_coordinates(obj))
    assert tuple(tuple(e) for e in result["edges"]) == tuple(tuple(e.vertices) for e in obj.data.edges)
    assert tuple(tuple(p) for p in result["faces"]) == tuple(tuple(p.vertices) for p in obj.data.polygons)
    return result


def assert_same_evaluation(expected, actual):
    close_coords(actual["positions"], expected["positions"])
    assert actual["edges"] == expected["edges"] and actual["faces"] == expected["faces"]


def reject(obj, handler, payload):
    before = scene_state()
    try:
        handler(obj, payload)
    except (ValueError, TypeError, RuntimeError) as error:
        assert str(error), repr(error)
    else:
        raise AssertionError("Rejected input unexpectedly accepted: " + repr(payload))
    assert before == scene_state(), "Rejected operation mutated scene: " + repr(payload)


def assert_native_success():
    obj = fixture("KEY02 Editable")
    activate(obj)
    source_geometry = geometry(obj)
    source_coordinates = key_coordinates(obj)
    source_topology = topology(obj.data)
    original_bystander = bpy.data.objects["Cube"]
    bystander = geometry(original_bystander), key_coordinates(original_bystander), key_values(original_bystander)
    original = scene_state()
    result = inspect(obj)
    assert result["editable"] and result["block"] is None, repr(result)
    assert scene_state() == original
    undeformed = check_evaluation(obj)
    close_coords(undeformed["positions"], source_geometry[0])
    print("PASS independent original topology and evaluated coordinates, read-only inspection/evaluation")

    requests = [
        {"key": "微笑", "value": .75},
        {"key": "微笑", "sliderMin": -.75, "sliderMax": 1.75, "value": -.5},
        {"key": "Bend", "relativeKey": "微笑", "value": .6},
        {"key": "Tail", "relativeKey": "Bend", "value": .31},
        {"key": "微笑", "mute": True},
        {"key": "微笑", "mute": False},
        {"key": "Bend", "mute": True},
        {"key": "Bend", "mute": False, "relativeKey": "Original Reference"},
    ]
    prior_results = []
    for req in requests:
        before = scene_state()
        current_eval = check_evaluation(obj)
        predicted = leaf.preview_shape_key_parameters(obj, req)
        assert before == scene_state(), "Preview modified source instance: " + repr(req)
        assert_same_evaluation(current_eval, check_evaluation(obj))
        result = leaf.update_shape_key_parameters(obj, req)
        assert result == inspect(obj), (result, inspect(obj))
        actual = check_evaluation(obj)
        assert_same_evaluation(predicted, actual)
        assert geometry(obj) == source_geometry
        assert key_coordinates(obj) == source_coordinates
        assert topology(obj.data) == source_topology
        assert obj.active_shape_key_index == 3
        assert (geometry(original_bystander), key_coordinates(original_bystander), key_values(original_bystander)) == bystander
        target = obj.data.shape_keys.key_blocks[req["key"]]
        for field, value in req.items():
            if field == "key":
                continue
            if field == "relativeKey":
                assert target.relative_key.name == value
            elif field == "mute":
                assert target.mute is value
            else:
                attr = {"value":"value", "sliderMin":"slider_min", "sliderMax":"slider_max"}[field]
                assert abs(getattr(target, attr) - value) < 2e-6
        prior_results.append(actual)
    # Guard against false greens: exercise actual coordinate movement and the
    # mute toggles must change evaluated geometry while original coordinates
    # remain exactly identical.
    assert undeformed["positions"] != prior_results[0]["positions"]
    assert prior_results[3]["positions"] != prior_results[4]["positions"]
    assert prior_results[4]["positions"] != prior_results[5]["positions"]
    assert prior_results[5]["positions"] != prior_results[6]["positions"]
    print("PASS native Value, negative/extended range, masked weighted mix, chained relative references, and Mute; isolated preview matches apply")

    # Native clamping in a range-only change is deliberate; compare against
    # separate direct Blender values rather than assuming web semantics.
    key = obj.data.shape_keys.key_blocks["微笑"]
    assert abs(key.value + .5) < 2e-6
    req = {"key":"微笑", "sliderMin":-.25}
    before = scene_state()
    prediction = leaf.preview_shape_key_parameters(obj, req)
    assert scene_state() == before
    assert leaf.update_shape_key_parameters(obj, req) == inspect(obj)
    assert abs(key.value + .25) < 2e-6 and abs(key.slider_min + .25) < 2e-6
    assert_same_evaluation(prediction, check_evaluation(obj))
    assert geometry(obj) == source_geometry and key_coordinates(obj) == source_coordinates
    print("PASS shrinking range natively clamps omitted old Value; isolated preview and source agree")

    # The new intervals lie entirely above/below the former native range.
    # Setting endpoints in the wrong order would trigger Blender clamping
    # and fail these exact comparisons.
    req = {"key":"微笑", "sliderMin":2, "sliderMax":3, "value":2.5}
    prediction = leaf.preview_shape_key_parameters(obj, req)
    assert leaf.update_shape_key_parameters(obj, req) == inspect(obj)
    assert key.slider_min == 2 and key.slider_max == 3 and key.value == 2.5
    assert_same_evaluation(prediction, check_evaluation(obj))
    req = {"key":"微笑", "sliderMin":-3, "sliderMax":-2}
    prediction = leaf.preview_shape_key_parameters(obj, req)
    assert leaf.update_shape_key_parameters(obj, req) == inspect(obj)
    assert key.slider_min == -3 and key.slider_max == -2 and key.value == -2
    assert_same_evaluation(prediction, check_evaluation(obj))
    print("PASS disjoint positive/negative native range transitions use safe endpoint assignment order")

    # The current relative chain is Tail -> Bend -> Original Reference.
    # Attempting to point Bend at Tail introduces a cycle.
    invalid_inputs = (
        {}, {"key":"Bend"}, {"key":"Missing", "value":.2},
        {"key":"Original Reference", "value":.2}, {"key":"Original Reference", "mute":True},
        {"key":"Bend", "relativeKey":"Missing"}, {"key":"Bend", "relativeKey":"Bend"},
        {"key":"Bend", "relativeKey":"Tail"}, {"key":"Bend", "relativeKey":1},
        {"key":"Bend", "value":True}, {"key":"Bend", "value":"0.2"},
        {"key":"Bend", "value":float("inf")}, {"key":"Bend", "sliderMin":float("nan")},
        {"key":"Bend", "sliderMax":True}, {"key":"Bend", "mute":0},
        {"key":"Bend", "sliderMin":2, "sliderMax":1},
        {"key":"Bend", "sliderMin":-11}, {"key":"Bend", "sliderMax":11},
        {"key":"Bend", "sliderMin":.8, "sliderMax":.80001},
        {"key":"Bend", "value":1.01}, {"key":"Bend", "value":-.001},
        {"key":"Bend", "value":.6}, {"key":"Bend", "value":.2, "typo":1},
        {"key":"Bend", "value":.2, "confirm":False},
    )
    for bad in invalid_inputs:
        reject(obj, leaf.update_shape_key_parameters, bad)
        reject(obj, leaf.preview_shape_key_parameters, bad)
    print("PASS malformed/missing/stale, Basis/self/cyclic relative references, strict types, no-op and cancel-like request rejection without original mutation")

    # Inject an exception after a real native assignment, before the normal
    # setter completes. This exercises rollback rather than only input
    # validation; the original implementation handles the restore attempt.
    old_set = leaf._set_parameters
    first = [True]
    def fail_once(item, target):
        if first[0]:
            first[0] = False
            item.slider_max = target[1]
            item.value = target[2]
            assert item.value == .25, "Injected setter did not actually mutate native value"
            raise RuntimeError("injected KEY02 native setter failure")
        return old_set(item, target)
    leaf._set_parameters = fail_once
    try:
        reject(obj, leaf.update_shape_key_parameters, {"key":"Bend", "value":.25, "sliderMax":1.5})
    finally:
        leaf._set_parameters = old_set
    assert first[0] is False
    print("PASS injected partial native setter failure restores source parameters atomically")

    # Preview must dispose both native copy objects and mesh/Key datablocks on
    # a forced error after actual native evaluation, not only successful paths.
    old_evaluate = leaf._evaluate
    triggered = [False]
    def fail_after_evaluate(target):
        result = old_evaluate(target)
        if target == obj:
            return result
        assert target.data != obj.data
        if result["positions"] == check_evaluation_reference:
            return result
        triggered[0] = True
        raise RuntimeError("injected KEY02 preview post-evaluation failure")
    check_evaluation_reference = check_evaluation(obj)["positions"]
    leaf._evaluate = fail_after_evaluate
    try:
        reject(obj, leaf.preview_shape_key_parameters, {"key":"Bend", "value":.25})
    finally:
        leaf._evaluate = old_evaluate
    assert triggered[0]
    print("PASS injected failed scratch preview cleans temporary native objects, meshes and Key datablocks")
    return obj


def assert_unsupported():
    sources = []
    no_keys = bpy.data.objects["Cube"]
    activate(no_keys)
    # The empty list can be read, but cannot update any shape parameter.
    assert inspect(no_keys)["keys"] == []
    for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
        reject(no_keys, method, {"key":"Missing", "value":.5})
    for kind in ("Absolute", "Hidden", "SelectLock", "Driven", "Shared"):
        obj = fixture("KEY02 " + kind)
        activate(obj)
        keys = obj.data.shape_keys
        if kind == "Absolute":
            keys.use_relative = False
        elif kind == "Hidden":
            obj.hide_set(True)
        elif kind == "SelectLock":
            obj.hide_select = True
        elif kind == "Driven":
            keys.key_blocks["Bend"].driver_add("value").driver.expression = "0.25"
        else:
            shared = obj.copy()
            shared.name = "KEY02 Shared Bystander"
            bpy.context.scene.collection.objects.link(shared)
        sources.append(obj)
    for obj in sources:
        if not obj.hide_get() and not obj.hide_select:
            activate(obj)
        assert inspect(obj)["editable"] is False and inspect(obj)["block"], obj.name
        for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
            reject(obj, method, {"key":"Bend", "value":.5})
    camera = bpy.data.objects["Camera"]
    assert inspect(camera) is None
    for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
        reject(camera, method, {"key":"Bend", "value":.5})
    print("PASS empty keys, absolute, hidden, unavailable selection, drivers, shared and nonmesh mutations rejected")

    obj = fixture("KEY02 External Dependency")
    activate(obj)
    consumer = fixture("KEY02 External Consumer")
    consumer.modifiers.new("External pointer", "BOOLEAN").object = obj
    bpy.context.view_layer.update()
    assert consumer in bpy.data.user_map(subset={obj})[obj]
    assert inspect(obj)["editable"] is False
    for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
        reject(obj, method, {"key":"Bend", "value":.3})
    print("PASS external native object dependency cannot be changed")

    edit_obj = fixture("KEY02 Native Edit Mode")
    activate(edit_obj)
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert inspect(edit_obj)["editable"] is False
        for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
            reject(edit_obj, method, {"key":"Bend", "value":.3})
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    print("PASS genuine Blender edit mode rejects both parameter mutation and preview")

    obj = fixture("KEY02 Existing Cycle")
    activate(obj)
    keys = obj.data.shape_keys.key_blocks
    keys["微笑"].relative_key = keys["Bend"]
    keys["Bend"].relative_key = keys["微笑"]
    assert keys["微笑"].relative_key == keys["Bend"] and keys["Bend"].relative_key == keys["微笑"], "Native fixture failed to create real unrelated cycle"
    for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
        reject(obj, method, {"key":"Tail", "value":.3})
        reject(obj, method, {"key":"Bend", "relativeKey":"Original Reference"})
    # Repair this deliberately invalid fixture before later disk persistence.
    keys["Bend"].relative_key = keys["Original Reference"]
    keys["微笑"].relative_key = keys["Original Reference"]
    print("PASS existing unrelated cyclic native graph is rejected without modifying other keys")

    obj = fixture("KEY02 Topology Changing Modifier")
    activate(obj)
    mod = obj.modifiers.new("Subdivision must not masquerade as indexed shape geometry", "SUBSURF")
    mod.levels = 1
    bpy.context.view_layer.update()
    assert evaluated(obj)[1] != topology(obj.data), "Actual native modifier did not change topology"
    reject(obj, lambda target, _: leaf.evaluate_shape_keys(target), None)
    reject(obj, leaf.preview_shape_key_parameters, {"key":"Bend", "value":.3})
    print("PASS actual topology-changing SUBSURF blocks indexed evaluate and isolated preview")

    obj = fixture("KEY02 Index Preserving Modifier")
    activate(obj)
    obj.data.shape_keys.key_blocks["Bend"].value = .6
    mod = obj.modifiers.new("Native Smooth without topology changes", "SMOOTH")
    mod.factor = .7
    mod.iterations = 2
    bpy.context.view_layer.update()
    original = scene_state()
    points, topology_after = evaluated(obj)
    assert topology_after == topology(obj.data), "Actual native modifier changed fixture topology"
    assert max(abs(a-b) for actual,expected in zip(points, native_expected_coordinates(obj)) for a,b in zip(actual,expected)) > .001, "Native modifier had no actual evaluated geometry effect"
    result = leaf.evaluate_shape_keys(obj)
    close_coords(result["positions"], points)
    assert scene_state() == original, "Evaluation mutated native source or modifier"
    preview = leaf.preview_shape_key_parameters(obj, {"key":"Bend", "value":.35})
    assert scene_state() == original
    leaf.update_shape_key_parameters(obj, {"key":"Bend", "value":.35})
    assert_same_evaluation(preview, leaf.evaluate_shape_keys(obj))
    print("PASS actual index-preserving Smooth modifier included in native preview/apply deformation without source topology change")

    obj = fixture("KEY02 Unverified Modifier Preview")
    activate(obj)
    obj.data.shape_keys.key_blocks["Bend"].value = .6
    cast = obj.modifiers.new("Topology-stable Cast, not certified for scratch preview", "CAST")
    cast.factor = .6
    bpy.context.view_layer.update()
    points, topology_after = evaluated(obj)
    assert topology_after == topology(obj.data), "Actual CAST modifier unexpectedly changed topology"
    result = leaf.evaluate_shape_keys(obj)
    close_coords(result["positions"], points)
    reject(obj, leaf.preview_shape_key_parameters, {"key":"Bend", "value":.35})
    cast.show_viewport = False
    bpy.context.view_layer.update()
    original = scene_state()
    preview = leaf.preview_shape_key_parameters(obj, {"key":"Bend", "value":.35})
    assert scene_state() == original
    leaf.update_shape_key_parameters(obj, {"key":"Bend", "value":.35})
    assert_same_evaluation(preview, leaf.evaluate_shape_keys(obj))
    print("PASS unverified but index-stable native CAST readable, enabled preview refused, disabled modifier preview allowed")


def assert_reopen_cancel(obj):
    activate(obj)
    with tempfile.TemporaryDirectory(prefix="key02-native-") as folder:
        folder = Path(folder)
        baseline_path, changed_path = folder / "baseline.blend", folder / "changed.blend"
        name = obj.name
        old_geometry = geometry(obj)
        old_key_coordinates = key_coordinates(obj)
        old_key_values = key_values(obj)
        old_result = check_evaluation(obj)
        store(baseline_path)
        baseline_hash = file_hash(baseline_path)
        before = scene_state()
        discarded = leaf.preview_shape_key_parameters(obj, {"key":"Tail", "value":.85, "mute":True})
        assert scene_state() == before
        assert file_hash(baseline_path) == baseline_hash
        assert_same_evaluation(old_result, check_evaluation(obj))
        assert discarded["positions"] != old_result["positions"], "Cancellation did not actually preview a different state"
        print("PASS cancel actual changed scratch-preview, original scene/evaluation and on-disk checkpoint remain unchanged")

        req = {"key":"Tail", "value":.85, "sliderMin":-.75, "sliderMax":1.25,
               "mute":False, "relativeKey":"微笑"}
        expected = leaf.preview_shape_key_parameters(obj, req)
        result = leaf.update_shape_key_parameters(obj, req)
        assert result == inspect(obj)
        edited_values = key_values(obj)
        assert edited_values != old_key_values
        assert key_coordinates(obj) == old_key_coordinates and geometry(obj) == old_geometry
        store(changed_path)
        changed_hash = file_hash(changed_path)
        assert changed_hash != baseline_hash and file_hash(baseline_path) == baseline_hash

        reopen(changed_path)
        actual = bpy.data.objects[name]
        assert key_values(actual) == edited_values and key_coordinates(actual) == old_key_coordinates
        assert geometry(actual) == old_geometry
        assert_same_evaluation(expected, check_evaluation(actual))
        assert file_hash(changed_path) == changed_hash
        print("PASS native compressed .blend saved/reopened, exact key metadata and raw topology preserved, real deformation retained")

        # Old checkpoint restoration is real Blender reopen, not an assertion
        # that the as-yet unwired HTTP revision/undo protocol works.
        reopen(baseline_path)
        old = bpy.data.objects[name]
        assert key_values(old) == old_key_values and key_coordinates(old) == old_key_coordinates
        assert geometry(old) == old_geometry
        assert_same_evaluation(old_result, check_evaluation(old))
        assert file_hash(baseline_path) == baseline_hash and file_hash(changed_path) == changed_hash
        print("PASS previous on-disk checkpoint restores exact original relative-key state and deformation")


def assert_linked_source():
    obj = fixture("KEY02 Native Library Fixture")
    activate(obj)
    with tempfile.TemporaryDirectory(prefix="key02-library-") as folder:
        lib_path = Path(folder) / "foreign.blend"
        bpy.data.libraries.write(str(lib_path), {obj})
        with bpy.data.libraries.load(str(lib_path), link=True) as (data_from, data_to):
            assert obj.name in data_from.objects
            data_to.objects = [obj.name]
        linked = next(o for o in data_to.objects if o and o.library)
        bpy.context.scene.collection.objects.link(linked)
        bpy.context.view_layer.update()
        assert linked.library is not None
        assert inspect(linked)["editable"] is False
        for method in (leaf.update_shape_key_parameters, leaf.preview_shape_key_parameters):
            reject(linked, method, {"key":"Bend", "value":.3})
    print("PASS external native linked source remains read-only")


if __name__ == "__main__":
    print("KEY02 Blender", bpy.app.version_string)
    obj = assert_native_success()
    assert_unsupported()
    assert_reopen_cancel(obj)
    assert_linked_source()
    print("KEY02_NATIVE_PASS")
