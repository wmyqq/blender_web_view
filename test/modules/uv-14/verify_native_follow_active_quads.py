"""Independent Blender Follow Active Quads operator oracle and native archive check.

blender -b --factory-startup -t 2 --python-exit-code 1 \
  --python test/modules/uv-14/verify_native_follow_active_quads.py
Use -- --oracle-only --http-fixture to create a source .blend and oracle JSON.
"""
import argparse
import json
import pathlib
import sys
import tempfile

import bmesh
import bpy

ROOT = pathlib.Path(__file__).resolve().parents[3]
OBJECT = "UV14 Native Oracle"
ACTIVE = " 主UV · 四边面 "
STORED_SELECTION = (1, 8)
STORED_ACTIVE = 1
HIDDEN = (7,)
BASE_SELECTION = (0, 1, 2, 3, 4, 5, 6, 8, 9, 10)
BASE = dict(mode="f", ids=list(BASE_SELECTION), uvMap=ACTIVE,
            activeFace=0, edgeLengthMode="LENGTH_AVERAGE")
CASES = {
    'even': ({'edgeLengthMode': 'EVEN'}, {1, 2, 4, 5, 6}),
    'length': ({'edgeLengthMode': 'LENGTH'}, {1, 2, 4, 5, 6}),
    'length_average': ({}, {1, 2, 4, 5, 6}),
    'alternate_seed_not_last_id': ({'activeFace': 5}, {0, 1, 2, 4, 6}),
    'seed_only': ({'ids': [2], 'activeFace': 2}, set()),
    'seam_and_disconnected_noop': ({'ids': [2, 3, 8, 9, 10], 'activeFace': 2}, set()),
    'disconnected_seed_noop': ({'activeFace': 8}, set()),
    'unselected_middle_interrupts': ({'ids': [0, 2, 3, 8, 9, 10], 'edgeLengthMode': 'LENGTH'}, set()),
    'connected_subset': ({'ids': [0, 1, 2, 3], 'edgeLengthMode': 'LENGTH_AVERAGE'}, {1, 2}),
}

# Two irregular rows of quads, plus disconnected quad, triangle, and n-gon.
# The column between the third and fourth quads is a seam, not a loose edge.
VERTICES = (
    (-.12, -.24, .13), (.59, -.4, -.11), (2.47, -.12, .34), (3.15, -.56, .68), (5.84, -.13, .08),
    (.09, .69, .17), (1.35, 1.2, .3), (2.24, .93, -.67), (4.02, 1.1, .19), (5.42, 1.01, .22),
    (-.29, 3.19, .32), (.76, 2.44, .76), (2.69, 3.07, .21), (3.82, 2.65, .96), (5.47, 3.19, -.27),
    (-4.2, .35, 1.1), (-2.9, .11, 1.3), (-2.53, 1.2, 1.7), (-3.9, 1.34, .9),
    (-3.04, -.61, .43), (-3.29, -2.02, .82), (-1.95, -.78, 1.57),
    (6.42, -.17, .46), (7.53, .08, .71), (8.22, .78, .86), (7.04, .59, .84), (6.57, 1.4, .63),
)
FACES = tuple(
    (row * 5 + col, row * 5 + col + 1, (row + 1) * 5 + col + 1, (row + 1) * 5 + col)
    for row in range(2) for col in range(4)
) + ((15, 16, 17, 18), (19, 20, 21), (22, 23, 24, 25, 26))


def select_only(obj):
    for old in tuple(bpy.context.selected_objects):
        old.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()


def configure_selection(obj, ids, active_face, keep_edit=False):
    assert obj.mode == "OBJECT"
    scene = bpy.context.scene
    scene.tool_settings.mesh_select_mode = (False, False, True)
    scene.tool_settings.use_uv_select_sync = False
    select_only(obj)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    bpy.ops.mesh.select_all(action="DESELECT")
    bm = bmesh.from_edit_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    bm.select_history.clear()
    for face in bm.faces:
        face.hide_set(face.index in HIDDEN)
        if face.index in ids:
            face.select_set(True)
    bm.select_flush_mode()
    bm.faces.active = None if active_face is None else bm.faces[active_face]
    if active_face is not None and active_face in ids:
        bm.select_history.add(bm.faces[active_face])
    assert bm.faces.active == (None if active_face is None else bm.faces[active_face])
    assert {f.index for f in bm.faces if f.select} == set(ids)
    bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
    if not keep_edit:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}


def fixture(name, active_key=0, *, vertices=VERTICES, faces=FACES, stored_ids=STORED_SELECTION):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (-.46, .38, .77)
    obj.rotation_euler = (.43, -.59, .26)
    obj.scale = (-.72, 1.16, 1.52)
    parent = bpy.data.objects.new(name + " Parent", None)
    bpy.context.scene.collection.objects.link(parent)
    parent.rotation_euler = (-.22, .17, .41)
    parent.scale = (1.35, .74, 1.16)
    parent.location = (1.4, -.8, .5)
    obj.parent = parent
    obj.modifiers.new("Mirror original", "MIRROR").use_axis = (True, False, False)
    basis = obj.shape_key_add(name="Basis")
    variation = obj.shape_key_add(name="Editable variant")
    variation.data[1].co.z = basis.data[1].co.z + .37
    obj.active_shape_key_index = active_key

    for name in ("Stored Render", ACTIVE, "Stored Clone"):
        mesh.uv_layers.new(name=name)
    mesh.uv_layers.active = mesh.uv_layers[ACTIVE]
    mesh.uv_layers["Stored Render"].active_render = True
    mesh.uv_layers["Stored Clone"].active_clone = True
    # Every face begins as a distinct nondegenerate seed, but active-map UV
    # selections are all false: this confirms genuine 3D-view operator scope.
    for layer_num, uv in enumerate(mesh.uv_layers):
        for face in mesh.polygons:
            uv_offsets = ((0, 0), (.48, .04), (.43, .78), (-.02, .62), (-.21, .29))
            for local, i in enumerate(face.loop_indices):
                u, v = uv_offsets[local]
                uv.uv[i].vector = (2.4 + face.index * .53 + layer_num * 1.7 + u,
                                   -.7 + face.index * .17 + layer_num + v * (1 + face.index * .08))
                uv.pin[i].value = (i + layer_num) % 4 == 0
                uv.vertex_selection[i].value = uv.name != ACTIVE and (i + layer_num) % 3 == 1
                uv.edge_selection[i].value = uv.name != ACTIVE and (i + layer_num) % 2 == 0

    face_values = mesh.attributes.new("Independent Face Weight", "FLOAT", "FACE")
    for i, value in enumerate(face_values.data):
        value.value = i * .125
    for edge in mesh.edges:
        if set(edge.vertices) in ({3, 8}, {8, 13}):
            edge.use_seam = True
    for name in ("Native Materials A", "Native Materials B"):
        material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mesh.materials.append(material)
    for poly in mesh.polygons:
        poly.material_index = poly.index % 2
    configure_selection(obj, stored_ids, STORED_ACTIVE)
    return obj


def invariants(obj, include_selection=True):
    mesh = obj.data
    bpy.context.view_layer.update()
    seq = lambda a: tuple(a)
    return {
        "vertices": tuple(seq(x.co) for x in mesh.vertices),
        "edges": tuple((seq(x.vertices), x.use_seam, x.hide, x.select if include_selection else None) for x in mesh.edges),
        "faces": tuple((seq(x.vertices), seq(x.loop_indices), x.hide, x.select if include_selection else None,
                        x.material_index) for x in mesh.polygons),
        "vertexFlags": tuple((x.hide, x.select if include_selection else None) for x in mesh.vertices),
        "faceAttr": tuple(x.value for x in mesh.attributes["Independent Face Weight"].data),
        "material": tuple((s.link, s.material.name) for s in obj.material_slots),
        "transform": tuple(seq(row) for row in obj.matrix_world),
        "modifiers": tuple((m.name, m.type, seq(m.use_axis)) for m in obj.modifiers),
        "keys": tuple((b.name, tuple(seq(k.co) for k in b.data), b.value, b.mute)
                      for b in mesh.shape_keys.key_blocks),
        "activeKey": obj.active_shape_key_index,
    }


def uv_state(obj):
    return {"active": obj.data.uv_layers.active.name, "layers": {
        uv.name: {"uv": tuple(tuple(q.vector) for q in uv.uv),
                  "pin": tuple(q.value for q in uv.pin),
                  "sel": tuple(q.value for q in uv.vertex_selection),
                  "edgeSel": tuple(q.value for q in uv.edge_selection),
                  "render": uv.active_render, "clone": uv.active_clone}
        for uv in obj.data.uv_layers
    }}


def inspector(obj):
    return {"object": obj.name, "invariants": invariants(obj), "uv": uv_state(obj)}


def direct_native(obj, payload):
    configure_selection(obj, payload["ids"], payload["activeFace"], keep_edit=True)
    win = bpy.context.window
    assert win is not None
    area = next(a for a in win.screen.areas if a.type == 'VIEW_3D')
    region = next(r for r in area.regions if r.type == 'WINDOW')
    try:
        with bpy.context.temp_override(window=win, area=area, region=region):
            assert bpy.context.space_data.type == "VIEW_3D"
            assert bpy.ops.uv.follow_active_quads.poll()
            bm = bmesh.from_edit_mesh(obj.data)
            assert bm.faces.active.index == payload["activeFace"]
            assert bpy.ops.uv.follow_active_quads(mode=payload["edgeLengthMode"]) == {"FINISHED"}
            assert obj.mode == "EDIT"
    finally:
        if obj.mode == "EDIT":
            assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    return uv_state(obj)


def validate_native(obj, before, expected, payload, changed_faces):
    assert before["active"] == expected["active"] == ACTIVE
    assert set(expected["layers"]) == set(before["layers"])
    for layer_name, state in expected["layers"].items():
        for key in state:
            if layer_name != ACTIVE or key != "uv":
                assert state[key] == before["layers"][layer_name][key], (layer_name, key)
    actual_changed = {
        f.index for f in obj.data.polygons
        if any(expected["layers"][ACTIVE]["uv"][i] != before["layers"][ACTIVE]["uv"][i] for i in f.loop_indices)
    }
    assert actual_changed == changed_faces, (payload, actual_changed, changed_faces)
    assert payload["activeFace"] not in actual_changed
    return actual_changed


def unselected_edge_loop_control(active_key, leaf=None, uv_args=None):
    """Only move vertices of the unselected bottom row of a 2x2 patch."""
    faces = ((0, 3, 4, 1), (1, 4, 5, 2), (3, 6, 7, 4), (4, 7, 8, 5))
    run = {}
    for geometry, bottom in (("regular", (0, 1, 3)), ("distorted", (0, 3, 4))):
        vertices = tuple((x, y, 0) for y, xs in ((1, (0, 1, 3)), (0, (0, 1, 3)), (-1, bottom)) for x in xs)
        for mode in ("LENGTH", "LENGTH_AVERAGE"):
            settings = dict(BASE, ids=[0, 1], edgeLengthMode=mode)
            obj = fixture(f"Native Unselected {geometry} {mode}", active_key,
                          vertices=vertices, faces=faces, stored_ids=(1,))
            before = uv_state(obj)
            expected = direct_native(obj, settings)
            validate_native(obj, before, expected, settings, {1})
            if leaf:
                target = fixture(f"Leaf Unselected {geometry} {mode}", active_key,
                                 vertices=vertices, faces=faces, stored_ids=(1,))
                original = inspector(target)
                leaf.follow_active_quads(target, settings, 30000, **uv_args)
                assert uv_state(target) == expected
                assert invariants(target) == original["invariants"]
            run[geometry, mode] = expected["layers"][ACTIVE]["uv"]
    a, b = (run[g, "LENGTH"] for g in ("regular", "distorted"))
    assert a == b, "LENGTH may not depend on unselected bottom row"
    a, b = (run[g, "LENGTH_AVERAGE"] for g in ("regular", "distorted"))
    delta = max(abs(u - v) for p, q in zip(a, b) for u, v in zip(p, q))
    assert delta > .02
    return delta


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--inspect", action="store_true")
    args.add_argument("--oracle-only", action="store_true")
    args.add_argument("--http-fixture", action="store_true")
    args.add_argument("--nonbasis", action="store_true")
    args.add_argument("--out-dir", type=pathlib.Path)
    o = args.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if o.inspect:
        print("UV14_HTTP_REOPEN", json.dumps(inspector(bpy.data.objects[OBJECT])))
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.app.version[:2] == (4, 3), bpy.app.version_string
    out = o.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv14-native-oracle-"))
    out.mkdir(exist_ok=True, parents=True)
    if o.http_fixture:
        source = fixture(OBJECT, int(o.nonbasis))
        bpy.ops.wm.save_as_mainfile(filepath=str(out / "uv14-source.blend"), check_existing=False)
    if not o.oracle_only:
        for relative in ("server/modules/uv-14", "server/modules/uv-01", "server/modules/uv-02"):
            sys.path.insert(0, str(ROOT / relative))
        import follow_active_quads as leaf
        import uv_read
        import uv_unwrap
        uv_args = dict(uv_metadata=uv_read.uv_metadata, uv_tools=uv_unwrap)
    if o.oracle_only:
        leaf = uv_args = None
    results = {}
    reopened = {}
    expected_states = {}
    for idx, (name, (patch, changed_faces)) in enumerate(CASES.items()):
        payload = dict(BASE, **patch)
        oracle = fixture(f"Independent Native {idx}", int(o.nonbasis))
        before = uv_state(oracle)
        native_struct = invariants(oracle, include_selection=False)
        expect = direct_native(oracle, payload)
        changed = validate_native(oracle, before, expect, payload, changed_faces)
        assert invariants(oracle, include_selection=False) == native_struct
        expected_states[name] = expect
        if not o.oracle_only:
            obj = fixture(f"Leaf Result {idx}", int(o.nonbasis))
            initial = inspector(obj)
            counts = lambda: (len(bpy.data.objects), len(bpy.data.meshes), len(bpy.data.scenes))
            data_counts = counts()
            assert leaf.follow_active_quads_block(obj, 30000, **uv_args) is None
            leaf.follow_active_quads(obj, payload, 30000, preview=True, **uv_args)
            assert inspector(obj) == initial and counts() == data_counts, "Preview affected source"
            receipt = leaf.follow_active_quads(obj, payload, 30000, **uv_args)
            final = inspector(obj)
            assert final["invariants"] == initial["invariants"], name
            assert counts() == data_counts, "Scratch leaked data"
            assert final["uv"] == expect, (name, receipt)
            assert receipt["activeFace"] == payload["activeFace"]
            reopened[obj.name] = final
        results[name] = dict(payload=payload, uv=expect, changedFaces=sorted(changed))
        print("PASS", name, "changed faces =", sorted(changed))
    coord = lambda name: expected_states[name]["layers"][ACTIVE]["uv"]
    distance = lambda a, b: max(abs(u - v) for p, q in zip(coord(a), coord(b)) for u, v in zip(p, q))
    differences = {
        "even_length": distance("even", "length"),
        "length_average": distance("length", "length_average"),
        "explicit_alternate_seed": distance("length_average", "alternate_seed_not_last_id"),
    }
    assert min(differences.values()) > .02, differences
    differences["unselected_length_average_control"] = unselected_edge_loop_control(int(o.nonbasis), leaf, uv_args)
    if reopened:
        archive = out / "uv14-leaf-reopen.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(archive), check_existing=False)
        bpy.ops.wm.open_mainfile(filepath=str(archive))
        for name, expected in reopened.items():
            assert inspector(bpy.data.objects[name]) == expected, name
    (out / "uv14-oracle.json").write_text(json.dumps(dict(blender=bpy.app.version_string,
        cases=results, differences=differences), indent=2), encoding="utf-8")
    print(f"PASS {len(results)} cases; mode and active-face differences {differences}; evidence {out}")


if __name__ == "__main__":
    main()
