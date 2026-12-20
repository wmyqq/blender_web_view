"""Factory-startup runtime gate; use with Blender -b -Y --python-exit-code 17."""
import bpy
import json
import math
import sys
from pathlib import Path

build = bpy.app.build_hash.decode("ascii")
assert bpy.app.version[:3] == (5, 3, 1), bpy.app.version
assert build == "6dba84d904e6", build
assert bpy.app.background
ref, dest = map(Path, sys.argv[sys.argv.index("--") + 1:])
baseline = json.loads(ref.read_text(encoding="utf-8"))
ob = bpy.data.objects["Cube"]
initial_count = (len(ob.data.vertices), len(ob.data.edges), len(ob.data.polygons))
assert initial_count == (8, 12, 6), initial_count
assert sorted(bpy.data.workspaces.keys()) == sorted(baseline["workspaces"])
mods = list(bpy.types.Modifier.bl_rna.properties["type"].enum_items.keys())
assert set(mods) == set(baseline["modifiers"]), (set(mods)-set(baseline["modifiers"]), set(baseline["modifiers"])-set(mods))
mirror = ob.modifiers.new("P0 native mirror", "MIRROR")
for key, expected in baseline["mirror"].items():
    got = getattr(mirror, key)
    if isinstance(expected, list):
        assert list(got) == expected, (key, list(got), expected)
    elif isinstance(expected, bool):
        assert got == expected, (key, got, expected)
    else:
        assert math.isclose(got, expected, rel_tol=1e-6, abs_tol=1e-8), (key, got, expected)
ob.data.vertices[0].co.z += 0.25
modified_z = ob.data.vertices[0].co.z
ob.data.update()
assert bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=False) == {"FINISHED"}
assert bpy.ops.wm.open_mainfile(filepath=str(dest), use_scripts=False) == {"FINISHED"}
ob = bpy.data.objects["Cube"]
assert math.isclose(modified_z, ob.data.vertices[0].co.z, abs_tol=1e-8)
assert ob.modifiers[0].type == "MIRROR"
assert tuple(ob.modifiers[0].use_axis) == (True, False, False)
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
m = ev.to_mesh()
try:
    assert len(m.vertices) > len(ob.data.vertices)
    evaluated = [len(m.vertices), len(m.edges), len(m.polygons)]
finally:
    ev.to_mesh_clear()
layout_rects = {
    k: [sorted((a.type,a.ui_type,a.x,a.y,a.width,a.height) for a in s.areas) for s in bpy.data.workspaces[k].screens]
    for k in ("Layout", "Modeling")
}
print("P0_FACTORY_REOPEN", json.dumps({"build": build, "version": bpy.app.version_string, "headless": True, "workspaces": len(baseline["workspaces"]), "modifierTypes": len(mods), "mirrorDefaults": len(baseline["mirror"]), "vertexZ": modified_z, "originalCounts": initial_count, "evaluatedCounts": evaluated, "layoutRects": layout_rects}, sort_keys=True))
