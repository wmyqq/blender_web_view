"""SCULPT-01 third subsection: read-only poll matrix.

Use Blender's official temp_override with the actual factory Window/Screen,
VIEW_3D Area and WINDOW Region. No stroke operator is called. This distinguishes
an absent context from a context that is present but still rejected by the
native poll, without pretending that a background override is an interactive
event loop.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import bpy


def digest(mesh: bpy.types.Mesh) -> str:
    payload = {
        "v": [tuple(round(float(x), 9) for x in v.co) for v in mesh.vertices],
        "e": [tuple(int(x) for x in e.vertices) for e in mesh.edges],
        "f": [tuple(int(x) for x in p.vertices) for p in mesh.polygons],
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new("SCULPT01PollMatrixMesh")
    obj = bpy.data.objects.new("SCULPT01PollMatrixObject", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.from_pydata(
        [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]
    )
    mesh.update()
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="SCULPT")
    before = digest(mesh)
    plain = {
        "area": getattr(bpy.context.area, "type", None),
        "region": getattr(bpy.context.region, "type", None),
        "poll": bool(bpy.ops.sculpt.brush_stroke.poll()),
    }

    window = bpy.context.window_manager.windows[0]
    screen = window.screen
    area = next(area for area in screen.areas if area.type == "VIEW_3D")
    region = next(region for region in area.regions if region.type == "WINDOW")
    variants = {
        "full": {"window": window, "screen": screen, "area": area, "region": region},
        "area_region": {"area": area, "region": region},
        "window_area_region": {"window": window, "area": area, "region": region},
    }
    matrix = {}
    for name, override in variants.items():
        try:
            with bpy.context.temp_override(**override):
                matrix[name] = {
                    "area": getattr(bpy.context.area, "type", None),
                    "region": getattr(bpy.context.region, "type", None),
                    "space": getattr(bpy.context.space_data, "type", None),
                    "activeMode": getattr(bpy.context.active_object, "mode", None),
                    "hasSculptSettings": bpy.context.tool_settings.sculpt is not None,
                    "poll": bool(bpy.ops.sculpt.brush_stroke.poll()),
                }
        except Exception as exc:
            matrix[name] = {"error": f"{type(exc).__name__}: {exc}"}

    result = {
        "blender": bpy.app.version_string,
        "plain": plain,
        "factoryArea": area.type,
        "factoryRegion": region.type,
        "matrix": matrix,
        "strokeAttempted": False,
        "meshDigestBefore": before,
        "meshDigestAfter": digest(mesh),
    }
    result["meshUnchanged"] = result["meshDigestBefore"] == result["meshDigestAfter"]
    (out_dir / "context-poll-matrix.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "
", encoding="utf-8"
    )
    if not (
        result["factoryArea"] == "VIEW_3D"
        and result["factoryRegion"] == "WINDOW"
        and result["plain"]["poll"] is False
        and all(item.get("poll") is False for item in matrix.values())
        and result["strokeAttempted"] is False
        and result["meshUnchanged"]
    ):
        raise RuntimeError(f"SCULPT01 poll matrix invariant failed: {result}")
    print("SCULPT01_POLL_MATRIX_PASS", json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
