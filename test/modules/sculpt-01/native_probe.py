"""SCULPT-01 S0 native context probe.

This probe intentionally does not synthesize a VIEW_3D override in background
Blender.  It records the native mode transition and the headless poll result so
the next phase can be run from a real screen/area without confusing a context
limitation with a missing operator.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import bpy


def mesh_digest(mesh: bpy.types.Mesh) -> str:
    payload = {
        "vertices": [tuple(round(float(x), 9) for x in v.co) for v in mesh.vertices],
        "edges": [tuple(int(x) for x in e.vertices) for e in mesh.edges],
        "polygons": [tuple(int(x) for x in p.vertices) for p in mesh.polygons],
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new("SCULPT01ProbeMesh")
    obj = bpy.data.objects.new("SCULPT01ProbeObject", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.from_pydata(
        [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)],
        [],
        [(0, 1, 2, 3)],
    )
    mesh.update()
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.view_layer.update()

    before_digest = mesh_digest(mesh)
    before_mode = obj.mode
    entered = bool(bpy.ops.object.mode_set.poll())
    bpy.ops.object.mode_set(mode="SCULPT")
    sculpt_mode = obj.mode
    headless_poll = bool(bpy.ops.sculpt.brush_stroke.poll())
    area_type = getattr(bpy.context.area, "type", None)
    region_type = getattr(bpy.context.region, "type", None)
    has_view3d = area_type == "VIEW_3D" and region_type in {"WINDOW", "TOOLS"}

    # No stroke is attempted without a real VIEW_3D area.  This is deliberate:
    # a background context must not be made to look like a successful stroke.
    stroke_attempted = False
    bpy.ops.object.mode_set(mode="OBJECT")
    after_digest = mesh_digest(mesh)
    after_mode = obj.mode

    result = {
        "blender": bpy.app.version_string,
        "beforeMode": before_mode,
        "modeSetPoll": entered,
        "sculptMode": sculpt_mode,
        "headlessBrushStrokePoll": headless_poll,
        "areaType": area_type,
        "regionType": region_type,
        "hasView3DWindow": has_view3d,
        "strokeAttempted": stroke_attempted,
        "meshDigestBefore": before_digest,
        "meshDigestAfter": after_digest,
        "meshUnchanged": before_digest == after_digest,
        "afterMode": after_mode,
        "undoAvailable": bool(bpy.ops.ed.undo.poll()),
    }
    (out_dir / "native-probe.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    if not (sculpt_mode == "SCULPT" and after_mode == "OBJECT" and result["meshUnchanged"]):
        raise RuntimeError(f"SCULPT01 probe invariant failed: {result}")
    print("SCULPT01_NATIVE_PASS", json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
