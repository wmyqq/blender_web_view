"""Native headless Blender render result leaf.

The production worker can call render_frame after validating the request
 envelope. This module deliberately invokes Blender's own renderer and copies
the native Render Result bytes. It does not rebuild a scene or create a
client-side 2D substitute.
"""
from __future__ import annotations

import base64
import hashlib
import math
import os
import tempfile

import bpy

LABEL = "无头 Blender 渲染"
MAX_RENDER_BYTES = 32 * 1024 * 1024
MAX_RENDER_DIMENSION = 8192
MAX_RENDER_PIXELS = 16_777_216
MAX_FRAME = 1_048_574


def _need(condition, message):
    if not condition:
        raise ValueError(f"{LABEL}：{message}")


def _frame_value(frame):
    _need(isinstance(frame, (int, float)) and not isinstance(frame, bool) and math.isfinite(frame),
          "帧必须是有限数字")
    _need(abs(frame) <= MAX_FRAME, "帧超出范围")
    return float(frame)


def _scene_value(scene_name):
    if scene_name is None:
        scene = bpy.context.scene
    else:
        _need(isinstance(scene_name, str) and 0 < len(scene_name) <= 63 and "\x00" not in scene_name,
              "场景名称无效")
        scene = bpy.data.scenes.get(scene_name)
    _need(scene is not None, "找不到场景")
    return scene


def _render_size(scene):
    render = scene.render
    width = int(round(render.resolution_x * render.resolution_percentage / 100.0))
    height = int(round(render.resolution_y * render.resolution_percentage / 100.0))
    _need(1 <= width <= MAX_RENDER_DIMENSION and 1 <= height <= MAX_RENDER_DIMENSION,
          "渲染尺寸超出范围")
    _need(width * height <= MAX_RENDER_PIXELS, "渲染像素数超出范围")
    return width, height


def _render_bytes(image, scene):
    _need(image is not None, "Blender 没有返回 Render Result")
    width, height = _render_size(scene)
    size = tuple(int(value) for value in image.size)
    _need(size == (width, height), "Render Result 尺寸与场景设置不一致")
    _need(image.channels in (1, 3, 4), "Render Result 通道数不可核验")
    path = None
    try:
        handle, path = tempfile.mkstemp(prefix="blender-render-01-", suffix=".png")
        os.close(handle)
        image.save_render(filepath=path, scene=scene)
        with open(path, "rb") as stream:
            raw = stream.read(MAX_RENDER_BYTES + 1)
    finally:
        if path:
            try:
                os.unlink(path)
            except FileNotFoundError:
                pass
    _need(1 <= len(raw) <= MAX_RENDER_BYTES, "渲染结果超出传输上限")
    _need(raw.startswith(b"\x89PNG\r\n\x1a\n"), "Blender 返回的结果不是 PNG")
    return raw, width, height


def render_frame(*, frame, scene_name=None):
    """Render one frame with Blender and return a transport-ready native result.

    All temporary RNA changes are restored in the finally block. The .blend
    source is never saved by this leaf. The caller adds revision/sequence data
    at the HTTP boundary so stale results cannot replace a newer request.
    """
    requested = _frame_value(frame)
    scene = _scene_value(scene_name)
    old_frame = (scene.frame_current, scene.frame_subframe)
    image_settings = scene.render.image_settings
    old_format = image_settings.file_format
    try:
        whole = math.floor(requested)
        scene.frame_set(whole, subframe=requested - whole)
        # PNG is a deterministic transport format; restore the user's format
        # immediately after the native render/result copy.
        image_settings.file_format = "PNG"
        outcome = bpy.ops.render.render(write_still=False, scene=scene.name)
        _need("FINISHED" in outcome, "Blender 原生渲染未完成")
        image = bpy.data.images.get("Render Result")
        raw, width, height = _render_bytes(image, scene)
        encoded = base64.b64encode(raw).decode("ascii")
        camera = scene.camera
        return {
            "kind": "headless-blender-render",
            "source": {
                "scene": scene.name,
                "camera": camera.name if camera is not None else None,
            },
            "frame": {
                "requested": requested,
                "actual": scene.frame_current,
                "subframe": scene.frame_subframe,
            },
            "render": {
                "engine": scene.render.engine,
                "width": width,
                "height": height,
                "format": "PNG",
                "channels": image.channels,
                "byteLength": len(raw),
                "sha256": hashlib.sha256(raw).hexdigest(),
            },
            "payload": {
                "encoding": "base64",
                "mimeType": "image/png",
                "byteLength": len(raw),
                "data": encoded,
            },
        }
    finally:
        image_settings.file_format = old_format
        scene.frame_set(old_frame[0], subframe=old_frame[1])
