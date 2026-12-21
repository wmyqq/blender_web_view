"""New disposable half-mesh for QA-03 planning and native readback."""
import argparse
import json
from pathlib import Path
import sys

import bpy


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--compress", action="store_true")
    args.add_argument("--output", type=Path, required=True)
    opts = args.parse_args(sys.argv[sys.argv.index("--") + 1:])
    destination = opts.output
    if destination.suffix.lower() != ".blend" or destination.exists() or destination.is_symlink():
        args.error("Choose a new disposable .blend filename")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "QA03ReplayFixture"
    points = [(x, y, 0) for y in (-1, 0, 1) for x in (0, 1, 2)]
    faces = [
        (row*3+col, row*3+col+1, (row+1)*3+col+1, (row+1)*3+col)
        for row in range(2) for col in range(2)
    ]
    mesh = bpy.data.meshes.new("QA03OpenStripMesh")
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(bpy.data.materials.new("QA03FixtureMaterial"))
    mesh.update()
    uv = mesh.uv_layers.new(name="QA03FixtureUV")
    for loop in mesh.loops:
        x, y, _ = points[loop.vertex_index]
        uv.data[loop.index].uv = (x*.5, (y+1)*.5)
    obj = bpy.data.objects.new("QA03OpenStrip", mesh)
    scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(destination.absolute()), compress=opts.compress)
    if "FINISHED" not in result or destination.stat().st_size == 0:
        raise RuntimeError("Blender failed to save the disposable fixture")
    print("QA03_FIXTURE " + json.dumps({
        "name": obj.name, "vertices": len(mesh.vertices), "edges": len(mesh.edges), "faces": len(mesh.polygons),
        "modifiers": len(obj.modifiers), "blenderVersion": bpy.app.version_string,
    }))


if __name__ == "__main__":
    main()
