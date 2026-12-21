"""Independently author, never edit in place, the synthetic QA-02 .blend files."""
import json
import math
from pathlib import Path
import sys

import bpy

VARIANTS = ("source", "equivalent", "move", "rewire", "face-connectivity",
            "winding", "uv-corner", "modifier-order", "signed-parent")
SQUARE = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]
PERIMETER = [(0, 1), (1, 2), (2, 3), (3, 0)]
STRIP = [(0, 0, 0), (1, 0, 0), (2, 0, 0), (0, 1, 0), (1, 1, 0), (2, 1, 0)]
BOX = [(.75, .25, -.25), (1.25, .25, -.25), (1.25, .75, -.25), (.75, .75, -.25),
       (.75, .25, .25), (1.25, .25, .25), (1.25, .75, .25), (.75, .75, .25)]


def mesh_obj(scene, name, material, vertices, edges, faces):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vertices, edges, faces)
    mesh.materials.append(material)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


def empty(scene, name):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    return obj


def author(variant):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "QA02Scene"
    material = bpy.data.materials.new("FixtureMaterial")
    surface_vertices = STRIP.copy()
    if variant == "move":
        surface_vertices[2] = (2, 0, .125)
    surface = mesh_obj(scene, "Surface", material, surface_vertices, [],
                       [(0, 1, 4, 3), (1, 2, 5, 4)])
    uv = surface.data.uv_layers.new(name="FixtureUV")
    for face in surface.data.polygons:
        for loop in face.loop_indices:
            vertex = surface.data.loops[loop].vertex_index
            x, y, _ = STRIP[vertex]
            u = x / 2
            if variant == "uv-corner" and face.index == 1 and vertex == 1:
                u += .125
            uv.data[loop].uv = (u, y)

    cutter = mesh_obj(scene, "Cutter", material, BOX, [],
                      [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                       (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    cutter.hide_render = True
    cutter.hide_set(True)
    kinds = ["MIRROR", "BOOLEAN"]
    if variant == "modifier-order":
        kinds.reverse()
    for kind in kinds:
        if kind == "MIRROR":
            modifier = surface.modifiers.new("FixtureMirror", kind)
            modifier.use_axis = (True, False, False)
            modifier.use_clip = True
            modifier.merge_threshold = .01
        else:
            modifier = surface.modifiers.new("FixtureBoolean", kind)
            modifier.object = cutter
            modifier.operation = "DIFFERENCE"
            modifier.solver = "EXACT"

    wire = [(0, 2), (1, 3)] if variant == "rewire" else [(0, 1), (2, 3)]
    mesh_obj(scene, "Wire", material, SQUARE, wire, [])
    if variant == "face-connectivity":
        mesh_obj(scene, "Diagonal", material, SQUARE, PERIMETER + [(1, 3)],
                 [(0, 1, 3), (1, 2, 3)])
    else:
        mesh_obj(scene, "Diagonal", material, SQUARE, PERIMETER + [(0, 2)],
                 [(0, 1, 2), (0, 2, 3)])
    wind = [(0, 3, 2, 1)] if variant == "winding" else [(0, 1, 2, 3)]
    mesh_obj(scene, "Winding", material, SQUARE, PERIMETER, wind)

    parent = empty(scene, "SignedParent")
    parent.location = (10, -3, 5)
    parent.rotation_euler.z = math.pi / 2
    parent.scale = (2 if variant == "signed-parent" else -2, 3, .5)
    child = empty(scene, "TransformChild")
    child.parent = parent
    child.location = (4, 1, -2)
    bpy.context.view_layer.update()
    return scene


def main():
    output_arg, = sys.argv[sys.argv.index("--") + 1:]
    directory = Path(output_arg).resolve(strict=True)
    if not directory.is_dir():
        raise NotADirectoryError(directory)
    paths = {variant: directory / (variant + ".blend") for variant in VARIANTS}
    if any(path.exists() or path.is_symlink() for path in paths.values()):
        raise FileExistsError("Fixture directory already contains a named output")
    for variant, path in paths.items():
        author(variant)
        bpy.context.preferences.filepaths.save_version = 0
        # Same independently built scene, different storage codec for the
        # equivalence control. The comparison must not depend on archive bytes.
        result = bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=variant == "equivalent")
        if "FINISHED" not in result or path.stat().st_size == 0:
            raise RuntimeError(f"Blender did not save {variant}")
    build = bpy.app.build_hash
    if isinstance(build, bytes):
        build = build.decode("ascii", errors="replace")
    print("QA02_FIXTURE " + json.dumps({
        "version": bpy.app.version_string, "build": build, "variants": list(VARIANTS),
    }))


if __name__ == "__main__":
    main()
