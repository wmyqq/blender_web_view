"""Independent KEY-03 native Blender regression.

blender -b --factory-startup --python-exit-code 1 --python test/modules/key-03/verify_native_shape_vertices.py

Coordinates/topology are inspected directly through Blender RNA and native
depsgraph; KEY03_MODULE optionally selects another independent server tree.
No application/HTTP undo is claimed by this leaf-level test.
"""
import hashlib
import math
import importlib.util
import os
from pathlib import Path
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[3]
MODULE = Path(os.environ.get("KEY03_MODULE", ROOT / "server/modules/key-03/shape_vertices.py"))
spec = importlib.util.spec_from_file_location("key03_leaf", MODULE)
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
               k.value, k.slider_min, k.slider_max, k.mute, k.lock_shape, k.frame) for k in keys.key_blocks),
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
        tuple(sorted(state.items())), tuple(sorted(bpy.data.objects.keys())), tuple(sorted(bpy.data.meshes.keys())),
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
    obj["fixture"] = "KEY-03 must not alter unrelated metadata"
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
    Does not use the KEY-03 module or evaluated mesh to compute expected values.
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




def key_data(obj, name):
    return coords(obj.data.shape_keys.key_blocks[name].data)


def other_data(obj, target):
    return tuple((key.name, coords(key.data), key.vertex_group, key.interpolation)
                 for key in obj.data.shape_keys.key_blocks if key.name != target)


def inspect(obj, name):
    before = scene_state()
    result = leaf.inspect_shape_key_vertices(obj, {"key":name})
    assert isinstance(result, dict), repr(result)
    assert {"key", "isBasis", "relativeKey", "positions", "edges", "faces", "editable", "block"} <= result.keys()
    key = obj.data.shape_keys.key_blocks[name]
    assert result["key"] == name
    assert result["isBasis"] == (key == obj.data.shape_keys.reference_key)
    assert result["relativeKey"] == (key.relative_key.name if key.relative_key else None)
    assert tuple(tuple(p) for p in result["positions"]) == key_data(obj, name)
    assert tuple(tuple(e) for e in result["edges"]) == tuple(tuple(e.vertices) for e in obj.data.edges)
    assert tuple(tuple(p) for p in result["faces"]) == tuple(tuple(p.vertices) for p in obj.data.polygons)
    assert scene_state() == before, "Raw named key inspection changed native scene"
    return result


def eval_result(obj):
    points, evaluated_topology = evaluated(obj)
    assert evaluated_topology == topology(obj.data)
    close_coords(points, native_expected_coordinates(obj))
    return {"positions": points,
            "edges": [list(e.vertices) for e in obj.data.edges],
            "faces": [list(p.vertices) for p in obj.data.polygons]}


def assert_same_eval(actual, expected):
    close_coords(actual["positions"], expected["positions"])
    assert actual["edges"] == expected["edges"] and actual["faces"] == expected["faces"]


def reject(obj, handler, payload):
    before = scene_state()
    try:
        handler(obj, payload)
    except (ValueError, TypeError, RuntimeError) as error:
        assert str(error), repr(error)
    else:
        raise AssertionError("Invalid request accepted: " + repr(payload))
    assert scene_state() == before, "Rejection mutated source: " + repr(payload)


def initial_fixture():
    obj = fixture("KEY03 Editable")
    activate(obj)
    keys = obj.data.shape_keys.key_blocks
    keys["微笑"].value = .75
    keys["Bend"].relative_key = keys["微笑"]
    keys["Bend"].value = .6
    keys["Tail"].relative_key = keys["Bend"]
    keys["Tail"].value = .31
    bpy.context.view_layer.update()
    return obj


def apply_and_check(obj, name, changes):
    """Prove that only specified raw KeyBlock positions change; not current mix."""
    req = {"key":name, "vertices":[{"index":i,"position":list(pos)} for i,pos in changes]}
    before = scene_state()
    key_before = key_data(obj, name)
    other = other_data(obj, name)
    raw = geometry(obj)
    metadata = key_values(obj)
    old_eval = eval_result(obj)
    preview = leaf.preview_shape_key_vertices(obj, req)
    assert scene_state() == before
    assert_same_eval(eval_result(obj), old_eval)
    result = leaf.update_shape_key_vertices(obj, req)
    inspected = inspect(obj, name)
    assert result == inspected, (result, inspected)
    actual = key_data(obj, name)
    expected = list(key_before)
    for i, pos in changes:
        expected[i] = tuple(pos)
    close_coords(actual, expected)
    assert all(actual[i] == key_before[i] for i in range(len(actual)) if i not in dict(changes))
    assert other_data(obj, name) == other
    assert geometry(obj) == raw
    assert key_values(obj) == metadata
    after_eval = eval_result(obj)
    assert_same_eval(preview, after_eval)
    assert any(abs(a-b)>1e-4 for pa,pb in zip(old_eval["positions"],after_eval["positions"]) for a,b in zip(pa,pb)), "Native evaluation did not actually change"
    return inspected


def assert_success():
    obj = initial_fixture()
    source = geometry(obj)
    all_meta = key_values(obj)
    native_source = eval_result(obj)
    bystander = bpy.data.objects["Cube"]
    bystander_before = (geometry(bystander),key_coordinates(bystander),key_values(bystander))
    basis = inspect(obj, "Original Reference")
    assert basis["isBasis"] and not basis["editable"] and basis["block"]
    for name in ("微笑", "Bend", "Tail"):
        read = inspect(obj, name)
        assert not read["isBasis"] and read["editable"] and read["block"] is None
    assert key_data(obj, "Original Reference") != tuple(tuple(x) for x in native_source["positions"])
    print("PASS exact named raw KeyBlock inspection including renamed native Basis; raw positions differ from evaluated mixture")

    # Edit non-active target with a group mask and child relative links.
    # Include a point on a face, a loose edge endpoint and an isolated point.
    apply_and_check(obj, "微笑", [(1,(4.25,-.125,.75)),(6,(5.5,3.125,.25)),(7,(7.25,8.5,9.75))])
    assert obj.active_shape_key.name == "Tail" and obj.active_shape_key_index == 3
    assert obj.data.shape_keys.key_blocks["Bend"].relative_key.name == "微笑"
    assert obj.data.shape_keys.key_blocks["Tail"].relative_key.name == "Bend"
    assert geometry(obj) == source and key_values(obj) == all_meta
    print("PASS nonactive selected relative key receives absolute local coordinates; face, loose edge and isolated point; exact Basis/all other keys preserved")

    apply_and_check(obj, "Bend", [(2,(2.5,1.75,-.875)),(4,(3.25,1.5,.125))])
    tail_current=key_data(obj,"Tail")
    apply_and_check(obj, "Tail", [(0,(.123456789,.625,-.25)),(6,(5.25,3.125,.75)),(7,tail_current[7])])
    assert geometry(obj) == source and key_values(obj) == all_meta
    assert (geometry(bystander),key_coordinates(bystander),key_values(bystander)) == bystander_before
    print("PASS sequential different target edits keep all non-target data, order, metadata, child references and bystander unchanged; native preview equals exact apply")
    return obj


def assert_zero_weight_scratch_metadata():
    obj=fixture("KEY03 Zero Weight Scratch Preservation")
    activate(obj)
    keys=obj.data.shape_keys.key_blocks
    keys["微笑"].value=.75
    keys["Tail"].lock_shape=True
    assert keys["Bend"].value==0.0 and keys["Tail"].value==0.0
    # A distinctive zero-weight unrelated key cannot be checked through
    # evaluated geometry alone, so inspect both actual scratch copies.
    keys["Tail"].data[4].co=(42.25,-12.5,.125)
    source=scene_state()
    source_data=key_coordinates(obj)
    source_meta=key_values(obj)
    before_eval=eval_result(obj)
    current=key_data(obj,"Bend")
    changed=(3.125,.375,-.625)
    req={"key":"Bend","vertices":[{"index":1,"position":list(changed)}]}
    native_eval=leaf._key02._evaluate
    seen=[]
    def observe_scratch(target):
        if target!=obj:
            assert target.data!=obj.data and target.data.shape_keys!=obj.data.shape_keys
            # The new independent Key datablock necessarily receives a unique ID name.
            assert key_values(target)[1:]==source_meta[1:], (key_values(target),source_meta)
            assert other_data(target,"Bend")==other_data(obj,"Bend")
            point=key_data(target,"Bend")
            if point==current:
                seen.append("exact baseline")
            elif point[1]==changed:
                expected=list(current)
                expected[1]=changed
                assert point==tuple(expected)
                seen.append("exact changed")
            else:
                raise AssertionError("Scratch target key coordinates differ outside specified vertex")
        return native_eval(target)
    leaf._key02._evaluate=observe_scratch
    try:
        preview=leaf.preview_shape_key_vertices(obj,req)
    finally:
        leaf._key02._evaluate=native_eval
    assert "exact baseline" in seen and "exact changed" in seen, seen
    assert scene_state()==source and key_coordinates(obj)==source_data
    assert_same_eval(before_eval,preview)  # editing zero-weight keys need not deform current mix
    assert leaf.update_shape_key_vertices(obj,req)==inspect(obj,"Bend")
    assert key_data(obj,"Bend")[1]==changed
    assert keys["Tail"].lock_shape is True and keys["Tail"].data[4].co[:]==(42.25,-12.5,.125)
    assert_same_eval(before_eval,eval_result(obj))
    print("PASS zero-weight target preview preserves actual all-key copy coordinates and locked unrelated metadata even without evaluated-mix change")

    # Fault-inject a corrupted zero-weight NON-TARGET raw native key copy.
    # Its coordinates cannot affect the evaluated baseline, so the full byte
    # comparison (not the baseline check) must refuse it before apply.
    raw_bytes=leaf._raw_bytes
    corrupted=[False]
    source_keys=obj.data.shape_keys
    def inject_copy_mismatch(item):
        if item.name=="Tail" and item.id_data!=source_keys:
            assert item.value==0.0 and item.lock_shape is True
            point=item.data[4]
            prior=tuple(point.co)
            point.co.x+=.5
            assert tuple(point.co)!=prior
            corrupted[0]=True
        return raw_bytes(item)
    leaf._raw_bytes=inject_copy_mismatch
    try:
        reject(obj,leaf.preview_shape_key_vertices,{"key":"Bend","vertices":[{"index":1,"position":[2.875,.5,-.25]}]})
    finally:
        leaf._raw_bytes=raw_bytes
    assert corrupted[0]
    assert keys["Tail"].data[4].co[:]==(42.25,-12.5,.125)
    assert_same_eval(before_eval,eval_result(obj))
    print("PASS fault-injected raw zero-weight non-target scratch corruption rejected by all-key byte guard, with original and temporary IDs unchanged")


def assert_rejections(obj):
    original = key_data(obj, "Bend")
    good={"index":1,"position":[2.0,.25,-.625]}
    requests = [
        {}, {"key":"Bend"}, {"key":"Bend","vertices":[]},
        {"key":"Missing","vertices":[good]},
        {"key":"Original Reference","vertices":[good]},
        {"key":"Bend","vertices":[{"index":-1,"position":[0,0,0]}]},
        {"key":"Bend","vertices":[{"index":99,"position":[0,0,0]}]},
        {"key":"Bend","vertices":[{"index":True,"position":[0,0,0]}]},
        {"key":"Bend","vertices":[{"index":1.0,"position":[0,0,0]}]},
        {"key":"Bend","vertices":[{"index":"1","position":[0,0,0]}]},
        {"key":"Bend","vertices":[good,good]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,0,0,0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,True,0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,"0",0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,float("nan"),0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,float("inf"),0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,1e40,0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,10**500,0]}]},
        {"key":"Bend","vertices":[{"index":1,"position":(0,0,0)}]},
        {"key":"Bend","vertices":[{"index":1}]},
        {"key":"Bend","vertices":[{"index":1,"position":[0,0,0],"value":0}]},
        {"key":"Bend","vertices":[good],"confirm":False},
        {"key":"Bend","vertices":[{"index":1,"position":list(original[1])}]},
        {"key":"Bend","vertices":[{"index":1,"position":[original[1][0]+1e-12,*original[1][1:]]}]},
        {"key":"Bend","vertices":[good,{"index":2,"position":[0,float("nan"),0]}]},
    ]
    for bad in requests:
        reject(obj, leaf.update_shape_key_vertices, bad)
        reject(obj, leaf.preview_shape_key_vertices, bad)
    # Read guard must reject malformed or stale identifiers without creating data.
    for bad in ({}, {"key":"Missing"}, {"key":True}, {"key":"Bend","value":1}):
        reject(obj, leaf.inspect_shape_key_vertices, bad)
    print("PASS invalid index/type/duplicate/stale/no-op/Basis, malformed/nonfinite/float32 overflow/unknown fields and partial invalid batch reject without any source change")

    # Inject a native write failure after two actual point assignments. Both
    # changed vertices, including the failing second setter, must roll back.
    req={"key":"Bend","vertices":[{"index":1,"position":[2.5,.125,-.25]},
                                  {"index":2,"position":[3.75,-.25,.5]}]}
    writer=leaf._write_point
    calls=[]
    def fail_second(item,index,position):
        writer(item,index,position)
        calls.append(index)
        if len(calls)==2:
            assert tuple(item.data[index].co)==position
            raise RuntimeError("injected KEY03 point setter failure after writing")
    leaf._write_point=fail_second
    try:
        reject(obj,leaf.update_shape_key_vertices,req)
    finally:
        leaf._write_point=writer
    assert calls==[1,2]
    print("PASS injected native point setter failure after two real writes atomically restores both coordinates")

    native_eval=leaf._key02._evaluate
    baseline_positions=eval_result(obj)["positions"]
    triggered=[False]
    def fail_changed_scratch(target):
        result=native_eval(target)
        if target==obj:
            return result
        assert target.data!=obj.data
        assert target.data.shape_keys!=obj.data.shape_keys
        delta=max(abs(a-b) for pa,pb in zip(result["positions"],baseline_positions) for a,b in zip(pa,pb))
        if delta<1e-4:
            return result
        triggered[0]=True
        raise RuntimeError("injected KEY03 changed scratch post-evaluation failure")
    leaf._key02._evaluate=fail_changed_scratch
    try:
        reject(obj,leaf.preview_shape_key_vertices,req)
    finally:
        leaf._key02._evaluate=native_eval
    assert triggered[0]
    print("PASS injected changed scratch evaluation failure cleans temporary native object, mesh and Key datablocks")


def assert_unsupported():
    req = {"key":"Bend","vertices":[{"index":1,"position":[2.25,.125,-.25]}]}
    sources = []
    for kind in ("Absolute","Hidden","Select Lock","Driven","Shared"):
        obj=fixture("KEY03 " + kind)
        activate(obj)
        keys=obj.data.shape_keys
        if kind=="Absolute":
            keys.use_relative=False
        elif kind=="Hidden":
            obj.hide_set(True)
        elif kind=="Select Lock":
            obj.hide_select=True
        elif kind=="Driven":
            keys.key_blocks["Bend"].driver_add("value").driver.expression="0.25"
        else:
            shared=obj.copy()
            shared.name="KEY03 Shared Bystander"
            bpy.context.scene.collection.objects.link(shared)
        sources.append(obj)
    for obj in sources:
        if not obj.hide_get() and not obj.hide_select:
            activate(obj)
        assert inspect(obj,"Bend")["editable"] is False, obj.name
        for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
            reject(obj,handler,req)
    for obj in (bpy.data.objects["Cube"], bpy.data.objects["Camera"]):
        for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
            reject(obj,handler,req)
    print("PASS shared, absolute, hidden, locked, driven, no-key and nonmesh mutation targets rejected")

    obj=fixture("KEY03 Explicit Native Key Lock")
    activate(obj)
    key=obj.data.shape_keys.key_blocks["Bend"]
    key.lock_shape=True
    locked=inspect(obj,"Bend")
    assert key.lock_shape is True and locked["editable"] is False and locked["block"]
    for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
        reject(obj,handler,req)
    assert key.lock_shape is True
    print("PASS genuine native KeyBlock.lock_shape makes target read-only; preview and update reject")

    obj=fixture("KEY03 Native Edit Mode")
    activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert inspect(obj,"Bend")["editable"] is False
        for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
            reject(obj,handler,req)
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    print("PASS genuine native Blender edit-mode source cannot be edited through leaf")

    obj=fixture("KEY03 External Dependency")
    activate(obj)
    consumer=fixture("KEY03 External Consumer")
    consumer.modifiers.new("External pointer", "BOOLEAN").object=obj
    bpy.context.view_layer.update()
    assert consumer in bpy.data.user_map(subset={obj})[obj]
    assert inspect(obj,"Bend")["editable"] is False
    for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
        reject(obj,handler,req)
    print("PASS external native direct owner reference blocks mutation")

    obj=fixture("KEY03 Existing Cycle")
    activate(obj)
    keys=obj.data.shape_keys.key_blocks
    keys["微笑"].relative_key=keys["Bend"]
    keys["Bend"].relative_key=keys["微笑"]
    assert keys["微笑"].relative_key==keys["Bend"] and keys["Bend"].relative_key==keys["微笑"]
    assert inspect(obj,"Tail")["editable"] is False
    for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
        reject(obj,handler,{"key":"Tail","vertices":[{"index":0,"position":[.25,.5,.75]}]})
    keys["微笑"].relative_key=keys["Original Reference"]
    keys["Bend"].relative_key=keys["Original Reference"]
    print("PASS actual preexisting native relative-key cycle prevents mutation of unrelated target")

    obj=fixture("KEY03 Imported Nonfinite")
    activate(obj)
    point=obj.data.shape_keys.key_blocks["Bend"].data[0]
    point.co=(float("nan"),2.5,3.5)
    assert math.isnan(point.co[0]), "Blender fixture could not create actual imported nonfinite coordinate"
    before=repr(scene_state())
    info=leaf.inspect_shape_key_vertices(obj,{"key":"Bend"})
    assert info["positions"][0]==[None,2.5,3.5] and info["editable"] is False and info["block"]
    for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
        try:
            handler(obj,req)
        except (ValueError,TypeError,RuntimeError) as err:
            assert str(err)
        else:
            raise AssertionError("Imported nonfinite key was mutated")
    assert repr(scene_state())==before and math.isnan(point.co[0])
    point.co=obj.data.vertices[0].co
    print("PASS imported nonfinite named key is represented with null coordinate and blocked from edits")

    obj=fixture("KEY03 Changing Modifier")
    activate(obj)
    modifier=obj.modifiers.new("Subdivision", "SUBSURF")
    modifier.levels=1
    bpy.context.view_layer.update()
    assert evaluated(obj)[1]!=topology(obj.data)
    reject(obj,leaf.preview_shape_key_vertices,req)
    print("PASS actual topology-changing SUBSURF prevents indexed isolated preview")

    obj=fixture("KEY03 Smooth Stable Modifier")
    activate(obj)
    obj.data.shape_keys.key_blocks["Bend"].value=.75
    modifier=obj.modifiers.new("Native Smooth", "SMOOTH")
    modifier.factor=.7
    modifier.iterations=2
    bpy.context.view_layer.update()
    before=scene_state()
    points,topo=evaluated(obj)
    assert topo==topology(obj.data)
    assert max(abs(a-b) for pa,pb in zip(points,native_expected_coordinates(obj)) for a,b in zip(pa,pb)) > .001
    preview=leaf.preview_shape_key_vertices(obj,req)
    assert scene_state()==before
    leaf.update_shape_key_vertices(obj,req)
    after,topo=evaluated(obj)
    assert topo==topology(obj.data)
    close_coords(preview["positions"],after)
    assert any(abs(a-b)>1e-4 for pa,pb in zip(points,after) for a,b in zip(pa,pb))
    print("PASS true index-preserving native Smooth appears in isolated preview and apply")

    obj=fixture("KEY03 Unverified Modifier")
    activate(obj)
    obj.data.shape_keys.key_blocks["Bend"].value=.75
    modifier=obj.modifiers.new("Unverified Cast scratch", "CAST")
    modifier.factor=.6
    bpy.context.view_layer.update()
    assert evaluated(obj)[1]==topology(obj.data)
    reject(obj,leaf.preview_shape_key_vertices,req)
    modifier.show_viewport=False
    bpy.context.view_layer.update()
    before=scene_state()
    preview=leaf.preview_shape_key_vertices(obj,req)
    assert scene_state()==before
    leaf.update_shape_key_vertices(obj,req)
    close_coords(preview["positions"],evaluated(obj)[0])
    print("PASS enabled unverified topology-preserving CAST preview refused; disabled modifier permits safe preview/apply")


def assert_native_checkpoint(obj):
    activate(obj)
    original=scene_state()
    source=geometry(obj)
    raw_keys=key_coordinates(obj)
    metadata=key_values(obj)
    start=eval_result(obj)
    name=obj.name
    with tempfile.TemporaryDirectory(prefix="key03-native-") as folder:
        folder=Path(folder)
        baseline_path,edited_path=folder/"baseline.blend",folder/"edited.blend"
        store(baseline_path)
        original_hash=file_hash(baseline_path)
        req={"key":"Bend","vertices":[{"index":1,"position":[3.875,-.75,.125]},{"index":7,"position":[8.5,9.25,7.75]}]}
        preview=leaf.preview_shape_key_vertices(obj,req)
        assert any(abs(a-b)>1e-4 for pa,pb in zip(start["positions"],preview["positions"]) for a,b in zip(pa,pb)), "Preview cancellation did not exercise a genuinely changed result"
        assert scene_state()==original
        assert file_hash(baseline_path)==original_hash
        assert_same_eval(eval_result(obj),start)
        print("PASS actual changed-preview cancellation leaves source scene, original shape data, native mix and saved baseline untouched")
        leaf.update_shape_key_vertices(obj,req)
        changed_keys=key_coordinates(obj)
        changed=eval_result(obj)
        assert changed_keys!=raw_keys
        assert key_values(obj)==metadata and geometry(obj)==source
        assert_same_eval(preview,changed)
        store(edited_path)
        edited_hash=file_hash(edited_path)
        assert edited_hash!=original_hash and file_hash(baseline_path)==original_hash

        reopen(edited_path)
        obj=bpy.data.objects[name]
        assert key_coordinates(obj)==changed_keys
        assert geometry(obj)==source and key_values(obj)==metadata
        assert_same_eval(changed,eval_result(obj))
        assert file_hash(edited_path)==edited_hash
        print("PASS genuine compressed .blend saved/reopened with exact edited and all untouched KeyBlock data, topology and native deformation")

        reopen(baseline_path)
        obj=bpy.data.objects[name]
        assert geometry(obj)==source and key_values(obj)==metadata and key_coordinates(obj)==raw_keys
        assert_same_eval(start,eval_result(obj))
        assert file_hash(baseline_path)==original_hash and file_hash(edited_path)==edited_hash
        assert scene_state()==original
        print("PASS real previous checkpoint readback restores exact original native key coordinates and reference state; files byte unchanged")


def assert_linked_source():
    obj=fixture("KEY03 Native Library Fixture")
    activate(obj)
    with tempfile.TemporaryDirectory(prefix="key03-library-") as folder:
        path=Path(folder)/"foreign.blend"
        bpy.data.libraries.write(str(path),{obj})
        with bpy.data.libraries.load(str(path),link=True) as (src,dst):
            assert obj.name in src.objects
            dst.objects=[obj.name]
        linked=next(o for o in dst.objects if o and o.library)
        bpy.context.scene.collection.objects.link(linked)
        bpy.context.view_layer.update()
        assert linked.library is not None
        assert inspect(linked,"Bend")["editable"] is False
        for handler in (leaf.update_shape_key_vertices,leaf.preview_shape_key_vertices):
            reject(linked,handler,{"key":"Bend","vertices":[{"index":1,"position":[2.25,.125,-.25]}]})
    print("PASS native external linked-library shape keys remain read-only")


if __name__=="__main__":
    print("KEY03 Blender",bpy.app.version_string)
    obj=assert_success()
    assert_zero_weight_scratch_metadata()
    activate(obj)
    assert_rejections(obj)
    assert_unsupported()
    assert_native_checkpoint(obj)
    assert_linked_source()
    print("KEY03_NATIVE_PASS")
