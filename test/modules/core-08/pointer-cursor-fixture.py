"""Synthetic blank document with a nonzero cursor independent of input pixels."""
import bpy
import json
import sys

CURSOR = (2.0, -3.0, 1.0)
argv = sys.argv[sys.argv.index("--") + 1:]
if argv[0] == "create":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.cursor.location = CURSOR
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=argv[1], compress=True)
elif argv[0] == "inspect":
    scene = bpy.context.scene
    expected = int(argv[1])
    assert tuple(scene.cursor.location) == CURSOR, list(scene.cursor.location)
    objs = list(scene.objects)
    assert len(objs) == expected, [o.name for o in objs]
    reports = []
    for ob in objs:
        assert ob.type == "MESH" and ob.name.startswith("Cube"), (ob.name, ob.type)
        assert tuple(ob.matrix_world.translation) == CURSOR, list(ob.matrix_world.translation)
        count = [len(ob.data.vertices), len(ob.data.edges), len(ob.data.polygons)]
        assert count == [8, 12, 6], count
        reports.append(dict(name=ob.name, world=list(ob.matrix_world.translation), count=count))
    print("CORE08 " + json.dumps(dict(cursor=list(scene.cursor.location), objects=reports)))
else:
    raise ValueError("unsupported fixture mode")
