"""Independent real Blender 4.3.2 UV-12 oracle with two native view matrices.

    blender -b --factory-startup --python-exit-code 1 \
      --python test/modules/uv-12/verify_native_projection.py -- --oracle-only

Omit --oracle-only to compare the UV-12 leaf and save/reopen the applied .blend.
--out-dir optionally retains the fixture and machine-readable evidence.
"""
import argparse
import json
import pathlib
import sys
import tempfile

import bmesh
import bpy

ROOT = pathlib.Path(__file__).resolve().parents[3]
VERTICES = [
    (-1.3, -0.4, 0.11), (0.43, -1.12, -0.64), (1.26, 0.32, -0.12), (-0.33, 1.28, 0.45),
    (-0.67, -0.68, 1.71), (1.15, -0.22, 2.06), (0.67, 1.15, 1.18), (-0.66, 0.78, 1.35),
    (2.28, -0.37, 0.31), (3.11, -0.72, 0.64), (2.67, 0.57, 1.32), (3.57, 0.91, -0.14),
]
FACES = [
    (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7),
    (3, 2, 1, 0), (8, 9, 10), (9, 11, 10),
]
IDS = (0, 1, 3, 6, 7)
VIEWS = ("Shading", "Animation")
HTTP_OBJECT = "UV-12 HTTP Oracle Trial"
EPS = 1e-5


def select(o):
    for old in bpy.context.selected_objects:
        old.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.context.view_layer.update()


def fixture(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(VERTICES, [], FACES)
    mesh.update()
    target = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(target)
    parent = bpy.data.objects.new(name + " Parent", None)
    bpy.context.scene.collection.objects.link(parent)
    parent.rotation_euler = (-0.22, 0.17, 0.41)
    parent.scale = (1.35, 0.74, 1.16)
    parent.location = (1.4, -0.8, 0.5)
    target.parent = parent
    target.location = (-0.46, 0.38, 0.77)
    target.rotation_euler = (0.43, -0.59, 0.26)
    target.scale = (-0.72, 1.16, 1.52)
    target.modifiers.new("Editable original stack", "SOLIDIFY").thickness = 0.053
    uv = mesh.uv_layers.new(name="Source UV")
    other = mesh.uv_layers.new(name="Other UV")
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[1].active_render = True
    for i in range(len(mesh.loops)):
        uv.uv[i].vector = (2.4 + i * 0.073, -0.7 - (i % 5) * 0.21)
        uv.pin[i].value = i % 4 == 0
        uv.vertex_selection[i].value = i % 3 == 1
        uv.edge_selection[i].value = i % 2 == 0
        other.uv[i].vector = (0.23 + i * 0.021, 1.7 + (i % 5) * 0.13)
        other.pin[i].value = i % 3 == 0
        other.vertex_selection[i].value = i % 2 == 1
        other.edge_selection[i].value = i % 7 == 1
    weights = mesh.attributes.new("Compare face attribute", "FLOAT", "FACE")
    for i, value in enumerate(weights.data):
        value.value = i * 0.125
    material = bpy.data.materials.get("Independent Wide") or bpy.data.materials.new("Independent Wide")
    material.use_nodes = True
    tree = material.node_tree
    if not any(n.type == "TEX_IMAGE" for n in tree.nodes):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.new("Independent Wide Image", width=256, height=64)
        node.select = True
        tree.nodes.active = node
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    base = bpy.data.materials.get("Comparison Placeholder") or bpy.data.materials.new("Comparison Placeholder")
    mesh.materials.append(base)
    target.material_slots[0].link = "OBJECT"
    target.material_slots[0].material = material
    for e in mesh.edges:
        if set(e.vertices) in ({1, 5}, {9, 10}):
            e.use_seam = True
    select(target)
    return target


def coordinates(o, name="Source UV"):
    return tuple(tuple(c.vector) for c in o.data.uv_layers[name].uv)


def invariants(o):
    mesh = o.data
    flags = lambda array: tuple(x.value for x in array)
    return (
        tuple(tuple(v.co) for v in mesh.vertices),
        tuple((tuple(e.vertices), e.use_seam) for e in mesh.edges),
        tuple((tuple(p.vertices), tuple(p.loop_indices), p.material_index) for p in mesh.polygons),
        tuple(x.value for x in mesh.attributes["Compare face attribute"].data),
        tuple((uv.name, uv.active_render, flags(uv.pin), flags(uv.vertex_selection),
               flags(uv.edge_selection)) for uv in mesh.uv_layers),
        mesh.uv_layers.active.name, coordinates(o, "Other UV"),
        tuple(tuple(row) for row in o.matrix_world), o.parent.name,
        tuple((m.name, m.type, m.thickness) for m in o.modifiers),
        tuple((x.link, x.material.name) for x in o.material_slots),
    )


def context_parts(screen_name):
    s = bpy.data.screens[screen_name]
    a = next(a for a in s.areas if a.type == "VIEW_3D")
    r = next(r for r in a.regions if r.type == "WINDOW")
    return dict(window=bpy.context.window, screen=s, area=a, region=r)


def direct_native(o, op_name, settings, view, pivot):
    select(o)
    scene = bpy.context.scene
    scene.tool_settings.transform_pivot_point = pivot
    scene.tool_settings.mesh_select_mode = (False, False, True)
    scene.tool_settings.use_uv_select_sync = True
    scene.cursor.location = (0.7, -1.2, 0.33)
    with bpy.context.temp_override(**context_parts(view)):
        rv3d = bpy.context.region_data
        assert rv3d is not None and bpy.context.space_data.type == "VIEW_3D"
        rotation = rv3d.view_rotation.copy().normalized()
        expected_matrix = rotation.inverted().to_matrix()
        measured = rv3d.view_matrix.to_3x3()
        view_error = max(abs(measured[i][j] - expected_matrix[i][j]) for i in range(3) for j in range(3))
        assert view_error < 1e-6, (view, view_error)
        assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
        try:
            bpy.ops.mesh.select_all(action="DESELECT")
            bm = bmesh.from_edit_mesh(o.data)
            bm.faces.ensure_lookup_table()
            for i in IDS:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(o.data, loop_triangles=False, destructive=False)
            op = getattr(bpy.ops.uv, op_name)
            assert op.poll() and op(**settings) == {"FINISHED"}
        finally:
            assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    return coordinates(o), tuple(rotation), view_error


def maximum_delta(a, b, ids):
    return max(abs(x-y) for i in ids for x,y in zip(a[i], b[i]))


def report_cases(out_dir, compare, http_fixture=False):
    if compare:
        sys.path[:0] = [str(ROOT / "server" / "modules" / name) for name in ("uv-01", "uv-02", "uv-12")]
        from uv_read import uv_metadata
        import uv_unwrap as uv_tools
        from native_projections import native_projection
    standard = dict(correct_aspect=True, clip_to_bounds=False, scale_to_bounds=False)
    directions = (
        ("equator", dict(direction="VIEW_ON_EQUATOR", align="POLAR_ZX", pole="PINCH", seam=False), "MEDIAN_POINT"),
        ("poles", dict(direction="VIEW_ON_POLES", align="POLAR_ZY", pole="FAN", seam=True), "CURSOR"),
        ("object", dict(direction="ALIGN_TO_OBJECT", align="POLAR_ZY", pole="PINCH", seam=True), "BOUNDING_BOX_CENTER"),
    )
    cases = [
        (kind, mode, settings | standard | (dict(radius=1.23) if kind == "cylinder" else {}), pivot, view)
        for kind in ("cylinder", "sphere")
        for mode, settings, pivot in directions
        for view in VIEWS
    ]
    cases += [
        ("cube", "auto", standard | {"scale_to_bounds": True}, "MEDIAN_POINT", VIEWS[0]),
        ("cube", "explicit", standard | {"cube_size": 1.0, "clip_to_bounds": True}, "CURSOR", VIEWS[1]),
        ("cube", "auto-size", standard, "MEDIAN_POINT", VIEWS[0]),
        ("cube", "explicit-size", standard | {"cube_size": 1.0}, "MEDIAN_POINT", VIEWS[0]),
    ]
    if http_fixture:
        target = fixture(HTTP_OBJECT)
        # The app server reloads this source on every request. Each command
        # must use the same stored pivot/cursor as its independent oracle.
        # All remaining cases keep the exact same mesh, material and transform.
        for pivot in sorted({case[3] for case in cases}):
            scene = bpy.context.scene
            scene.tool_settings.transform_pivot_point = pivot
            scene.cursor.location = (0.7, -1.2, 0.33)
            assert bpy.ops.wm.save_as_mainfile(filepath=str(out_dir / f"uv12-source-{pivot}.blend")) == {"FINISHED"}
        (out_dir / "uv12-source-state.json").write_text(json.dumps({
            "object": HTTP_OBJECT, "coordinates": coordinates(target), "invariants": invariants(target),
        }))
    results = {}
    persist = {}
    loop_ids = ()
    for i, (kind, mode, native_opts, pivot, view) in enumerate(cases):
        ref = fixture(f"Oracle {i}")
        unmodified = coordinates(ref)
        loop_ids = tuple(j for i in IDS for j in ref.data.polygons[i].loop_indices)
        outside = set(range(len(unmodified))) - set(loop_ids)
        expected, quat, view_error = direct_native(ref, f"{kind}_project", native_opts, view, pivot)
        assert maximum_delta(unmodified, expected, loop_ids) > 0.1
        assert all(expected[j] == unmodified[j] for j in outside)
        parity = None
        if compare:
            target = fixture(f"UV12 Applied {i}")
            baseline = coordinates(target)
            before_other = invariants(target)
            args = payload(kind, native_opts, quat)
            deps = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)
            preview = native_projection(target, args, 30000, preview=True, **deps)
            assert coordinates(target) == baseline and invariants(target) == before_other, (kind, mode, view, "preview mutation")
            applied = native_projection(target, args, 30000, **deps)
            actual = coordinates(target)
            assert preview["coordinates"] == applied["coordinates"], (kind, mode, view, "preview vs apply")
            assert len(preview["coordinates"]) == len(loop_ids)
            assert invariants(target) == before_other, (kind, mode, view, "geometry/UV flags/attributes changed")
            assert all(actual[j] == baseline[j] for j in outside), (kind, mode, view, "unselected UV changed")
            parity = maximum_delta(actual, expected, loop_ids)
            assert parity < EPS, (kind, mode, view, parity)
            persist[target.name] = (actual, before_other)
        results[(kind, mode, view)] = dict(viewRotation=quat, coordinates=expected,
                                            oracleMatrixError=view_error, nativeError=parity,
                                            pivot=pivot, payload=payload(kind, native_opts, quat))
        print(f"PASS {kind} {mode} {view} pivot={pivot}: native compare delta={parity}", flush=True)
    dependence = {}
    for kind in ("cylinder", "sphere"):
        for mode, _, _ in directions:
            delta = maximum_delta(*(results[kind, mode, v]["coordinates"] for v in VIEWS), loop_ids)
            assert (delta < EPS if mode == "object" else delta > 0.03), (kind, mode, delta)
            dependence[f"{kind}/{mode}"] = delta
    cube_size_delta = maximum_delta(results["cube", "auto-size", VIEWS[0]]["coordinates"],
                                    results["cube", "explicit-size", VIEWS[0]]["coordinates"], loop_ids)
    assert cube_size_delta > 0.1
    if compare:
        f = str(out_dir / "uv12-reopened.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=f) == {"FINISHED"}
        assert bpy.ops.wm.open_mainfile(filepath=f) == {"FINISHED"}
        for name, (values, metadata) in persist.items():
            o = bpy.data.objects[name]
            assert coordinates(o) == values and invariants(o) == metadata, (name, "reopen changed result")
        print(f"PASS saved and reopened {len(persist)} projections with exact mesh/UV/attribute invariants", flush=True)
    evidence = {"blender": bpy.app.version_string, "selectedFaces": IDS, "selectedLoops": loop_ids,
                "viewDependence": dependence, "cubeAutoVsExplicit": cube_size_delta, "savedReopened": len(persist),
                "cases": {"/".join(k):v for k,v in results.items()}}
    (out_dir / "uv12-verification.json").write_text(json.dumps(evidence, indent=2))
    print("Evidence:", out_dir, json.dumps({**dependence, "cubeAutoVsExplicit":cube_size_delta}), flush=True)


def payload(kind, options, view_rotation):
    # Keep this independent of the frontend builder: the request and the
    # native oracle option dictionaries exercise distinct translation paths.
    fields = {
        "projection": kind.upper(), "mode": "f", "ids": list(IDS), "uvMap": "Source UV",
        "correctAspect": options["correct_aspect"], "clipToBounds": options["clip_to_bounds"],
        "scaleToBounds": options["scale_to_bounds"],
    }
    if kind == "cube":
        fields["cubeSize"] = options.get("cube_size")
    else:
        fields |= {key:options[key] for key in ("direction", "align", "pole", "seam")}
        if kind == "cylinder":
            fields["radius"] = options["radius"]
        if fields["direction"] != "ALIGN_TO_OBJECT":
            fields["viewRotation"] = list(view_rotation)
    return fields


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--oracle-only", action="store_true")
    parser.add_argument("--out-dir", type=pathlib.Path)
    parser.add_argument("--http-fixture", action="store_true")
    parser.add_argument("--inspect", action="store_true", help="Print native reopened HTTP projection state")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.inspect:
        target = bpy.data.objects[HTTP_OBJECT]
        bpy.context.view_layer.update()
        print("UV12_HTTP_REOPEN " + json.dumps({
            "object": HTTP_OBJECT, "coordinates": coordinates(target), "invariants": invariants(target),
        }), flush=True)
    else:
        out = args.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv12-independent-"))
        out.mkdir(parents=True, exist_ok=True)
        report_cases(out, not args.oracle_only, args.http_fixture)
