"""Vertex-only Bevel mode witness, sharing the base MOD-13 native inspectors."""
import json
import math
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fixture import OBJECT, TARGET, create, inspect

args = sys.argv[sys.argv.index("--") + 1:]
if args[0] == "create":
    create(args[1])
    obj = bpy.data.objects[OBJECT]
    mod = obj.modifiers[TARGET]
    mod.affect = "VERTICES"
    mod.limit_method = "WEIGHT"
    mod.angle_limit = math.radians(120)
    mesh = obj.data
    # A different vertex deliberately receives the default weight so the test
    # detects replacing the imported attribute name even at equal topology counts.
    default_vertex_weight = mesh.attributes.new("bevel_weight_vert", "FLOAT", "POINT")
    default_vertex_weight.data[7].value = 0.5
    bpy.ops.wm.save_as_mainfile(filepath=args[1], compress=True)
elif args[0] == "inspect":
    obj = bpy.data.objects[OBJECT]
    mod = obj.modifiers[TARGET]
    if len(args) > 1:
        mod.limit_method = args[1]
    if len(args) > 2:
        mod.angle_limit = math.radians(float(args[2]))
    bpy.context.view_layer.update()
    result = inspect(obj)
    result["base"]["default_vertex_weight"] = [
        x.value for x in obj.data.attributes["bevel_weight_vert"].data
    ]
    print("MOD13_VERT " + json.dumps(result))
else:
    raise ValueError(args[0])
