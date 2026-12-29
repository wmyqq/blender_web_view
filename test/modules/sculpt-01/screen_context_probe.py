"""SCULPT-01 second subsection: inspect factory screen context safely.

The background process exposes a Window/Screen and a VIEW_3D Area definition,
but no event-driven context area or region. This probe only inspects those
objects; it never calls brush_stroke through a fabricated override.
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
    mesh = bpy.data.meshes.new("SCULPT01ContextMesh")
    obj = bpy.data.objects.new("SCULPT01ContextObject", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.from_pydata(
        [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]
    )
    mesh.update()
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="SCULPT")
    before = digest(mesh)

    screen = bpy.context.screen
    areas = list(screen.areas) if screen is not None else []
    view3d = [area for area in areas if area.type == "VIEW_3D"]
    view3d_regions = [
        {"type": region.type, "width": region.width, "height": region.height}
        for area in view3d
        for region in area.regions
        if region.type == "WINDOW"
    ]
    result = {
        "blender": bpy.app.version_string,
        "windowCount": len(list(bpy.context.window_manager.windows)),
        "screenName": screen.name if screen is not None else None,
        "areaTypes": [area.type for area in areas],
        "factoryView3DCount": len(view3d),
        "view3dRegions": view3d_regions,
        "contextArea": getattr(bpy.context.area, "type", None),
        "contextRegion": getattr(bpy.context.region, "type", None),
        "headlessPoll": bool(bpy.ops.sculpt.brush_stroke.poll()),
        "strokeAttempted": False,
        "meshDigestBefore": before,
        "meshDigestAfter": digest(mesh),
    }
    result["meshUnchanged"] = result["meshDigestBefore"] == result["meshDigestAfter"]
    (out_dir / "screen-context.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "
", encoding="utf-8"
    )
    if not (
        result["factoryView3DCount"] >= 1
        and result["windowCount"] >= 1
        and result["contextArea"] is None
        and result["contextRegion"] is None
        and result["strokeAttempted"] is False
        and result["meshUnchanged"]
    ):
        raise RuntimeError(f"SCULPT01 screen context invariant failed: {result}")
    print("SCULPT01_CONTEXT_PASS", json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
