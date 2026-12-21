"""Build and inspect disposable .blend files for native-checkpoint QA."""
import json
from pathlib import Path
import sys
import bpy

args = sys.argv[sys.argv.index("--") + 1:]
op, *values = args
NAME = "Sync02Cube"
MARKER = "sync02_marker"

def save(path):
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(
        filepath=path, compress=True, relative_remap=True,
    )
    if "FINISHED" not in result or Path(path).stat().st_size <= 0:
        raise RuntimeError("Checkpoint save did not finish")

def load(path):
    result = bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False)
    if "FINISHED" not in result:
        raise RuntimeError("Native .blend could not be reopened")

def edit(marker):
    obj = bpy.data.objects[NAME]
    obj.location.x = marker + 0.25
    obj.data.vertices[0].co.z = marker + 0.125
    obj.data.update()
    bpy.context.scene[MARKER] = marker

if op == "seed":
    (path,) = values
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add()
    obj = bpy.context.object
    obj.name = NAME
    edit(0)
    save(path)
elif op == "write":
    source, path, marker = values
    load(source)
    edit(int(marker))
    save(path)
elif op == "save-failure":
    source, marker = values
    load(source)
    edit(int(marker))
    # A regular file cannot be the parent directory of a checkpoint file.
    save(str(Path(source) / "cannot-write.blend"))
elif op == "read":
    (path,) = values
    load(path)
    obj = bpy.data.objects[NAME]
    print("SYNC02_NATIVE " + json.dumps({
        "marker": bpy.context.scene[MARKER],
        "locX": obj.location.x,
        "vertexZ": obj.data.vertices[0].co.z,
        "topology": [
            len(obj.data.vertices), len(obj.data.edges), len(obj.data.polygons),
        ],
    }))
else:
    raise ValueError(f"Unrecognized operation: {op}")
