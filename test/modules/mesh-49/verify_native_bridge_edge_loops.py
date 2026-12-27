"""Independent Blender mesh.bridge_edge_loops oracle; no imports from the web worker."""

import argparse
import json
import math
import pathlib
import sys

import bpy
import bmesh


NAME = "MESH-49"
CHECK_DOMAINS = ("v", "e", "f")


def make_object(label, fixture):
    vertices, edges, faces, _selection, hidden = fixture
    mesh = bpy.data.meshes.new(label + " authored mesh")
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (1.75, -.25, 2.)
    obj.rotation_euler = (.31, -.25, -.17)
    obj.scale = (-.85, 1.35, 1.75)
    obj["keep_note"] = "Keep object properties"
    mesh["keep_note"] = "Keep Mesh ID properties"

    for slot in range(3):
        label = f"{NAME} material {slot}"
        mat = bpy.data.materials.get(label) or bpy.data.materials.new(label)
        mesh.materials.append(mat)
    for p in mesh.polygons:
        p.material_index = (p.index + 1) % 3
        p.use_smooth = p.index % 3 == 2
        p.select = p.index == len(mesh.polygons) - 2
        p.hide = set(p.vertices) <= hidden
    for e in mesh.edges:
        e.use_seam = e.index % 5 == 1
        e.use_edge_sharp = e.index % 7 == 2
        e.select = set(e.vertices) == {len(mesh.vertices) - 2, len(mesh.vertices) - 1}
        e.hide = set(e.vertices) <= hidden
    for v in mesh.vertices:
        v.select = v.index >= len(mesh.vertices) - 2
        v.hide = v.index in hidden
    for tag, domain, count in (("Point", "POINT", len(mesh.vertices)), ("Edge", "EDGE", len(mesh.edges)),
                                ("Face", "FACE", len(mesh.polygons)), ("Corner", "CORNER", len(mesh.loops))):
        mesh.attributes.new("Authored " + tag, "FLOAT", domain)
        mesh.attributes.new("Source " + tag, "INT", domain)
        mesh.attributes["Authored " + tag].data.foreach_set("value", [(i % 11 - 5) * .125 + i / 16 for i in range(count)])
        mesh.attributes["Source " + tag].data.foreach_set("value", list(range(1, count + 1)))
    colors = mesh.color_attributes.new("Corner tint", "FLOAT_COLOR", "CORNER")
    for i, c in enumerate(colors.data):
        c.color = (.2, (i % 6 + 1) * .13, (i % 7) * .11, 1.)
    mesh.color_attributes.active_color = colors
    weights = obj.vertex_groups.new(name="Authored weights")
    for v in mesh.vertices:
        if v.index % 5:
            weights.add([v.index], .1 + .15 * (v.index % 5), "REPLACE")

    # Deliberately non-affine per-corner UVs and split seams. Different
    # layer-role and flag patterns detect lossy rebuilds.
    for idx, name in enumerate(("UV Hand Authored", "UV Split Backup")):
        mesh.uv_layers.new(name=name, do_init=False)
        flags = [(".pn.", lambda i: (i + idx) % 6 == 1)]
        if idx == 0:
            flags += [(".vs.", lambda i: i % 4 == 2), (".es.", lambda i: i % 3 == 0)]
        for prefix, get in flags:
            flag = mesh.attributes.new(prefix + name, "BOOLEAN", "CORNER")
            flag.data.foreach_set("value", [get(i) for i in range(len(mesh.loops))])
        for i, entry in enumerate(mesh.attributes[name].data):
            entry.vector = (math.sin(i + idx) * .31 + i * .058, math.cos(i * 2 + idx) * .28 - i * .035)
        if idx == 1:
            mesh.uv_layers[name].active_render = True
            mesh.uv_layers[name].active_clone = True
    mesh.uv_layers.active_index = 0
    mesh.attributes.active = mesh.attributes["Authored Corner"]
    return obj


def get_attr_val(item, attr_type):
    if attr_type in ("FLOAT", "INT", "BOOLEAN", "INT8", "STRING"):
        return item.value
    if attr_type in ("FLOAT_VECTOR", "FLOAT2", "INT32_2D"):
        return list(item.vector if hasattr(item, "vector") else item.value)
    if attr_type in ("FLOAT_COLOR", "BYTE_COLOR"):
        return list(item.color)
    return None


def mesh_state(obj):
    m = obj.data
    rows = {
        "meshId": m.name,
        "users": m.users,
        "fakeUser": m.use_fake_user,
        "idProps": dict(m.items()),
        "verts": [[list(v.co), v.hide, v.select,
                   [[g.group, g.weight] for g in v.groups]] for v in m.vertices],
        "edges": [[list(e.vertices), e.hide, e.select, e.use_seam, e.use_edge_sharp] for e in m.edges],
        "faces": [[list(f.vertices), list(f.loop_indices), f.hide, f.select,
                   f.material_index, f.use_smooth] for f in m.polygons],
        "loops": [[l.vertex_index, l.edge_index] for l in m.loops],
        "vertexGroups": [obj.vertex_groups.active_index, [[g.name, g.lock_weight] for g in obj.vertex_groups]],
        "materialSlots": [[s.link, s.material.name if s.material else None] for s in obj.material_slots],
        "activeMaterial": obj.active_material_index,
        "meshMaterials": [s.name if s else None for s in m.materials],
        "activeAttribute": m.attributes.active.name if m.attributes.active else None,
        "activeColor": m.color_attributes.active_color.name if m.color_attributes.active_color else None,
        "colorRoles": [m.color_attributes.render_color_index, m.color_attributes.default_color_name],
        "uvRoles": [m.uv_layers.active_index,
                    [[u.name, u.active_render, u.active_clone] for u in m.uv_layers]],
        "attributes": {a.name: [a.domain, a.data_type, [get_attr_val(item, a.data_type) for item in a.data]]
                       for a in m.attributes},
        "selectedDomains": {name: [x.index for x in seq if x.select]
                            for name, seq in zip(CHECK_DOMAINS, (m.vertices, m.edges, m.polygons))},
        "shapes": None if m.shape_keys is None else [
            [key.name, key.value, [list(v.co) for v in key.data]] for key in m.shape_keys.key_blocks
        ],
    }
    return rows


def state():
    ctx = bpy.context
    return {
        "mode": list(ctx.scene.tool_settings.mesh_select_mode),
        "active": ctx.view_layer.objects.active.name if ctx.view_layer.objects.active else None,
        "cursor": [list(ctx.scene.cursor.location), list(ctx.scene.cursor.rotation_euler)],
        "frame": ctx.scene.frame_current,
        "objects": {o.name: {
            "type": o.type,
            "parent": o.parent.name if o.parent else None,
            "matrix": [list(row) for row in o.matrix_world],
            "idProps": dict(o.items()),
            "objectSelected": o.select_get(),
            "hidden": [o.hide_get(), o.hide_viewport, o.hide_render],
            "mods": [[m.name, m.type, m.show_viewport, m.show_render,
                      getattr(m, "thickness", None), getattr(m, "keep_custom_normals", None)]
                     for m in o.modifiers],
            "mesh": mesh_state(o) if o.type == "MESH" else None,
        } for o in ctx.scene.objects},
    }


def resolve_ids(obj, mode, raw_ids):
    if mode != "e":
        return sorted(raw_ids)
    indices = {tuple(sorted(e.vertices)): e.index for e in obj.data.edges}
    return sorted(indices[tuple(sorted(pair))] for pair in raw_ids)


def direct(obj, mode, ids, options):
    ctx = bpy.context
    layer = ctx.view_layer
    selected = list(ctx.selected_objects)
    active = layer.objects.active
    original_mode = tuple(ctx.scene.tool_settings.mesh_select_mode)
    for o in selected:
        o.select_set(False)
    obj.select_set(True)
    layer.objects.active = obj
    ctx.scene.tool_settings.mesh_select_mode = tuple(mode == m for m in CHECK_DOMAINS)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        bpy.ops.mesh.select_all(action="DESELECT")
        bm = bmesh.from_edit_mesh(obj.data)
        selected_domain = {"v": bm.verts, "e": bm.edges, "f": bm.faces}[mode]
        selected_domain.ensure_lookup_table()
        for i in ids:
            assert not selected_domain[i].hide, (mode, i)
            selected_domain[i].select_set(True)
        bm.select_flush_mode()
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        outcome = bpy.ops.mesh.bridge_edge_loops(**{NATIVE_NAMES.get(k,k): v for k,v in options.items()})
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
        for o in list(ctx.selected_objects):
            o.select_set(False)
        for o in selected:
            o.select_set(True)
        layer.objects.active = active
        ctx.scene.tool_settings.mesh_select_mode = original_mode
    ctx.view_layer.update()
    return sorted(outcome)


def counts(mesh):
    return [len(mesh[k]) for k in ("verts", "edges", "faces")]


DEFAULTS = dict(type="SINGLE", useMerge=False, mergeFactor=.5, twistOffset=0, numberCuts=0,
                interpolation="PATH", smoothness=1., profileShapeFactor=0., profileShape="SMOOTH")
NATIVE_NAMES = dict(useMerge="use_merge", mergeFactor="merge_factor", twistOffset="twist_offset",
                    numberCuts="number_cuts", profileShapeFactor="profile_shape_factor",
                    profileShape="profile_shape")

# Include every Blender 4.3.2 RNA enum choice without relying on any backend allowlist.
# Each target is a separate data block so one successful operation cannot
# change another test's input when running the full HTTP chain.
CASES = [
    ("01 equal closed edge rings", "e", [4, 4], "planar", {}),
    ("02 unequal closed vertex rims with twist", "v", [5, 7], "rim", dict(twistOffset=2)),
    ("03 unequal open curved edge paths", "e", [4, 6], "open", dict(numberCuts=2, interpolation="LINEAR", profileShape="LINEAR")),
    ("04 closed type joins three ordered rims", "e", [5, 5, 5], "rim",
     dict(type="CLOSED", numberCuts=1, profileShapeFactor=.55, profileShape="SPHERE")),
    ("05 pairs type joins four ordered rims", "e", [5, 5, 5, 5], "rim",
     dict(type="PAIRS", numberCuts=2, twistOffset=-2, profileShapeFactor=-.42, profileShape="ROOT")),
    ("06 face patches consume internal diagonals", "f", [4, 4], "fan",
     dict(numberCuts=2, interpolation="SURFACE", smoothness=.72, profileShapeFactor=.43, profileShape="INVERSE_SQUARE")),
    ("07 unequal selected polygon caps", "f", [5, 7], "ngon",
     dict(numberCuts=1, twistOffset=1, profileShapeFactor=-.30, profileShape="SHARP")),
    ("08 merge weighted bare-edge rings", "e", [5, 5], "rim", dict(useMerge=True, mergeFactor=.27, twistOffset=-1)),
    ("09 merge boundary vertices of unselected faces", "v", [4, 4], "collars",
     dict(useMerge=True, mergeFactor=.69, numberCuts=2, interpolation="SURFACE")),
    ("10 surface interpolation on adjacent unselected collars", "e", [6, 6], "collars",
     dict(numberCuts=3, interpolation="SURFACE", smoothness=.53, profileShapeFactor=.85)),
    ("11 minimum line pair accepts maximum cuts", "e", [2, 2], "open",
     dict(numberCuts=1000, interpolation="LINEAR")),
    ("12 invalid one connected rim", "e", [5], "rim", {}),
    ("13 face patch with a single outline", "f", [5], "fan", {}),
]


def geometry(mode, sizes, style):
    verts, edges, faces, selection = [], [], [], []

    def append(coords):
        first = len(verts)
        verts.extend(coords)
        return list(range(first, len(verts)))

    for band, n in enumerate(sizes):
        z = band * 3.7
        phase = .11 * band
        if style == "open":
            coords = [(i * (4.2 / (n - 1)) - 2,
                       math.sin(i * (2.45 / (n - 1)) + phase) * (.8 + .17 * band),
                       z + (((i % 3) - 1) * .15)) for i in range(n)]
        else:
            coords = [(.13 * band + (1.65 - .13 * band + .12 * math.cos(i * 2)) * math.cos(math.tau * i / n + phase),
                       -.08 * band + (1.2 + .12 * band) * math.sin(math.tau * i / n + phase),
                       z if style == "planar" else z + .14 * math.sin(i * 1.2 + band)) for i in range(n)]
        points = append(coords)
        rim = list(zip(points, points[1:] + ([] if style == "open" else points[:1])))
        if style in ("rim", "open", "planar"):
            edges.extend(rim)
        if style == "fan":
            center, = append([(.13 * band, -.08 * band, z + .19)])
            selection.extend(range(len(faces), len(faces) + n))
            faces.extend([(*pair, center) if band % 2 else (pair[1], pair[0], center) for pair in rim])
        elif style == "ngon":
            selection.append(len(faces))
            faces.append(points if band % 2 else list(reversed(points)))
        elif style == "collars":
            skirt = append([(x * .76 + .12 * band, y * .77, h + (1. - band * 2) * -.8) for x, y, h in coords])
            for j in range(n):
                k = (j + 1) % n
                face = (points[j], points[k], skirt[k], skirt[j])
                faces.append(face if band % 2 else face[::-1])
        if mode == "v":
            selection.extend(points)
        elif mode == "e":
            selection.extend(rim)

    protected_triangle = append([(41., 1., -.1), (45., 3., -1.), (41., -3., .3)])
    faces.append(protected_triangle)
    hidden = append([(52., 6., 7.), (53., 6., 7.2), (53., 7., 7.), (52., 7., 7.)])
    faces.append(hidden)
    edges.append(append([(44., -6., .2), (47., -6., 1.125)]))
    return verts, edges, faces, selection, set(hidden)


def create(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ctx = bpy.context
    parent = bpy.data.objects.new("Parent frame", None)
    ctx.scene.collection.objects.link(parent)
    parent.rotation_euler = (.3, 0., -.17)
    parent.location = (-2., .4, .3)
    parent.scale = (.85, 1.1, 1.2)
    for i, (label, mode, sizes, style, _options) in enumerate(CASES):
        o = make_object(label, geometry(mode, sizes, style))
        o.parent = parent
        o.location.y += i * .025
        if i == 0:
            m = o.modifiers.new("Preserved Solidify", "SOLIDIFY")
            m.thickness = .03125
        if i == 2:
            o.data.use_fake_user = True
        if i == 5:
            slot = o.material_slots[1]
            slot.link = "OBJECT"
            slot.material = bpy.data.materials.new("Object-side material override")
        if i == 9:
            m = o.modifiers.new("Preserved Triangulate", "TRIANGULATE")
            m.keep_custom_normals = True
    regular_rims = geometry("e", [4, 4], "rim")
    shared = make_object("Shared mesh invalid", regular_rims)
    peer = bpy.data.objects.new("Shared mesh peer", shared.data)
    ctx.scene.collection.objects.link(peer)
    keys = make_object("Shape keys invalid", regular_rims)
    keys.shape_key_add(name="Basis", from_mix=False)
    staged = keys.shape_key_add(name="Authored morph", from_mix=False)
    staged.data[1].co.z += .375
    unrelated = make_object("Outside mesh unchanged", regular_rims)
    unrelated.hide_render = True
    unrelated.select_set(True)
    ctx.view_layer.objects.active = unrelated
    ctx.scene.tool_settings.mesh_select_mode = (False, False, True)
    ctx.scene.cursor.location = (-2.2, 4., .25)
    ctx.scene.cursor.rotation_euler = (.1, .2, .3)
    ctx.scene.frame_set(12)
    ctx.view_layer.update()
    ctx.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def oracle(path):
    original = state()
    rows = []
    for label, mode, sizes, style, overrides in CASES:
        before = original["objects"][label]["mesh"]
        obj = bpy.data.objects[label]
        fixture = geometry(mode, sizes, style)
        ids = resolve_ids(obj, mode, fixture[3])
        options = dict(DEFAULTS, **overrides)
        error = None
        try:
            outcome = direct(obj, mode, ids, options)
        except RuntimeError as exc:
            outcome, error = ["CANCELLED"], str(exc)
        mesh = mesh_state(obj)
        changed = counts(mesh) != counts(before)
        print(f"{label}: {counts(before)} -> {counts(mesh)} {outcome} {error or ''}", flush=True)
        accepted = int(label[:2]) <= 11
        if label.startswith("12"):
            assert outcome == ["FINISHED"] and not changed
        if label.startswith("13"):
            # Native reports "Select at least two edge loops" at INFO, not
            # as an exception, and still deletes the cap and internals.
            # That partial mutation must never be authorized by web preview.
            assert outcome == ["FINISHED"] and changed and counts(mesh) == [14, 13, 2]
        if accepted:
            assert changed, label
            assert outcome == ["FINISHED"], (label, outcome)
            # A disconnected hidden quad and unrelated far triangle/wire
            # survive even when vertex merge compacts/reorders indices.
            for min_x in (40., 50.):
                def protected(m, hiding):
                    points = {i: tuple(p[0]) for i,p in enumerate(m["verts"])
                              if p[0][0] > min_x and p[1] == hiding}
                    edges = {tuple(sorted(points[i] for i in e[0])) for e in m["edges"]
                             if set(e[0]) <= points.keys()}
                    faces = {tuple(points[i] for i in f[0]) for f in m["faces"]
                             if set(f[0]) <= points.keys()}
                    return sorted(points.values()), edges, faces
                assert protected(before, min_x == 50.) == protected(mesh, min_x == 50.), label
            if options["useMerge"]:
                assert all(a < b for a, b in zip(counts(mesh)[:2], counts(before)[:2])), label
            if style == "fan":
                band_size = sizes[0] + 1
                centers = [sizes[0], band_size + sizes[1]]
                original_diagonals = {i + 1 for i, e in enumerate(before["edges"]) if any(c in e[0] for c in centers)}
                assert len(original_diagonals) == sum(sizes), (label, original_diagonals)
                assert not original_diagonals.intersection(mesh["attributes"]["Source Edge"][2]), label
        hiddens = {}
        for domain, field, hide_idx in (("v", "verts", 1), ("e", "edges", 1), ("f", "faces", 2)):
            hiddens[domain] = next((i for i, record in enumerate(before[field]) if record[hide_idx]), None)
        rows.append(dict(object=label, mode=mode, ids=ids, options=options, hiddenIds=hiddens,
                         outcome=outcome, error=error, accepted=accepted, changed=changed, before=counts(before),
                         after=counts(mesh), mesh=mesh))
    untouched = set(original["objects"]) - {x[0] for x in CASES}
    native_state = state()
    assert all(original["objects"][k] == native_state["objects"][k] for k in untouched)
    path.write_text(json.dumps(dict(blender=bpy.app.version_string, original=original, cases=rows),
                               ensure_ascii=False, allow_nan=False))


def inspect(path):
    path.write_text(json.dumps(state(), ensure_ascii=False, allow_nan=False))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("create", "oracle", "inspect"))
    parser.add_argument("output", type=pathlib.Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    {"create": create, "oracle": oracle, "inspect": inspect}[args.action](args.output)


if __name__ == "__main__":
    main()
