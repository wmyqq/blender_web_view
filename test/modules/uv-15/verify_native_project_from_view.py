"""UV-15 Blender 4.3.2 Project from View independent oracle.

  blender -b --factory-startup -t 2 --python-exit-code 1 \
    --python test/modules/uv-15/verify_native_project_from_view.py -- --oracle-only

Actual native operator cases use populated Blender RegionView3D contexts from
factory startup, not approximated orientation. Six regular orthographic axis
matrix cases are separately labelled analytic source-formula checks: they do
not claim six live Blender GUI RegionView3D orientations.
"""
import argparse
import json
import pathlib
import sys
import tempfile

import bmesh
import bpy
from mathutils import Vector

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
HTTP_OBJECT = "UV-15 HTTP Oracle Trial"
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
        node.image.pack()
        node.select = True
        tree.nodes.active = node
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    base = bpy.data.materials.get("Comparison Placeholder") or bpy.data.materials.new("Comparison Placeholder")
    mesh.materials.append(base)
    target.material_slots[0].link = "OBJECT"
    target.material_slots[0].material = material
    tall = bpy.data.materials.get("Independent Tall") or bpy.data.materials.new("Independent Tall")
    tall.use_nodes = True
    if not any(n.type == "TEX_IMAGE" for n in tall.node_tree.nodes):
        node = tall.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.new("Independent Tall Image", width=64, height=256)
        node.image.pack()
        node.select = True
        tall.node_tree.nodes.active = node
        shader = next(n for n in tall.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        tall.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(tall)
    for face in mesh.polygons:
        face.material_index = face.index % 2
    mesh.polygons[2].hide = True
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
        tuple((tuple(p.vertices), tuple(p.loop_indices), p.material_index, p.hide) for p in mesh.polygons),
        tuple(x.value for x in mesh.attributes["Compare face attribute"].data),
        tuple((uv.name, uv.active_render, flags(uv.pin), flags(uv.vertex_selection),
               flags(uv.edge_selection)) for uv in mesh.uv_layers),
        mesh.uv_layers.active.name, coordinates(o, "Other UV"),
        tuple(tuple(row) for row in o.matrix_world), o.parent.name,
        tuple((m.name, m.type, m.thickness) for m in o.modifiers),
        tuple((x.link, x.material.name) for x in o.material_slots),
    )


DEFAULT = dict(orthographic=False, camera_bounds=False, correct_aspect=False,
               clip_to_bounds=False, scale_to_bounds=False)


def flatten(matrix):
    return [float(v) for row in matrix for v in row]


def body(view, options):
    return dict(mode="f", ids=list(IDS), uvMap="Source UV", view=view,
                orthographic=options["orthographic"], cameraBounds=options["camera_bounds"],
                correctAspect=options["correct_aspect"], clipToBounds=options["clip_to_bounds"],
                scaleToBounds=options["scale_to_bounds"])


def real_parts(screen_name, index=0):
    screen = bpy.data.screens[screen_name]
    area = [a for a in screen.areas if a.type == "VIEW_3D"][index]
    region = next(r for r in area.regions if r.type == "WINDOW")
    return dict(window=bpy.context.window, screen=screen, area=area, region=region)


def real_native(target, screen_name, index, options):
    select(target)
    settings = bpy.context.scene.tool_settings
    settings.mesh_select_mode = (False, False, True)
    settings.use_uv_select_sync = False
    with bpy.context.temp_override(**real_parts(screen_name, index)):
        region = bpy.context.region
        rv = bpy.context.region_data
        assert rv is not None and rv.view_perspective == "PERSP"
        v = rv.view_matrix.copy()
        p = rv.window_matrix.copy()
        combined = flatten(p @ v)
        error = max(abs(a-b) for a, b in zip(combined, flatten(rv.perspective_matrix)))
        assert error < EPS, (screen_name, error)
        view = dict(kind="PERSP", width=region.width, height=region.height,
                    viewMatrix=flatten(v), projectionMatrix=flatten(p))
        assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
        try:
            bpy.ops.mesh.select_all(action="DESELECT")
            bm = bmesh.from_edit_mesh(target.data)
            bm.faces.ensure_lookup_table()
            for i in IDS:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(target.data, loop_triangles=False, destructive=False)
            op = bpy.ops.uv.project_from_view
            assert op.poll() and op(**options) == {"FINISHED"}
        finally:
            assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    return coordinates(target), view


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def matvec(flat, xyz):
    return [dot(flat[i:i+4], xyz) for i in range(0, 16, 4)]


def analytic_projection(target, view, options):
    """Independent BLI_uvproject_from_view (ordinary viewport) oracle.

    Double precision reference with float32 Blender archival inputs; tolerances
    compare native float-valued output, not visual similarity.
    """
    mesh = target.data
    result = list(coordinates(target))
    selected = [i for j in IDS for i in mesh.polygons[j].loop_indices]
    width, height = view["width"], view["height"]
    max_side = max(width, height)
    for i in selected:
        loop = mesh.loops[i]
        local = tuple(mesh.vertices[loop.vertex_index].co)
        affine = flatten(target.matrix_world)
        if options["orthographic"]:
            # Native forced Orthographic strips the object/view translations,
            # then adds negative average object location (single-object case).
            world = matvec(affine, (*local, 0.0))
            world[:3] = [x-y for x, y in zip(world, target.matrix_world.translation)]
            v = matvec(view["viewMatrix"], (*world[:3], 0.0))
            result[i] = v[:2]
        else:
            world = matvec(affine, (*local, 1.0))
            clip = matvec(view["projectionMatrix"], matvec(view["viewMatrix"], world))
            factors = (width/(2*max_side), height/(2*max_side))
            div = clip[3] if abs(clip[3]) > 0.00001 else 1.0
            result[i] = [0.5 + s*x/div for s, x in zip(factors, clip)]
    if options["correct_aspect"]:
        # Independently assigned 256×64 wide and 64×256 tall material texture.
        for j in IDS:
            axis = mesh.polygons[j].material_index
            for i in mesh.polygons[j].loop_indices:
                result[i][axis] = .5 + (result[i][axis]-.5)/4.
    if options["scale_to_bounds"]:
        mins = [min(result[i][axis] for i in selected) for axis in range(2)]
        spans = [max(result[i][axis] for i in selected)-mins[axis] for axis in range(2)]
        for i in selected:
            result[i] = [(x-lo)/span if span > 0 else 0.0 for x, lo, span in zip(result[i], mins, spans)]
    elif options["clip_to_bounds"]:
        for i in selected:
            result[i] = [min(1.0, max(0.0, x)) for x in result[i]]
    return tuple(map(tuple, result))


def orthographic_view(axis, width, height):
    # Explicit Blender world camera direction and roll, camera looks down -Z.
    directions = {
        "front": ((0, -1, 0), (0, 0, 1)), "back": ((0, 1, 0), (0, 0, 1)),
        "left": ((-1, 0, 0), (0, 0, 1)), "right": ((1, 0, 0), (0, 0, 1)),
        "top": ((0, 0, 1), (0, 1, 0)), "bottom": ((0, 0, -1), (0, -1, 0)),
    }
    outward, up = map(Vector, directions[axis])
    right = up.cross(outward)
    center = Vector((1.1, -.4, .2))
    eye = center + 10*outward
    view_rows = [[*axis, -axis.dot(eye)] for axis in (right, up, outward)]
    view_rows.append([0., 0., 0., 1.])
    span_x, span_y = 4.8*width/max(width, height), 4.8*height/max(width, height)
    p = [[2/span_x, 0., 0., 0.], [0., 2/span_y, 0., 0.],
         [0., 0., -2/99.9, -100.1/99.9], [0., 0., 0., 1.]]
    return dict(kind="ORTHO", width=width, height=height,
                viewMatrix=flatten(view_rows), projectionMatrix=flatten(p))


def delta(a, b, ids=None):
    ids = range(len(a)) if ids is None else ids
    return max((abs(x-y) for i in ids for x, y in zip(a[i], b[i])), default=0.0)


def state(target):
    return dict(object=target.name, coordinates=coordinates(target), invariants=invariants(target))


def test_cases(out, compare, http_fixture):
    if compare:
        sys.path[:0] = [str(ROOT / "server" / "modules" / x) for x in ("uv-01", "uv-02", "uv-15")]
        from uv_read import uv_metadata
        import uv_unwrap as uv_tools
        from project_from_view import project_from_view

    base = fixture(HTTP_OBJECT)
    before = coordinates(base)
    selected = [i for j in IDS for i in base.data.polygons[j].loop_indices]
    outside = sorted(set(range(len(before)))-set(selected))
    if http_fixture:
        filepath = str(out/"uv15-source.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=filepath) == {"FINISHED"}
        (out/"uv15-source-state.json").write_text(json.dumps(state(base)))

    direct = [
        ("shading-persp", "Shading", 0, DEFAULT),
        ("animation-persp", "Animation", 1, DEFAULT),
        ("uv-editing-portrait-persp", "UV Editing", 0, DEFAULT),
        ("shading-texture-aspect", "Shading", 0, DEFAULT | dict(correct_aspect=True)),
        ("shading-camera-bounds-ignored", "Shading", 0, DEFAULT | dict(camera_bounds=True)),
        ("shading-forced-ortho", "Shading", 0, DEFAULT | dict(orthographic=True)),
        ("animation-forced-ortho-aspect", "Animation", 1, DEFAULT | dict(orthographic=True, correct_aspect=True)),
        ("shading-force-ortho-clip", "Shading", 0, DEFAULT | dict(orthographic=True, correct_aspect=True, clip_to_bounds=True)),
        ("shading-force-ortho-bounds", "Shading", 0, DEFAULT | dict(orthographic=True, correct_aspect=True, clip_to_bounds=True, scale_to_bounds=True)),
        ("portrait-persp-bounds", "UV Editing", 0, DEFAULT | dict(correct_aspect=True, scale_to_bounds=True)),
    ]
    records = {}
    for name, screen, ai, opts in direct:
        ref = fixture("Native " + name)
        assert delta(coordinates(ref), before) == 0
        native, view = real_native(ref, screen, ai, opts)
        assert all(native[i] == before[i] for i in outside), name
        predicted = analytic_projection(base, view, opts)
        err = delta(native, predicted, selected)
        assert err < 8e-6, (name, err)
        records[name] = dict(source="actual Blender native operator", coordinates=native, payload=body(view, opts), analyticDelta=err)
        print(f"PASS direct native {name}: {view['width']}×{view['height']} formula delta={err:.8g}", flush=True)

    ortho_dims = ((975,601), (601,975), (800,800))
    for i, axis in enumerate(("front","back","left","right","top","bottom")):
        view = orthographic_view(axis, *ortho_dims[i%len(ortho_dims)])
        opts = DEFAULT | dict(correct_aspect=i%2 == 0, scale_to_bounds=i%3 == 1)
        expected = analytic_projection(base, view, opts)
        records["matrix-ortho-"+axis] = dict(source="independent source-formula, not a live Blender region",
                                             coordinates=expected, payload=body(view, opts))
        print(f"PASS analytic orthographic matrix {axis}: {view['width']}×{view['height']}", flush=True)
    assert delta(records["shading-persp"]["coordinates"], records["shading-camera-bounds-ignored"]["coordinates"]) == 0.0
    assert delta(records["shading-persp"]["coordinates"], records["animation-persp"]["coordinates"], selected) > 0.01
    assert delta(records["shading-texture-aspect"]["coordinates"], records["shading-persp"]["coordinates"], selected) > 0.01
    for name in ("shading-force-ortho-bounds", "portrait-persp-bounds"):
        for axis in range(2):
            vals = [records[name]["coordinates"][i][axis] for i in selected]
            assert abs(min(vals)) < EPS and abs(max(vals)-1.0) < EPS
    persisted = {}
    if compare:
        deps = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)
        for name, rec in records.items():
            target = fixture("UV15 Applied " + name)
            before_other = invariants(target)
            preview = project_from_view(target, rec["payload"], 30000, preview=True, **deps)
            assert coordinates(target) == before and invariants(target) == before_other, (name, "preview mutation")
            result = project_from_view(target, rec["payload"], 30000, **deps)
            actual = coordinates(target)
            assert preview["coordinates"] == result["coordinates"]
            assert invariants(target) == before_other and all(actual[i] == before[i] for i in outside)
            rec["leafDelta"] = err = delta(actual, rec["coordinates"], selected)
            assert err < 8e-6, (name, err)
            persisted[target.name] = state(target)
            print(f"PASS leaf parity {name}: delta={err:.8g}", flush=True)
        f = str(out/"uv15-reopened.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=f) == {"FINISHED"}
        assert bpy.ops.wm.open_mainfile(filepath=f) == {"FINISHED"}
        for name, expected in persisted.items():
            assert state(bpy.data.objects[name]) == expected, (name, "native reopen changed result")
    evidence = dict(blender=bpy.app.version_string, selectedFaces=IDS, selectedLoops=selected,
                    cases=records, directNativeCount=len(direct), orthographicMatrixCount=6, savedReopened=len(persisted))
    (out/"uv15-verification.json").write_text(json.dumps(evidence, indent=2))
    print(f"PASS {len(direct)} direct native + 6 analytical axis matrices; {len(persisted)} native reopened: {out}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--oracle-only", action="store_true")
    parser.add_argument("--out-dir", type=pathlib.Path)
    parser.add_argument("--http-fixture", action="store_true")
    parser.add_argument("--inspect", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if args.inspect:
        bpy.context.view_layer.update()
        print("UV15_HTTP_REOPEN " + json.dumps(state(bpy.data.objects[HTTP_OBJECT])), flush=True)
    else:
        out = args.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv15-native-oracle-"))
        out.mkdir(parents=True, exist_ok=True)
        test_cases(out, not args.oracle_only, args.http_fixture)
