"""Independent Blender RNA oracles for profile, shading, and generated marks."""
import json
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "mod-13"))
from fixture import OBJECT, TARGET, create, inspect

SIBLING = "Keep Percent"


def profile_fixture(destination):
    create(destination)
    obj = bpy.data.objects[OBJECT]
    mesh = obj.data
    # A smooth cage exposes the real corner-normal delta with Harden Normals.
    for face in mesh.polygons:
        face.use_smooth = True
    for edge in (mesh.edges[0], mesh.edges[1]):
        edge.use_seam = edge.use_edge_sharp = True
    target = obj.modifiers[TARGET]
    target.limit_method = "NONE"
    target.affect = "EDGES"
    target.profile_type = "SUPERELLIPSE"
    target.profile = .5
    target.segments = 3
    target.harden_normals = target.mark_seam = target.mark_sharp = False
    # The neighboring, hidden modifier has an actual edited custom curve.
    keep = obj.modifiers[SIBLING]
    keep.profile_type = "CUSTOM"
    curve = keep.custom_profile
    point = curve.points.add(.21, .60)
    point.handle_type_1 = "VECTOR"
    point.handle_type_2 = "VECTOR"
    curve.points.add(.57, .39)
    curve.use_sample_even_lengths = True
    curve.update()
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def read(obj):
    out = inspect(obj)
    mesh = obj.data
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data

    def vec(v):
        return [round(c, 7) for c in v]

    out["base"]["normals"] = [vec(n.vector) for n in mesh.corner_normals]
    out["base"]["smooth"] = [p.use_smooth for p in mesh.polygons]
    out["evaluated"].update(
        positions=[vec(v.co) for v in evaluated.vertices],
        normals=[vec(n.vector) for n in evaluated.corner_normals],
        faces=[list(p.vertices) for p in evaluated.polygons],
        smooth=[p.use_smooth for p in evaluated.polygons],
        seams=[list(e.vertices) for e in evaluated.edges if e.use_seam],
        sharp=[list(e.vertices) for e in evaluated.edges if e.use_edge_sharp],
    )
    for props, mod in zip(out["mods"], obj.modifiers):
        profile = mod.custom_profile
        props.update(
            profile_type=mod.profile_type, harden_normals=mod.harden_normals,
            custom=(
                [profile.preset, profile.use_clip, profile.use_sample_even_lengths,
                 profile.use_sample_straight_edges,
                 [[vec(p.location), p.handle_type_1, p.handle_type_2] for p in profile.points]]
                if mod.profile_type == "CUSTOM" else None
            ),
        )
    return out


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    if args[0] == "create":
        profile_fixture(args[1])
    elif args[0] == "inspect":
        obj = bpy.data.objects[OBJECT]
        if len(args) > 1:
            # Apply directly to Blender properties without importing product code.
            for name, patch in json.loads(args[1]).items():
                mod = obj.modifiers[name]
                for field, prop in (
                    ("affect", "affect"), ("profile", "profile"),
                    ("hardenNormals", "harden_normals"), ("markSeam", "mark_seam"),
                    ("markSharp", "mark_sharp"),
                ):
                    if field in patch:
                        setattr(mod, prop, patch[field])
        bpy.context.view_layer.update()
        print("MOD15 " + json.dumps(read(obj)))
    else:
        raise ValueError(args[0])
