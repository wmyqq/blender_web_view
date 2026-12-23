"""Independent RNA witnesses for modifier Affect and Amount Type."""
import json
import math
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "mod-13"))
from fixture import OBJECT, TARGET, create, inspect

args = sys.argv[sys.argv.index("--") + 1:]
if args[0] == "create":
    create(args[1])
    obj = bpy.data.objects[OBJECT]
    mod = obj.modifiers[TARGET]
    mod.affect = "EDGES"
    mod.limit_method = "ANGLE"
    mod.offset_type = "OFFSET"
    mod.width = 0.18
    bpy.ops.wm.save_as_mainfile(filepath=args[1], compress=True)
elif args[0] == "inspect":
    obj = bpy.data.objects[OBJECT]
    mod = obj.modifiers[TARGET]
    if len(args) > 1:
        # This only applies preconfigured native properties, never imports product code.
        settings = json.loads(args[1])
        if "affect" in settings:
            mod.affect = settings["affect"]
        if "offsetType" in settings:
            mod.offset_type = settings["offsetType"]
        if "limitMethod" in settings:
            mod.limit_method = settings["limitMethod"]
        if "angleLimit" in settings:
            mod.angle_limit = math.radians(settings["angleLimit"])
        if "width" in settings:
            if mod.offset_type == "PERCENT":
                mod.width_pct = settings["width"]
            else:
                mod.width = settings["width"]
    bpy.context.view_layer.update()
    print("MOD14 " + json.dumps(inspect(obj)))
else:
    raise ValueError(args[0])
