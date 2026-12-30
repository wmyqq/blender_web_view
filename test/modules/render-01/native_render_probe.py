"""Run with Blender 4.3+ in background mode to prove the native result path.

Example:
  blender -b --factory-startup --python test/modules/render-01/native_render_probe.py
"""
from __future__ import annotations

import base64
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "server" / "modules" / "render-01"))
from headless_render import render_frame


def need(condition, message):
    if not condition:
        raise AssertionError(message)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = "BLENDER_WORKBENCH"
scene.render.resolution_x = 64
scene.render.resolution_y = 48
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.frame_set(1)
bpy.ops.mesh.primitive_cube_add(location=(0, 0, 0))
cube = bpy.context.object
cube.name = "RENDER_01_Cube"
bpy.ops.object.camera_add(location=(4, -4, 3))
camera = bpy.context.object
camera.name = "RENDER_01_Camera"
camera.rotation_euler = (math.radians(67), 0, math.radians(45))
scene.camera = camera
old_frame = (scene.frame_current, scene.frame_subframe)
old_format = scene.render.image_settings.file_format
result = render_frame(frame=2.25)
raw = base64.b64decode(result["payload"]["data"], validate=True)
need(raw.startswith(bytes((0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))), "native result is not PNG")
need(result["source"]["scene"] == scene.name, "scene identity changed")
need(result["frame"]["actual"] == 2 and abs(result["frame"]["subframe"] - 0.25) < 1e-9, "frame metadata mismatch")
need(result["render"]["width"] == 64 and result["render"]["height"] == 48, "render size mismatch")
need(scene.frame_current == old_frame[0] and abs(scene.frame_subframe - old_frame[1]) < 1e-9, "frame state was not restored")
need(scene.render.image_settings.file_format == old_format, "image format was not restored")
print("RENDER_01_NATIVE_OK " + json.dumps({"scene": result["source"]["scene"], "frame": result["frame"], "bytes": len(raw), "sha256": result["render"]["sha256"]}, sort_keys=True))
