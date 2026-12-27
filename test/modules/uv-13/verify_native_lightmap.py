"""Independent native Blender Lightmap Pack oracle and archive verifier.

    blender -b --factory-startup --python-exit-code 1 \
      --python test/modules/uv-13/verify_native_lightmap.py

--oracle-only skips the leaf compare. --nonbasis tests an active non-Basis key.
--http-fixture saves a reusable source .blend; --inspect prints its readback.
"""
import argparse
import json
import pathlib
import sys
import tempfile

import bmesh
import bpy

ROOT = pathlib.Path(__file__).resolve().parents[3]
OBJECT = "UV13 Real Native Oracle"
ACTIVE = " 主UV · Lightmap "
VERTICES = (
    (-1.29, -.45, .11), (.43, -1.12, -.64), (1.26, .32, -.12), (-.33, 1.28, .45),
    (-.67, -.68, 1.71), (1.15, -.22, 2.06), (.67, 1.15, 1.18), (-.66, .78, 1.35),
    (2.20, .00, .08), (3.65, -.27, .08), (4.45, .93, .08), (3.25, .78, .08), (2.39, 1.67, .08),
    (2.28, -.37, 1.31), (3.11, -.72, 1.64), (2.67, .57, 2.32), (3.73, .92, 1.02),
    (-3.48, -.12, .37), (-2.80, -.71, .53), (-2.56, .65, .49), (-3.09, 1.07, .15),
    (3.10, 2.29, 1.14), (3.67, 2.52, 1.81), (2.83, 3.06, .63),
)
FACES = (
    (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (8, 9, 10, 11, 12),
    (3, 2, 1, 0), (13, 14, 15), (14, 16, 15), (17, 18, 19, 20), (21, 22, 23),
)
IDS = (0, 2, 4, 6, 7)
HIDDEN = (8,)
EPS = 1e-6
BASE = dict(mode="f", ids=list(IDS), uvMap=ACTIVE, context="SEL_FACES",
            packInOne=True, newUvMap=False, quality=12, margin=.1)
CASES = {
    "selected_default": {},
    "selected_min_margin": {"margin": .001, "quality": 1},
    "selected_max_margin": {"margin": 1, "quality": 48},
    "selected_separate_single_object": {"packInOne": False},
    "selected_new_map": {"newUvMap": True},
    "selected_single_triangle": {"ids": [9]},
    "all_faces_nonempty_selection": {"context": "ALL_FACES", "quality": 21, "margin": .31},
    "all_faces_empty_selection": {"context": "ALL_FACES", "ids": [], "quality": 21, "margin": .31},
    "all_faces_new_map": {"context": "ALL_FACES", "ids": [1], "newUvMap": True, "margin": .61},
}


def select_only(obj):
    for old in tuple(bpy.context.selected_objects):
        old.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()


def fixture(name, active_key=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(VERTICES, [], FACES)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    parent = bpy.data.objects.new(name + " Parent", None)
    bpy.context.scene.collection.objects.link(parent)
    parent.rotation_euler = (-.22, .17, .41)
    parent.scale = (1.35, .74, 1.16)
    parent.location = (1.4, -.8, .5)
    obj.parent = parent
    obj.location = (-.46, .38, .77)
    obj.rotation_euler = (.43, -.59, .26)
    obj.scale = (-.72, 1.16, 1.52)
    obj.modifiers.new("Mirror original", "MIRROR").use_axis = (True, False, False)
    basis = obj.shape_key_add(name="Basis")
    variation = obj.shape_key_add(name="Editable variant")
    variation.data[1].co.z = basis.data[1].co.z + .17
    obj.active_shape_key_index = active_key

    for layer_name in ("Stored Render", ACTIVE, "UVMap"):
        mesh.uv_layers.new(name=layer_name)
    mesh.uv_layers.active = mesh.uv_layers[ACTIVE]
    mesh.uv_layers["Stored Render"].active_render = True
    mesh.uv_layers["UVMap"].active_clone = True
    for layer_number, uv in enumerate(mesh.uv_layers):
        for i in range(len(mesh.loops)):
            uv.uv[i].vector = (2.4 + (i * .073) + layer_number * 1.7, -.7 - (i % 5) * .21 + layer_number)
            uv.pin[i].value = (i + layer_number) % 4 == 0
            uv.vertex_selection[i].value = (i + layer_number) % 3 == 1
            uv.edge_selection[i].value = (i + layer_number) % 2 == 0

    face_values = mesh.attributes.new("Independent Face Weight", "FLOAT", "FACE")
    for i, v in enumerate(face_values.data):
        v.value = i * .125
    for edge in mesh.edges:
        if set(edge.vertices) in ({1, 5}, {14, 15}):
            edge.use_seam = True
    for name in ("Native Wide Material", "Native Plain Material", "Native Object Override"):
        material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        if name != "Native Object Override":
            mesh.materials.append(material)
        if name == "Native Object Override":
            material.use_nodes = True
            tree = material.node_tree
            if not any(n.type == "TEX_IMAGE" for n in tree.nodes):
                node = tree.nodes.new("ShaderNodeTexImage")
                node.image = bpy.data.images.new("Non-square fixture", width=256, height=64)
                tree.nodes.active = node
                shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
                tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
            obj.material_slots[0].link = "OBJECT"
            obj.material_slots[0].material = material
    for i, poly in enumerate(mesh.polygons):
        poly.material_index = i % 2
    select_only(obj)
    configure_selection(obj, IDS)
    return obj


def configure_selection(obj, ids, keep_edit=False):
    assert obj.mode == "OBJECT"
    scene = bpy.context.scene
    scene.tool_settings.mesh_select_mode = (False, False, True)
    scene.tool_settings.use_uv_select_sync = False
    select_only(obj)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    bpy.ops.mesh.select_all(action="DESELECT")
    bm = bmesh.from_edit_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        f.hide_set(f.index in HIDDEN)
        if f.index in ids:
            f.select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
    if not keep_edit:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}


def invariants(obj, include_selection=True):
    mesh = obj.data
    bpy.context.view_layer.update()
    v = lambda a: tuple(a)
    return {
        "vertices": tuple(v(x.co) for x in mesh.vertices),
        "edges": tuple((v(x.vertices), x.use_seam, x.hide, x.select if include_selection else None) for x in mesh.edges),
        "faces": tuple((v(x.vertices), v(x.loop_indices), x.hide, x.select if include_selection else None,
                        x.material_index) for x in mesh.polygons),
        "vertexFlags": tuple((x.hide, x.select if include_selection else None) for x in mesh.vertices),
        "faceAttr": tuple(x.value for x in mesh.attributes["Independent Face Weight"].data),
        "material": tuple((s.link, s.material.name) for s in obj.material_slots),
        "transform": tuple(v(row) for row in obj.matrix_world),
        "modifiers": tuple((m.name, m.type, v(m.use_axis)) for m in obj.modifiers),
        "keys": tuple((b.name, tuple(v(k.co) for k in b.data), b.value, b.mute)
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
    configure_selection(obj, payload["ids"], keep_edit=True)
    kwargs = dict(PREF_CONTEXT=payload["context"], PREF_PACK_IN_ONE=payload["packInOne"],
                  PREF_NEW_UVLAYER=payload["newUvMap"], PREF_BOX_DIV=payload["quality"],
                  PREF_MARGIN_DIV=payload["margin"])
    try:
        assert bpy.ops.uv.lightmap_pack.poll()
        assert bpy.ops.uv.lightmap_pack(**kwargs) == {"FINISHED"}
        assert obj.mode == "EDIT"
    finally:
        if obj.mode == "EDIT":
            assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    return uv_state(obj)


def scope_loops(obj, payload):
    ids = payload["ids"] if payload["context"] == "SEL_FACES" else range(len(obj.data.polygons))
    return tuple(i for face_id in ids for i in obj.data.polygons[face_id].loop_indices)


def assert_native_semantics(before, state, payload, loops):
    chosen = set(loops)
    assert state["active"] == before["active"] == ACTIVE
    for layer_name, original in before["layers"].items():
        now = state["layers"][layer_name]
        if layer_name != ACTIVE:
            assert now == original, ("other layer mutated", layer_name)
        else:
            assert {k: v for k, v in now.items() if k != "uv"} == {
                k: v for k, v in original.items() if k != "uv"}
            assert all(old == now["uv"][i] for i, old in enumerate(original["uv"]) if i not in chosen)
            assert all(original["uv"][i] != now["uv"][i] for i in chosen)
    appended = set(state["layers"]) - set(before["layers"])
    if payload["newUvMap"]:
        assert appended == {"UVMap.001"}
        new = state["layers"]["UVMap.001"]
        assert new["uv"] == before["layers"][ACTIVE]["uv"]
        assert not any(new["pin"] + new["sel"] + new["edgeSel"] + (new["render"], new["clone"]))
    else:
        assert not appended


def compare(expected, actual):
    assert expected["active"] == actual["active"]
    assert tuple(expected["layers"]) == tuple(actual["layers"])
    error = 0.0
    for name, values in expected["layers"].items():
        output = actual["layers"][name]
        assert len(values["uv"]) == len(output["uv"])
        assert {k: v for k, v in values.items() if k != "uv"} == {k: v for k, v in output.items() if k != "uv"}
        for a, b in zip(values["uv"], output["uv"]):
            error = max(error, *(abs(x - y) for x, y in zip(a, b)))
    assert error <= EPS, ("native corner delta", error)
    return error


def run(out, leaf, http_fixture, active_key):
    source = fixture(OBJECT, active_key)
    before_source = inspector(source)
    if http_fixture:
        select_only(source)
        bpy.ops.wm.save_as_mainfile(filepath=str(out / "uv13-source.blend"))
    result = {}
    saved = {}
    for name, opts in CASES.items():
        payload = dict(BASE, **opts)
        oracle = fixture("Oracle " + name, active_key)
        before = uv_state(oracle)
        shape_before = invariants(oracle, include_selection=False)
        loops = scope_loops(oracle, payload)
        expected = direct_native(oracle, payload)
        assert shape_before == invariants(oracle, include_selection=False)
        assert_native_semantics(before, expected, payload, loops)
        error = None
        if leaf:
            target = fixture("Leaf " + name, active_key)
            initial = inspector(target)
            before_scene = (bpy.context.scene.name, len(bpy.data.scenes), len(bpy.data.objects), len(bpy.data.meshes))
            leaf(target, payload, True)
            assert inspector(target) == initial, ("preview mutated source", name)
            leaf(target, payload, False)
            after_scene = (bpy.context.scene.name, len(bpy.data.scenes), len(bpy.data.objects), len(bpy.data.meshes))
            assert before_scene == after_scene, ("scratch leak", name)
            after = inspector(target)
            assert after["invariants"] == initial["invariants"], ("source invariants differ", name)
            assert_native_semantics(initial["uv"], after["uv"], payload, loops)
            error = compare(expected, after["uv"])
            saved[target.name] = after
        result[name] = {"payload": payload, "loops": loops, "expected": expected, "error": error}
        print("PASS Lightmap Pack native case", name, "corners", len(loops), "leaf-oracle delta", error)
    assert inspector(source) == before_source
    same = ("selected_default", "selected_separate_single_object")
    assert result[same[0]]["expected"] == result[same[1]]["expected"]
    same = ("all_faces_nonempty_selection", "all_faces_empty_selection")
    assert result[same[0]]["expected"] == result[same[1]]["expected"]
    a, b = (result[n]["expected"]["layers"][ACTIVE]["uv"] for n in ("selected_min_margin", "selected_max_margin"))
    margin_delta = max(abs(x-y) for qa, qb in zip(a, b) for x,y in zip(qa, qb))
    assert margin_delta > EPS, margin_delta
    hidden_corner = source.data.polygons[HIDDEN[0]].loop_start
    assert result["selected_default"]["expected"]["layers"][ACTIVE]["uv"][hidden_corner] == before_source["uv"]["layers"][ACTIVE]["uv"][hidden_corner]
    assert result["all_faces_empty_selection"]["expected"]["layers"][ACTIVE]["uv"][hidden_corner] != before_source["uv"]["layers"][ACTIVE]["uv"][hidden_corner]
    if saved:
        target_path = out / "uv13-native-reopened.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(target_path))
        bpy.ops.wm.open_mainfile(filepath=str(target_path), load_ui=False)
        for name, previous in saved.items():
            assert inspector(bpy.data.objects[name]) == previous, ("on-disk reopen differs", name)
        print("PASS Blender saved/reopened", len(saved), "leaf cases with all UV roles, flags, geometry and object data exact")
    evidence = {"nativeVersion": bpy.app.version_string, "source": before_source,
                "cases": result, "marginDelta": margin_delta}
    (out / "uv13-verification.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf8")
    print("PASS", len(result), "real Lightmap Pack cases; margin delta", margin_delta, "evidence:", out)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--oracle-only", action="store_true")
    parser.add_argument("--nonbasis", action="store_true")
    parser.add_argument("--out-dir", type=pathlib.Path)
    parser.add_argument("--http-fixture", action="store_true")
    parser.add_argument("--inspect", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if args.inspect:
        print("UV13_HTTP_REOPEN", json.dumps(inspector(bpy.data.objects[OBJECT]), ensure_ascii=False))
        return
    out = args.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv13-native-oracle-"))
    out.mkdir(parents=True, exist_ok=True)
    leaf = None
    if not args.oracle_only:
        sys.path[:0] = [str(ROOT / "server" / "modules" / n) for n in ("uv-01", "uv-02", "uv-13")]
        from lightmap_pack import lightmap_pack
        from uv_read import uv_metadata
        import uv_unwrap as uv_tools
        def leaf(obj, payload, preview):
            return lightmap_pack(obj, payload, 30000, uv_metadata=uv_metadata, uv_tools=uv_tools, preview=preview)
    run(out, leaf, args.http_fixture, int(args.nonbasis))


if __name__ == "__main__":
    main()
