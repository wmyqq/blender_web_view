"""Independent Blender 4.3.2 UV-16 real UV Editor operator oracle and fixture.

    blender -b --factory-startup -t 2 --python-exit-code 13 \
      --python test/modules/uv-16/verify_native_uv_transform.py -- --out-dir /tmp/uv16-evidence

The web contract receives original face/corner IDs. Oracle cases install the
corresponding UV BMesh selection directly; they test native G/R/S arithmetic,
not Blender's mouse picking or a simulated UV Editor. The separate HTTP test
takes .blend archives through the actual worker, compares original per-corner
coordinates to these results, and checks original flags/topology and undo.
"""
import argparse
import json
import math
import pathlib
import sys
import tempfile

import bmesh
import bpy


NAME = "UV-16 Split Seams"
ACTIVE = "UV Active"
OTHER = "UV Untouched"
OUTSIDE = "Unrelated control"
LARGE = "UV-16 32 by 32 Quad Island"
EPS = 2e-6
VERTICES = [
    (0.0, 0.0, 0.0), (1.0, 0.0, 0.1), (2.0, 0.0, -0.3), (0.0, 1.0, 0.1),
    (1.0, 1.0, 0.2), (2.0, 1.0, 0.4), (3.0, 0.0, -0.2), (3.0, 1.0, 0.75),
    (-2.0, 0.0, 0.3), (-1.0, 0.0, 0.1), (-1.0, 1.0, 0.2), (-2.0, 1.0, 0.0),
    (4.0, 0.0, 0.0), (5.0, 0.0, 0.2), (5.0, 1.0, 0.1), (4.0, 1.0, 0.5),
    (5.0, 2.0, 0.5), (6.0, 2.0, 0.0), (6.5, 2.5, 0.2), (6.0, 3.0, 0.6), (5.0, 3.0, 0.0),
]
FACES = [
    (0, 1, 4, 3), (1, 2, 5, 4), (2, 6, 7, 5), (8, 9, 10, 11),
    (12, 13, 14, 15), (16, 17, 18, 19, 20),
]
# Faces 0/1 are one two-face UV island, split from face 2 by seam.
# Face 3 is a topologically disconnected island with coordinates equal to
# every corner of face 0. Face 4 is hidden, with matching face 0 coordinates.
UVS = [
    ((-.2, .25), (.3, .18), (.48, .77), (-.1, .91)),
    ((.3, .18), (.9, -.15), (1.08, .6), (.48, .77)),
    ((1.5, -.3), (2.1, -.4), (2.3, .4), (1.8, .7)),
    ((-.2, .25), (.3, .18), (.48, .77), (-.1, .91)),
    ((-.2, .25), (.3, .18), (.48, .77), (-.1, .91)),
    ((.18, -1.4), (.8, -1.4), (1.3, -1.05), (.7, -.7), (.1, -.9)),
]
SELECTIONS = {
    "single-pin": [(0, 1)],
    "stitched-edge": [(0, 1), (0, 2), (1, 0), (1, 3)],
    "split-edge-only": [(1, 1), (1, 2)],
    "island": [(f, c) for f in (0, 1) for c in range(4)],
    "ngon-and-split": [(5, 4), (2, 1), (5, 0)],
    "coincident-disjoint": [(3, 0), (3, 1), (3, 2), (3, 3)],
}
CASES = [
    ("G single pinned with coincident unselected", "VERTEX", "single-pin", "G", (.13, .25), (1.75, -.4)),
    ("G stitched edge", "EDGE", "stitched-edge", "G", (-.4, .71), (-.35, .41)),
    ("G split side only", "EDGE", "split-edge-only", "G", (0., 0.), (.3, 0.)),
    ("R island +90 mathematical CCW", "ISLAND", "island", "R", (.35, .42), math.pi/2),
    ("R matching coords disconnected island -90", "ISLAND", "coincident-disjoint", "R", (.35, .42), -math.pi/2),
    ("R mixed n-gon and split", "VERTEX", "ngon-and-split", "R", (.27, .13), -.73),
    ("S island negative U", "ISLAND", "island", "S", (-.25, .63), (-1.4, 1.7)),
    ("S stitched edge zero U and preserve V", "EDGE", "stitched-edge", "S", (.15, -.8), (0., 1.)),
    ("S mixed n-gon and split negative both", "VERTEX", "ngon-and-split", "S", (.7, -.66), (-2., -.38)),
    ("S split side only preserve U", "EDGE", "split-edge-only", "S", (.49, .32), (1., .41)),
]


def select(o):
    for old in bpy.context.selected_objects:
        old.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.context.view_layer.update()


def create(name):
    mesh = bpy.data.meshes.new(name + " original mesh")
    mesh.from_pydata(VERTICES, [], FACES)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    select(o)
    return o


def fixture():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    target = create(NAME)
    mesh = target.data
    parent = bpy.data.objects.new("Parent for object transform", None)
    bpy.context.scene.collection.objects.link(parent)
    parent.location = (1.4, -.8, .5)
    parent.rotation_euler = (.21, -.33, .17)
    parent.scale = (.75, 1.34, 1.77)
    target.parent = parent
    target.location = (-.4, .35, .13)
    target.rotation_euler = (-.41, .27, -.58)
    target.scale = (-1.17, .83, 1.43)
    target.modifiers.new("Editable Mirror before Solidify", "MIRROR")
    target.modifiers.new("Editable Solidify after Mirror", "SOLIDIFY").thickness = .057
    empty = bpy.data.objects.new(OUTSIDE, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.location = (2.5, -6.1, 1.8)
    empty["preserved"] = "unrelated data"
    target["preserved"] = "mesh ID properties"
    mesh["preserved"] = 3.25
    uv = mesh.uv_layers.new(name=ACTIVE)
    other = mesh.uv_layers.new(name=OTHER)
    mesh.uv_layers.active_index = 0
    other.active_render = True
    for f in mesh.polygons:
        for c, i in enumerate(f.loop_indices):
            uv.uv[i].vector = UVS[f.index][c]
            uv.pin[i].value = i % 4 == 1
            uv.vertex_selection[i].value = i % 3 == 1
            uv.edge_selection[i].value = i % 3 == 2
            other.uv[i].vector = (.9 + i * .13, -.7 + (i % 5) * .081)
            other.pin[i].value = i % 3 == 0
    # Build both Boolean flag families on the active map only. Missing flags
    # on the other map must stay missing (getter access may instantiate them).
    for name, kind, domain, count in (
        ("Weights", "FLOAT", "POINT", len(mesh.vertices)),
        ("Edge group", "INT", "EDGE", len(mesh.edges)),
        ("Face tag", "INT", "FACE", len(mesh.polygons)),
        ("Corner weights", "FLOAT", "CORNER", len(mesh.loops)),
    ):
        a = mesh.attributes.new(name, kind, domain)
        for i in range(count):
            a.data[i].value = ((i % 7) - 3) * (.125 if kind == "FLOAT" else 3)
    for i in range(2):
        mesh.materials.append(bpy.data.materials.new(f"Face material {i}"))
    for f in mesh.polygons:
        f.material_index = f.index % 2
        f.use_smooth = f.index % 3 == 1
        f.select = f.index in (0, 2)
    mesh.polygons[4].hide = True
    for e in mesh.edges:
        if set(e.vertices) == {2, 5}:
            e.use_seam = True
        e.select = e.index % 5 == 2
    for v in mesh.vertices:
        v.select = v.index % 4 == 3
    color = mesh.color_attributes.new("UV invariant color", "FLOAT_COLOR", "CORNER")
    for i, item in enumerate(color.data):
        item.color = ((i % 4)*.125, .25, .5, 1.)
    mesh.color_attributes.active_color = color
    mesh.attributes.active = mesh.attributes["Face tag"]
    bpy.context.view_layer.update()
    return target


def coordinates(o, name=ACTIVE):
    return [tuple(x.vector) for x in o.data.attributes[name].data]


def flags(mesh, name):
    a = mesh.attributes.get(name)
    return None if a is None else [x.value for x in a.data]


def state(o):
    mesh = o.data
    info = {
        "vertices": [(list(v.co), v.select, v.hide) for v in mesh.vertices],
        "edges": [(list(e.vertices), e.select, e.hide, e.use_seam) for e in mesh.edges],
        "faces": [(list(f.vertices), list(f.loop_indices), f.select, f.hide, f.use_smooth, f.material_index) for f in mesh.polygons],
        "loops": [(l.vertex_index, l.edge_index) for l in mesh.loops],
        "attributeSchema": [(a.name, a.data_type, a.domain) for a in mesh.attributes],
        "attributeFocus": mesh.attributes.active.name,
        "colorFocus": mesh.color_attributes.active_color.name,
        "color": [list(a.color) for a in mesh.attributes["UV invariant color"].data],
        "custom": {name: flags(mesh, name) for name in ("Weights", "Edge group", "Face tag", "Corner weights")},
        "active": mesh.uv_layers.active.name,
        "maps": [(x.name, x.active_render, x.active_clone) for x in mesh.uv_layers],
        "flags": {p + x.name: flags(mesh, p+x.name) for x in mesh.uv_layers for p in (".vs.", ".es.", ".pn.")},
        "otherUV": coordinates(o, OTHER),
        "materials": [(x.link, x.material.name) for x in o.material_slots],
        "modifiers": [(m.name, m.type, m.show_viewport, m.thickness if m.type == "SOLIDIFY" else list(m.use_axis)) for m in o.modifiers],
        "transform": (list(o.location), list(o.rotation_euler), list(o.scale), o.parent.name),
        "parent": (list(o.parent.location), list(o.parent.rotation_euler), list(o.parent.scale)),
        "unrelated": (list(bpy.data.objects[OUTSIDE].location), bpy.data.objects[OUTSIDE]["preserved"]),
        "idProperties": (o["preserved"], mesh["preserved"]),
    }
    return {"object": o.name, "coordinates": coordinates(o), "invariants": info}


def selected_indices(o, refs):
    return [o.data.polygons[f].loop_indices[c] for f, c in refs]


def native_transform(src, mode, refs, kind, pivot, value):
    mesh = src.data.copy()
    probe = bpy.data.objects.new(f"Native test {kind}", mesh)
    bpy.context.scene.collection.objects.link(probe)
    select(probe)
    settings = bpy.context.scene.tool_settings
    settings.use_uv_select_sync = False
    settings.uv_sticky_select_mode = "DISABLED"
    settings.uv_select_mode = mode
    settings.mesh_select_mode = (False, False, True)
    # Factory Layout area converted to the real UV Editor, not a mock context.
    # Leaving image unset gives ordinary UV units (no image-aspect correction).
    a = next(a for a in bpy.context.window.screen.areas if a.type in ("VIEW_3D", "IMAGE_EDITOR"))
    a.ui_type = "UV"
    r = next(r for r in a.regions if r.type == "WINDOW")
    chosen = set(refs)
    try:
        assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
        bm = bmesh.from_edit_mesh(mesh)
        bm.faces.ensure_lookup_table()
        uv = bm.loops.layers.uv.active
        assert uv.name == ACTIVE
        for f in bm.faces:
            f.select_set(not f.hide)
            for c, l in enumerate(f.loops):
                slot = l[uv]
                slot.select = (f.index, c) in chosen
                slot.select_edge = slot.select and (f.index, (c+1) % len(f.loops)) in chosen
        bm.select_flush_mode()
        assert all(not bm.faces[f].hide and bm.faces[f].select for f, c in chosen)
        assert sum(l[uv].select for f in bm.faces for l in f.loops) == len(refs)
        bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
        with bpy.context.temp_override(area=a, region=r):
            space = bpy.context.space_data
            assert a.ui_type == "UV" and space.mode == "UV" and space.image is None
            space.pivot_point = "CURSOR"
            space.cursor_location = pivot
            if kind == "G":
                op, kwargs = bpy.ops.transform.translate, {"value": (*value, 0.)}
            elif kind == "R":
                # Native transform RNA positive angle is CLOCKWISE in the UV
                # Editor. Web payload uses mathematical Y-up CCW positive.
                op, kwargs = bpy.ops.transform.rotate, {"value": -value, "orient_axis": "Z"}
            else:
                op, kwargs = bpy.ops.transform.resize, {"value": (*value, 1.)}
            assert op.poll()
            assert op("EXEC_DEFAULT", **kwargs) == {"FINISHED"}
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
        topo = lambda m: ([(tuple(f.vertices), tuple(f.loop_indices)) for f in m.polygons],
                          [(l.vertex_index, l.edge_index) for l in m.loops])
        assert topo(mesh) == topo(src.data), "Native direct selection changed original reference ordering"
        return coordinates(probe)
    finally:
        if probe.mode == "EDIT":
            bpy.ops.object.mode_set(mode="OBJECT")
        bpy.data.objects.remove(probe, do_unlink=True)
        bpy.data.meshes.remove(mesh)


def native_linked_probe(src):
    """Check mere mesh seam marking versus actually split UV endpoints."""
    findings = []
    a = next(a for a in bpy.context.window.screen.areas if a.type in ("VIEW_3D", "IMAGE_EDITOR"))
    a.ui_type = "UV"
    r = next(r for r in a.regions if r.type == "WINDOW")
    settings = bpy.context.scene.tool_settings
    settings.use_uv_select_sync = False
    settings.uv_select_mode = "ISLAND"
    settings.uv_sticky_select_mode = "DISABLED"
    settings.mesh_select_mode = (False, False, True)
    for seam in (False, True):
        mesh = src.data.copy()
        probe = bpy.data.objects.new("Native matched UV seam probe", mesh)
        bpy.context.scene.collection.objects.link(probe)
        select(probe)
        try:
            stitched = next(e for e in mesh.edges if set(e.vertices) == {1,4})
            stitched.use_seam = seam
            assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
            bm = bmesh.from_edit_mesh(mesh)
            uv = bm.loops.layers.uv.active
            for f in bm.faces:
                f.select_set(not f.hide)
                for l in f.loops:
                    l[uv].select = (f.index == 0)
                    l[uv].select_edge = (f.index == 0)
            bm.select_flush_mode()
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with bpy.context.temp_override(area=a, region=r):
                op = bpy.ops.uv.select_linked
                assert op.poll() and op() == {"FINISHED"}
            partial = [f.index for f in bm.faces if any(l[uv].select for l in f.loops)
                       and not all(l[uv].select for l in f.loops)]
            faces = sorted(f.index for f in bm.faces if all(l[uv].select for l in f.loops))
            assert not partial and faces == [0,1], (seam, faces, partial)
            findings.append(dict(meshSeam=seam, linkedFaces=faces))
        finally:
            if probe.mode == "EDIT":
                bpy.ops.object.mode_set(mode="OBJECT")
            bpy.data.objects.remove(probe, do_unlink=True)
            bpy.data.meshes.remove(mesh)
    print("PASS actual Blender UV Editor select_linked: coincident UV edge links even if mesh seam marked; split/disjoint/hidden excluded", flush=True)
    return findings


def native_point_contact_probe():
    """Shared location uses source IDs, even for contacts without an edge."""
    mesh = bpy.data.meshes.new("Native one-vertex contact")
    mesh.from_pydata([(i % 3, i // 3, i*.03) for i in range(9)], [],
                     [(0,1,2), (0,3,4), (0,5,6), (7,8,5)])
    o = bpy.data.objects.new("Native one-vertex contact", mesh)
    bpy.context.scene.collection.objects.link(o)
    select(o)
    a = next(a for a in bpy.context.window.screen.areas if a.type in ("VIEW_3D", "IMAGE_EDITOR"))
    a.ui_type = "UV"
    r = next(r for r in a.regions if r.type == "WINDOW")
    settings = bpy.context.scene.tool_settings
    settings.use_uv_select_sync = False
    settings.uv_select_mode = "ISLAND"
    settings.uv_sticky_select_mode = "DISABLED"
    settings.mesh_select_mode = (False, False, True)
    uv = mesh.uv_layers.new(name=ACTIVE)
    contact = (.125,.125)
    locations = ((contact,(.375,.125),(.375,.375)),
                 (contact,(.05,-.25),(-.1,-.2)),
                 ((.125,.875),(.375,.875),(.375,1.0)),
                 (contact,(.375,.125),(.375,.375)))
    for f, points in zip(mesh.polygons, locations):
        for i, point in zip(f.loop_indices, points):
            uv.uv[i].vector = point
    try:
        assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
        bm = bmesh.from_edit_mesh(mesh)
        layer = bm.loops.layers.uv.active

        def seed(face):
            for f in bm.faces:
                f.select_set(True)
                for l in f.loops:
                    l[layer].select = f.index == face
                    l[layer].select_edge = f.index == face
            bm.select_flush_mode()
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)

        def selected():
            return sorted((f.index,c) for f in bm.faces for c,l in enumerate(f.loops) if l[layer].select)

        seed(0)
        with bpy.context.temp_override(area=a, region=r):
            assert bpy.ops.uv.select_linked() == {"FINISHED"}
            island = selected()
            assert island == [(f,c) for f in (0,1) for c in range(3)]
        settings.uv_select_mode = "VERTEX"
        results = dict(island=island)
        for sticky, expected in (("DISABLED",[(0,0)]), ("SHARED_LOCATION",[(0,0),(1,0)]),
                                 ("SHARED_VERTEX",[(0,0),(1,0),(2,0)])):
            settings.uv_sticky_select_mode = sticky
            seed(-1)
            # Background WINDOW regions have uninitialized View2D hit-test
            # radii. Keep the native UV area, but pass explicit UV coords and
            # no region so Blender uses its unbounded nearest-point check.
            with bpy.context.temp_override(area=a, region=None):
                assert "FINISHED" in bpy.ops.uv.select(location=contact)
                results[sticky] = selected()
                assert results[sticky] == expected, (sticky, results)
        print("PASS actual Blender UV Editor vertex sticky and island point-contact; UV split/other source vertex excluded", flush=True)
        return results
    finally:
        if o.mode == "EDIT":
            bpy.ops.object.mode_set(mode="OBJECT")
        bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.meshes.remove(mesh)


def native_island_tolerance_probe():
    """Prove native linked island U/V tolerances and non-transitive seed order."""
    settings = bpy.context.scene.tool_settings
    settings.use_uv_select_sync = False
    settings.uv_select_mode = "ISLAND"
    settings.uv_sticky_select_mode = "DISABLED"
    settings.mesh_select_mode = (False, False, True)
    a = next(a for a in bpy.context.window.screen.areas if a.type in ("VIEW_3D", "IMAGE_EDITOR"))
    a.ui_type = "UV"
    r = next(r for r in a.regions if r.type == "WINDOW")
    chain = dict(A=(0,0), B=(.000075,0), C=(.00015,0))
    cases = [
        ("diagonal per-axis", "AB", dict(A=(0,0), B=(.00008,.00008)), "AB"),
        ("inclusive boundary", "AB", dict(A=(0,0), B=(.0001,0)), "AB"),
        ("outside tolerance", "AB", dict(A=(0,0), B=(.000101,0)), "A"),
        ("descending seed C", "ABC", chain, "A"),
        ("descending seed A", "CBA", chain, "AB"),
        ("descending seed B", "ACB", chain, "ABC"),
    ]
    results = []
    for name, order, points, expected in cases:
        mesh = bpy.data.meshes.new("Native tolerance " + name)
        mesh.from_pydata([(i % 3, i // 3, i*.013) for i in range(1+2*len(order))], [],
                         [(0,2*i+1,2*i+2) for i in range(len(order))])
        mesh.update()
        o = bpy.data.objects.new("Native tolerance " + name, mesh)
        bpy.context.scene.collection.objects.link(o)
        select(o)
        layer = mesh.uv_layers.new(name=ACTIVE)
        for f in mesh.polygons:
            i = f.index
            for c, j in enumerate(f.loop_indices):
                layer.uv[j].vector = points[order[i]] if c == 0 else (.5+.15*i,.6+.17*c)
        try:
            assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
            bm = bmesh.from_edit_mesh(mesh)
            uv = bm.loops.layers.uv.active
            for f in bm.faces:
                f.select_set(True)
                for l in f.loops:
                    l[uv].select = order[f.index] == "A"
                    l[uv].select_edge = order[f.index] == "A"
            bm.select_flush_mode()
            bmesh.update_edit_mesh(mesh, loop_triangles=False, destructive=False)
            with bpy.context.temp_override(area=a, region=r):
                assert bpy.ops.uv.select_linked() == {"FINISHED"}
            result = "".join(sorted(order[f.index] for f in bm.faces
                                   if all(l[uv].select for l in f.loops)))
            assert result == expected, (name, order, result, expected)
            results.append(dict(case=name,faceOrder=order,uv=points,result=result))
        finally:
            if o.mode == "EDIT":
                bpy.ops.object.mode_set(mode="OBJECT")
            bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.meshes.remove(mesh)
    print("PASS actual Blender UV Editor 6 island tolerance checks: f32 per-axis inclusive 1e-4, descending seeds", flush=True)
    return results


def analytic(kind, uv, pivot, value):
    # This second, independent simple numerical check also proves expected
    # axis directions. Persisted worker results are compared to live operators.
    u, v = uv
    x, y = pivot
    if kind == "G":
        a, b = value
        return (u+a, v+b)
    if kind == "S":
        a, b = value
        return (x+(u-x)*a, y+(v-y)*b)
    d = (complex(u, v) - complex(x, y)) * complex(math.cos(value), math.sin(value)) + complex(x, y)
    return (d.real, d.imag)


def large_state(o):
    return dict(verts=[tuple(v.co) for v in o.data.vertices],
                faces=[tuple(p.vertices) for p in o.data.polygons],
                coordinates=coordinates(o))


def create_large(out):
    """Build one native stitched island whose 4096 corner refs exceed 64 KiB."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    n = 32
    mesh = bpy.data.meshes.new(LARGE)
    positions = [(x/4, y/4, ((x+y) % 4)/16) for y in range(n+1) for x in range(n+1)]
    faces = [(k, k+1, k+n+2, k+n+1)
             for y in range(n) for x in range(n) for k in [y*(n+1)+x]]
    mesh.from_pydata(positions, [], faces)
    mesh.update()
    o = bpy.data.objects.new(LARGE, mesh)
    bpy.context.scene.collection.objects.link(o)
    select(o)
    uv = mesh.uv_layers.new(name=ACTIVE)
    for j, loop in enumerate(mesh.loops):
        p = positions[loop.vertex_index]
        uv.uv[j].vector = (p[0]/8, p[1]/8)
    before = large_state(o)
    assert bpy.ops.wm.save_as_mainfile(filepath=str(out/"uv16-large-source.blend")) == {"FINISHED"}
    refs = [(f.index,c) for f in mesh.polygons for c in range(len(f.loop_indices))]
    assert len(refs) == 4096
    d = (0.5625, -0.1875) # exact dyadic offsets
    expected = native_transform(o, "ISLAND", refs, "G", (0.,0.), d)
    assert all(uv == (p[0] + d[0], p[1] + d[1]) for uv,p in zip(expected,before["coordinates"]))
    (out/"uv16-large-oracle.json").write_text(json.dumps(dict(object=o.name, uvMap=ACTIVE, coordinates=expected, delta=d, faces=len(faces))))
    print("PASS native Blender UV Editor translated all 4096 original corners of one continuous quad island",flush=True)


def compare_leaf(out, report, leaf):
    sys.path[:0] = [str(leaf / "server" / "modules" / module)
                    for module in ("uv-01", "uv-02", "uv-16")]
    from uv_read import uv_metadata
    import uv_unwrap as uv_tools
    from uv_transform import uv_transform_selected

    deps = dict(uv_metadata=uv_metadata, uv_tools=uv_tools)
    source = str(out/"uv16-source.blend")
    for case in report["cases"]:
        assert bpy.ops.wm.open_mainfile(filepath=source) == {"FINISHED"}
        target = bpy.data.objects[NAME]
        before = state(target)
        kind = case["kind"]
        key = {"G": "delta", "R": "angle", "S": "scale"}[kind]
        val = case["value"]
        body = dict(uvMap=ACTIVE, corners=[dict(face=f,corner=c) for f,c in reversed(case["refs"])],
                    kind=kind, pivot=list(case["pivot"]), **{key: val if kind == "R" else list(val)})
        preview = uv_transform_selected(target, body, 30000, preview=True, **deps)
        assert preview["preview"] is True
        assert [(r["face"], r["corner"]) for r in preview["coordinates"]] == sorted(case["refs"])
        assert preview["cornerCount"] == preview["changedLoops"] == len(case["ids"])
        assert state(target) == before, "Preview cannot write"
        applied = uv_transform_selected(target, body, 30000, **deps)
        assert applied == (preview | dict(preview=False))
        after = state(target)
        assert after["invariants"] == before["invariants"]
        err = max(abs(x-y) for a,b in zip(after["coordinates"], case["coordinates"]) for x,y in zip(a,b))
        assert err < EPS, (case["label"], err)
        outp = str(out/"uv16-leaf-latest.blend")
        assert bpy.ops.wm.save_as_mainfile(filepath=outp) == {"FINISHED"}
        assert bpy.ops.wm.open_mainfile(filepath=outp) == {"FINISHED"}
        assert state(bpy.data.objects[NAME]) == after
        print(f"PASS leaf preview, apply and native reopen {case['label']}: delta {err:.8g}", flush=True)


def run(out, leaf=None):
    out.mkdir(parents=True, exist_ok=True)
    base = fixture()
    before = coordinates(base)
    baseline = state(base)
    assert baseline["invariants"]["flags"][".pn." + ACTIVE][1], "pinned selection fixture"
    assert baseline["invariants"]["flags"][".vs." + OTHER] is None
    assert bpy.ops.wm.save_as_mainfile(filepath=str(out/"uv16-source.blend")) == {"FINISHED"}
    cases = []
    for label, mode, chosen_name, kind, pivot, value in CASES:
        refs = SELECTIONS[chosen_name]
        ids = set(selected_indices(base, refs))
        native = native_transform(base, mode, refs, kind, pivot, value)
        assert all(native[i] == uv for i, uv in enumerate(before) if i not in ids), (label, "native expanded selection")
        assert all(native[i] != before[i] for i in ids), (label, "did not move selected corners")
        error = max(abs(x-y) for i in ids for x, y in zip(native[i], analytic(kind, before[i], pivot, value)))
        assert error <= EPS, (label, error)
        assert state(base) == baseline
        print(f"PASS actual Blender UV Editor {label}: {len(ids)} corners; analytic delta {error:.8g}", flush=True)
        cases.append(dict(label=label, operator="actual Blender UV Editor", mode=mode, refs=refs, ids=sorted(ids),
                          kind=kind, pivot=pivot, value=value, coordinates=native, analyticDelta=error))
    report = dict(blender=bpy.app.version_string, object=base.name, uvMap=ACTIVE, cases=cases, nativeLinked=native_linked_probe(base), nativePointContact=native_point_contact_probe(),
                  nativeIslandTolerance=native_island_tolerance_probe())
    assert state(base) == baseline
    (out/"uv16-native-oracle.json").write_text(json.dumps(report, indent=2) + "\n")
    print(f"PASS actual Blender UV Editor oracle {len(cases)}/{len(CASES)}; {out}", flush=True)
    if leaf:
        compare_leaf(out, report, leaf)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", type=pathlib.Path)
    parser.add_argument("--inspect", action="store_true")
    parser.add_argument("--make-large", action="store_true")
    parser.add_argument("--inspect-large", action="store_true")
    parser.add_argument("--leaf-app", type=pathlib.Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if args.inspect:
        bpy.context.view_layer.update()
        print("UV16_HTTP_REOPEN " + json.dumps(state(bpy.data.objects[NAME])), flush=True)
    elif args.inspect_large:
        print("UV16_HTTP_REOPEN " + json.dumps(large_state(bpy.data.objects[LARGE])), flush=True)
    elif args.make_large:
        out = args.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv16-native-large-"))
        out.mkdir(parents=True, exist_ok=True)
        create_large(out)
    else:
        run(args.out_dir or pathlib.Path(tempfile.mkdtemp(prefix="uv16-native-")), args.leaf_app)
