"""Independent native witnesses for the supported Array/Subsurf stack move."""
import json
import sys

import bpy

TARGET = "Order Workpiece"
ARRAY_NAME = "Copies · relative + fixed"
SUBSURF_NAME = "Smooth · Catmull"
CONTROL = "Selection Witness"


def cube(name, index):
    bpy.ops.mesh.primitive_cube_add(location=(0, 5 * index, 0))
    ob = bpy.context.object
    ob.name = name
    return ob


def pair(ob, *, count=3, level=2):
    a = ob.modifiers.new(ARRAY_NAME, "ARRAY")
    a.count = count
    a.use_relative_offset = True
    a.relative_offset_displace = (1, 0, 0)
    a.use_constant_offset = True
    a.constant_offset_displace = (.25, 0, 0)
    a.show_render = False
    s = ob.modifiers.new(SUBSURF_NAME, "SUBSURF")
    s.levels = level
    s.render_levels = 1
    s.uv_smooth = "PRESERVE_BOUNDARIES"
    return a, s


def fixture(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    target = cube(TARGET, 0)
    pair(target)
    mesh = target.data
    alternate = mesh.uv_layers.new(name="Second UV")
    for i, item in enumerate(alternate.uv):
        item.vector = (i * .0625, (i % 5) * .125)
    mesh.uv_layers.active = alternate
    mesh.materials.append(bpy.data.materials.new("Material witness"))
    mesh.edges[1].use_seam = True
    mesh.edges[2].use_edge_sharp = True
    for i, poly in enumerate(mesh.polygons):
        poly.use_smooth = i % 2 == 0
    # Existing vertex/edge/face flags distinguish reorder from mesh rebuild.
    mesh.vertices[0].select = True
    mesh.edges[0].select = True
    mesh.polygons[0].select = True
    crease = mesh.attributes.new("crease_edge", "FLOAT", "EDGE")
    crease.data[1].value = .125

    control = cube(CONTROL, 1)
    cap = cube("Offset Reference", 2)
    cap.location.x = .5
    merge = cube("Blocked Merge", 3)
    pair(merge)[0].use_merge_vertices = True
    reference = cube("Blocked Reference", 4)
    a = pair(reference)[0]
    a.use_object_offset = True
    a.offset_object = cap
    hidden = cube("Blocked Hidden Pair", 5)
    pair(hidden)[1].show_viewport = False
    third = cube("Blocked Extra Hidden", 6)
    pair(third)
    third.modifiers.new("Hidden third", "BEVEL").show_viewport = False
    parented = cube("Blocked Parent", 7)
    pair(parented)
    parented.parent = cap
    constrained = cube("Blocked Constraint", 8)
    pair(constrained)
    constrained.constraints.new("LIMIT_LOCATION")
    animated = cube("Blocked Animation", 9)
    pair(animated)
    animated.keyframe_insert(data_path="location", frame=1)

    budget = cube("Blocked Budget", 10)
    # 2 closed cubes × 32 copies × level 3 subdivision = 49,152 evaluated edges.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.duplicate()
    bpy.ops.transform.translate(value=(0, 0, 4))
    bpy.ops.object.mode_set(mode="OBJECT")
    pair(budget, count=32, level=3)
    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    control.select_set(True)
    bpy.context.view_layer.objects.active = control
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def mesh_signature(mesh):
    return {
        "positions": [list(v.co) for v in mesh.vertices],
        "edges": [list(e.vertices) for e in mesh.edges],
        "faces": [list(p.vertices) for p in mesh.polygons],
        "shading": [p.use_smooth for p in mesh.polygons],
        "seams": [e.use_seam for e in mesh.edges],
        "sharp": [e.use_edge_sharp for e in mesh.edges],
        "select": [[element.select for element in elements] for elements in (
            mesh.vertices, mesh.edges, mesh.polygons,
        )],
        "uv": [[l.name, [list(x.vector) for x in l.uv]] for l in mesh.uv_layers],
        "uvActive": mesh.uv_layers.active_index,
        "mat": [m.name for m in mesh.materials],
        "materialIndex": [p.material_index for p in mesh.polygons],
        "crease": ([x.value for x in mesh.attributes["crease_edge"].data]
                   if "crease_edge" in mesh.attributes else None),
    }


def mod_signature(mod):
    r = {"name": mod.name, "type": mod.type, "show_viewport": mod.show_viewport,
         "show_render": mod.show_render, "show_in_editmode": mod.show_in_editmode,
         "show_on_cage": mod.show_on_cage}
    keys = {
        "ARRAY": ("fit_type", "count", "fit_length", "use_relative_offset", "use_constant_offset",
                  "use_merge_vertices", "use_merge_vertices_cap", "merge_threshold", "use_object_offset",
                  "offset_object", "start_cap", "end_cap", "curve", "relative_offset_displace",
                  "constant_offset_displace"),
        "SUBSURF": ("levels", "render_levels", "subdivision_type", "uv_smooth", "boundary_smooth",
                    "use_creases", "show_only_control_edges", "use_limit_surface"),
    }.get(mod.type, ())
    for key in keys:
        x = getattr(mod, key)
        r[key] = x.name if isinstance(x, bpy.types.Object) else list(x) if key in {"relative_offset_displace", "constant_offset_displace"} else x
    return r


def evaluated_signature(ob):
    mesh = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    adj = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        a, b = edge.vertices
        adj[a].append(b)
        adj[b].append(a)
    rem = set(range(len(mesh.vertices)))
    centers = []
    while rem:
        queue = [rem.pop()]
        xs = []
        while queue:
            i = queue.pop()
            xs.append(mesh.vertices[i].co.x)
            for other in adj[i]:
                if other in rem:
                    rem.remove(other)
                    queue.append(other)
        centers.append((min(xs) + max(xs)) / 2)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons)],
        "centers": sorted(centers),
        "positions": [[round(c, 7) for c in v.co] for v in mesh.vertices],
        "edges": [list(e.vertices) for e in mesh.edges],
        "faces": [list(p.vertices) for p in mesh.polygons],
    }


def inspect(ob):
    others = {
        o.name: {
            "base": mesh_signature(o.data),
            "mods": [mod_signature(m) for m in o.modifiers],
            "location": list(o.location),
            "parent": o.parent.name if o.parent else None,
            "constraints": [c.type for c in o.constraints],
            "hasAnimation": bool(o.animation_data),
        }
        for o in bpy.context.scene.objects if o != ob and o.type == "MESH"
    }
    return {
        "active": bpy.context.view_layer.objects.active.name,
        "selected": sorted(o.name for o in bpy.context.view_layer.objects if o.select_get()),
        "base": mesh_signature(ob.data),
        "mods": [mod_signature(m) for m in ob.modifiers],
        "evaluated": evaluated_signature(ob),
        "others": others,
    }


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    if args[0] == "create":
        fixture(args[1])
    else:
        ob = bpy.data.objects[TARGET]
        if args[0] == "swap":
            # Native RNA only. The HTTP implementation is not imported.
            ob.modifiers.move(0, 1)
        elif args[0] != "inspect":
            raise ValueError(args[0])
        bpy.context.view_layer.update()
        print("MOD16 " + json.dumps(inspect(ob)))
