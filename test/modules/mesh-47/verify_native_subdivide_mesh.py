"""Independent Blender mesh.subdivide oracle; no imports from the web worker."""

import argparse
import json
import math
import pathlib
import sys

import bpy
import bmesh


NAME = "MESH-47"
VERTICES = [(x + .09 * y, y + .15 * x, (x*x + 2*y*y - x*y) / 17)
            for y in range(4) for x in range(4)] + [
    (5.1, 0, 0), (7, .15, .11), (7.2, 1.6, .25), (6.2, .65, .16), (5, 1.7, .08),
    (9, 0, .1), (10.4, .15, .2), (9.3, 1.2, .3),
    (0, 5, .1), (1, 5, .2), (1, 6, .4), (0, 6, 0),
    (3, 6, 1), (4, 6, .8), (4.5, 5.2, .25), (4.8, 6.9, 1.1), (6, 6, .7),
    (11, 0, 0), (13, 0, 0), (12, 2, .2), (12, -1.7, .3), (12, .2, 2.3),
]
FACES = [(4*y+x, 4*y+x+1, 4*y+x+5, 4*y+x+4)
         for y in range(3) for x in range(3)] + [
    (16, 17, 18, 19, 20), (21, 22, 23), (24, 25, 26, 27),
    (33, 34, 35), (34, 33, 36), (33, 34, 37),
]
WIRES = [(28, 29), (29, 30), (29, 31)]
DEFAULTS = dict(cuts=1, smoothness=0., ngon=True, quadcorner="STRAIGHT_CUT",
                fractal=0., fractalAlongNormal=0., seed=0)
NATIVE_NAMES = dict(cuts="number_cuts", fractalAlongNormal="fractal_along_normal")
CHECK_DOMAINS = ("v", "e", "f")

# The faces neighboring the selected grid area legitimately
# acquire boundary vertices even though the user's face selection omits them.
# Far controls, including a hidden quad, must remain unaffected.
CASES = [
    ("01 adjacent explicit faces", "f", [1, 4], {}),
    ("02 disjoint quad concave ngon triangle", "f", [8, 9, 10],
     dict(cuts=3, smoothness=.24)),
    ("03 disabled create ngon", "f", [2, 9], dict(cuts=2, ngon=False)),
    ("04 partial quad inner vert", "e", [(0, 1), (1, 5)], dict(cuts=2, quadcorner="INNERVERT")),
    ("05 partial quad path", "e", [(0, 1), (1, 5)], dict(cuts=2, quadcorner="PATH")),
    ("06 partial quad straight cut", "e", [(0, 1), (1, 5)], dict(cuts=2, quadcorner="STRAIGHT_CUT")),
    ("07 partial quad fan", "e", [(0, 1), (1, 5)], dict(cuts=2, quadcorner="FAN")),
    ("08 mixed explicit vertices", "v", [0, 1, 5, 9, 16, 17, 21, 32],
     dict(cuts=2, smoothness=.38)),
    ("09 vertex selected branch wires", "v", [28, 29, 30, 31], dict(cuts=3)),
    ("10 seeded fractal along normals", "f", [0, 1, 4, 5],
     dict(cuts=2, smoothness=.31, fractal=12., fractalAlongNormal=.68, seed=23)),
    ("11 mixed nonmanifold and surface wire", "e", [(33, 34), (28, 29), (1, 5)],
     dict(cuts=1)),
    ("12 one hundred legal cuts", "e", [(29, 31)], dict(cuts=100)),
    ("13 empty cut from isolated vertex", "v", [32], {}),
]

def make_object(label, rich=True):
    mesh = bpy.data.meshes.new(label + " authored mesh")
    mesh.from_pydata(VERTICES, WIRES, FACES)
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (1.75, -.25, 2.)
    obj.rotation_euler = (.31, -.25, -.17)
    obj.scale = (-.85, 1.35, 1.75)
    obj["keep_note"] = "Keep object properties"
    mesh["keep_note"] = "Keep Mesh ID properties"

    if not rich:
        return obj

    for slot in range(3):
        label = f"{NAME} material {slot}"
        mat = bpy.data.materials.get(label) or bpy.data.materials.new(label)
        mesh.materials.append(mat)
    for p in mesh.polygons:
        p.material_index = (p.index + 1) % 3
        p.use_smooth = p.index % 3 == 2
        p.select = p.index == 6
        p.hide = p.index == 11
    for e in mesh.edges:
        e.use_seam = e.index % 5 == 1
        e.use_edge_sharp = e.index % 7 == 2
        e.select = set(e.vertices) in ({8, 12}, {12, 13})
        e.hide = set(e.vertices) <= {24, 25, 26, 27}
    for v in mesh.vertices:
        v.select = v.index in (8, 12, 13)
        v.hide = v.index in (24, 25, 26, 27)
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


def create(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ctx = bpy.context
    parent = bpy.data.objects.new("Parent frame", None)
    ctx.scene.collection.objects.link(parent)
    parent.rotation_euler = (.3, 0., -.17)
    parent.location = (-2., .4, .3)
    parent.scale = (.85, 1.1, 1.2)
    for i, (label, _mode, _raw_ids, _options) in enumerate(CASES):
        o = make_object(label)
        o.parent = parent
        o.location.y += i * .025
        if i == 0:
            m = o.modifiers.new("Preserved Solidify", "SOLIDIFY")
            m.thickness = .03125
        if i == 2:
            o.data.use_fake_user = True
        if i == 8:
            slot = o.material_slots[1]
            slot.link = "OBJECT"
            slot.material = bpy.data.materials.new("Object-side material override")
        if i == 9:
            m = o.modifiers.new("Preserved Triangulate", "TRIANGULATE")
            m.keep_custom_normals = True
    shared = make_object("Shared mesh invalid")
    peer = bpy.data.objects.new("Shared mesh peer", shared.data)
    ctx.scene.collection.objects.link(peer)
    keys = make_object("Shape keys invalid")
    keys.shape_key_add(name="Basis", from_mix=False)
    staged = keys.shape_key_add(name="Authored morph", from_mix=False)
    staged.data[1].co.z += .375
    unrelated = make_object("Outside mesh unchanged")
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


def create_compat(path):
    # Run the historical MESH-45 proof compatibility on its documented
    # bare-wire source, separate from richer MESH-47 fixtures with shape keys.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ctx = bpy.context
    bare_mesh = bpy.data.meshes.new("MESH-45 bare peer")
    bare_mesh.from_pydata([(-1., 3., 0.), (1., 3., 0.), (4., 3., 0.), (6., 3., 0.)],
                          [(0, 1), (2, 3)], [])
    bare_peer = bpy.data.objects.new("MESH-45 preview peer", bare_mesh)
    ctx.scene.collection.objects.link(bare_peer)
    bare_peer.select_set(True)
    ctx.view_layer.objects.active = bare_peer
    ctx.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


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
        "vertexGroups": [g.name for g in obj.vertex_groups],
        "materialSlots": [[s.link, s.material.name if s.material else None] for s in obj.material_slots],
        "activeAttribute": m.attributes.active.name if m.attributes.active else None,
        "activeColor": m.color_attributes.active_color.name if m.color_attributes.active_color else None,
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
        outcome = bpy.ops.mesh.subdivide(**{NATIVE_NAMES.get(k,k): v for k,v in options.items()})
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


def oracle(path):
    original = state()
    rows = []
    for label, mode, raw_ids, overrides in CASES:
        before = original["objects"][label]["mesh"]
        obj = bpy.data.objects[label]
        ids = resolve_ids(obj, mode, raw_ids)
        options = dict(DEFAULTS, **overrides)
        outcome = direct(obj, mode, ids, options)
        mesh = mesh_state(obj)
        changed = counts(mesh) != counts(before)
        assert outcome == ["FINISHED"] and changed == (label[:2] != "13"), (label, outcome, counts(mesh), counts(before))
        # A selected original grid edge must update its connected unselected
        # face, while a genuinely independent face remains untouched.
        if label.startswith("01"):
            inherited_faces = mesh["attributes"]["Source Face"][2]
            assert any(source == 1 and len(f[0]) > 4
                       for f, source in zip(mesh["faces"], inherited_faces))
            assert any(source == 12 and f[0] == [24, 25, 26, 27] and f[2]
                       for f, source in zip(mesh["faces"], inherited_faces))
        rows.append(dict(object=label, mode=mode, ids=ids, options=options,
                         outcome=outcome, changed=changed, before=counts(before), after=counts(mesh), mesh=mesh))
        print(f"{label}: {counts(before)} -> {counts(mesh)}", flush=True)
    untouched = set(original["objects"]) - {x[0] for x in CASES}
    native_state = state()
    assert all(original["objects"][k] == native_state["objects"][k] for k in untouched)
    path.write_text(json.dumps(dict(blender=bpy.app.version_string, original=original, cases=rows),
                               ensure_ascii=False, allow_nan=False))


def inspect(path):
    path.write_text(json.dumps(state(), ensure_ascii=False, allow_nan=False))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("create", "create-compat", "oracle", "inspect"))
    parser.add_argument("output", type=pathlib.Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    {"create": create, "create-compat": create_compat, "oracle": oracle, "inspect": inspect}[args.action](args.output)


if __name__ == "__main__":
    main()
