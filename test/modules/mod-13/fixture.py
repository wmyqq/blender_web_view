"""Saved Blender source and independent RNA readback for modifier Limit Method."""
import json
import math
import sys

import bpy

OBJECT = "Limit Workpiece"
TARGET = "Limit Bevel"


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(size=2)
    obj = bpy.context.object
    obj.name = OBJECT
    mesh = obj.data

    group = obj.vertex_groups.new(name="Imported pair")
    group.add([0, 1], 0.75, "REPLACE")
    default_weight = mesh.attributes.new("bevel_weight_edge", "FLOAT", "EDGE")
    default_weight.data[2].value = 0.25
    custom_weight = mesh.attributes.new("Imported edge weights", "FLOAT", "EDGE")
    for edge in mesh.edges:
        if 0 in edge.vertices:
            custom_weight.data[edge.index].value = 0.75
    custom_vertex_weight = mesh.attributes.new("Imported vertex weights", "FLOAT", "POINT")
    custom_vertex_weight.data[0].value = 0.5
    mesh.edges[0].use_seam = True
    mesh.edges[1].use_edge_sharp = True
    mesh.materials.append(bpy.data.materials.new("Base"))
    mesh.materials.append(bpy.data.materials.new("Accent"))
    mesh.polygons[2].material_index = 1
    for element in (*mesh.vertices, *mesh.edges, *mesh.polygons):
        element.select = False

    keep = obj.modifiers.new("Keep Percent", "BEVEL")
    keep.offset_type = "PERCENT"
    keep.width_pct = 12
    keep.angle_limit = math.radians(70)
    keep.segments = 3
    keep.show_viewport = keep.show_render = False

    mod = obj.modifiers.new(TARGET, "BEVEL")
    mod.limit_method = "VGROUP"
    mod.vertex_group = group.name
    mod.edge_weight = custom_weight.name
    mod.vertex_weight = custom_vertex_weight.name
    mod.angle_limit = math.radians(35.25)
    mod.segments = 2
    mod.width = 0.18
    mod.profile = 0.64
    mod.mark_seam = True
    mod.show_render = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def inspect(obj):
    mesh = obj.data
    counts = lambda m: [len(m.vertices), len(m.edges), len(m.polygons)]
    evaluation = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    return {
        "base": {
            "counts": counts(mesh),
            "coords": [list(v.co) for v in mesh.vertices],
            "edges": [list(e.vertices) for e in mesh.edges],
            "faces": [list(p.vertices) for p in mesh.polygons],
            "seam": [e.use_seam for e in mesh.edges],
            "sharp": [e.use_edge_sharp for e in mesh.edges],
            "uv": [list(layer.uv[i].vector) for layer in mesh.uv_layers for i in range(len(mesh.loops))],
            "materials": [m.name for m in mesh.materials],
            "materialIndices": [p.material_index for p in mesh.polygons],
            "groups": [g.name for g in obj.vertex_groups],
            "members": [[(g.group, g.weight) for g in v.groups] for v in mesh.vertices],
            "attrs": [[a.name, a.domain, a.data_type, [x.value for x in a.data]]
                      for a in sorted(mesh.attributes, key=lambda a: a.name)
                      if a.name in {"bevel_weight_edge", "Imported edge weights", "Imported vertex weights"}],
        },
        "evaluated": {
            "counts": counts(evaluation),
            "coords": sorted([round(c, 6) for c in v.co] for v in evaluation.vertices),
        },
        "mods": [
            {"name": m.name, "type": m.type,
             **{key: getattr(m, key) for key in (
                "affect", "limit_method", "angle_limit", "width", "width_pct",
                "offset_type", "segments", "profile", "mark_seam", "mark_sharp",
                "use_clamp_overlap", "edge_weight", "vertex_weight", "vertex_group",
                "invert_vertex_group", "show_viewport", "show_render", "show_on_cage",
                "show_in_editmode",
             )}}
            for m in obj.modifiers
        ],
    }


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    if args[0] == "create":
        create(args[1])
    elif args[0] == "inspect":
        obj = bpy.data.objects[OBJECT]
        mod = obj.modifiers[TARGET]
        # Expected values use direct native RNA, independent of the server implementation.
        if len(args) > 1:
            mod.limit_method = args[1]
        if len(args) > 2:
            mod.angle_limit = math.radians(float(args[2]))
        if len(args) > 1:
            bpy.context.view_layer.update()
        print("MOD13 " + json.dumps(inspect(obj)))
    else:
        raise ValueError(args[0])
