import json
import sys

import bmesh
import bpy


def add(name, vertices, edges=(), faces=()):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


name = "Checker Strip"
action, output = sys.argv[sys.argv.index("--") + 1:]
if action == "make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    strip = add(name, [(i, y, 0) for y in (0, 1) for i in range(7)],
                faces=[(i, i + 1, i + 8, i + 7) for i in range(6)])
    uv = strip.data.uv_layers.new(name="Original UV")
    for i in range(len(strip.data.loops)):
        co = strip.data.vertices[strip.data.loops[i].vertex_index].co
        uv.uv[i].vector = (co.x / 6, co.y)
    strip.data.materials.append(bpy.data.materials.new("Original material"))
    add("Checker Branch", [(0, 0, 0), (0, 1, 0), (1, 0, 0), (-1, 0, 0)],
        [(0, 1), (0, 2), (0, 3)])
    add("Checker Cycle", [(0, 0, 0), (0, 1, 0), (1, 0, 0)], [(0, 1), (1, 2), (2, 0)])
    add("Checker Separate", [(i, 0, 1) for i in range(4)], [(0, 1), (2, 3)])
    hidden = add("Checker Hidden", [(i, 0, 2) for i in range(4)], [(0, 1), (1, 2), (2, 3)])
    hidden.data.vertices[1].hide = True
    hidden.data.edges[0].hide = True
    hidden.data.edges[1].hide = True
    locked = add("Checker Unselectable", [(i, 0, 5) for i in range(4)], [(0, 1), (1, 2), (2, 3)])
    locked.hide_select = True
    add("Checker Nonmanifold", [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1), (0, -1, 0)],
        faces=[(0, 1, 2), (1, 0, 3), (0, 1, 4)])
    bpy.context.view_layer.objects.active = strip
    strip.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=output)
elif action == "oracle":
    ob = bpy.context.scene.objects[name]
    # On the authored source itself (never saved), independently call Blender.
    bottom = [e.index for e in ob.data.edges if all(v < 7 for v in e.vertices)]
    rows = []
    sources = {"v": list(range(7)), "e": bottom, "f": list(range(6))}
    options = [(1, 1, 0), (1, 1, 1), (2, 1, -1), (1, 2, 2), (4, 1, 0), (64, 64, -128)]
    edge_by_pair = {tuple(sorted(e.vertices)): e.index for e in ob.data.edges}
    for mode, ids in sources.items():
        for i, (skip, nth, offset) in enumerate(options):
            if mode == "e":
                active = edge_by_pair[(2, 3)] if i == 3 else edge_by_pair[(0, 1)]
            else:
                active = 2 if i == 3 else ids[0]
            d = "vef".index(mode)
            bpy.context.scene.tool_settings.mesh_select_mode = tuple(i == d for i in range(3))
            assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
            bm = bmesh.from_edit_mesh(ob.data)
            groups = (bm.verts, bm.edges, bm.faces)
            domain = groups[d]
            domain.ensure_lookup_table()
            bpy.ops.mesh.select_all(action="DESELECT")
            for ix in reversed(ids):
                domain[ix].select_set(True)
            bm.select_flush_mode()
            bm.select_history.clear()
            if mode == "f":
                bm.faces.active = domain[active]
            bm.select_history.add(domain[active])
            assert bpy.ops.mesh.select_nth(skip=skip, nth=nth, offset=offset) == {"FINISHED"}
            expect = [e.index for e in domain if e.select and not e.hide]
            rows.append({"selection": dict(mode=mode, ids=ids, active=active, skip=skip, nth=nth, offset=offset),
                         "ids": expect, "active": active if active in expect else None})
            assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    with open(output, "w", encoding="utf8") as stream:
        json.dump(rows, stream)
