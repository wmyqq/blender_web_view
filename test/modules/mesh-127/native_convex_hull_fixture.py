"""MESH-127 Blender 4.3.2 native Convex Hull fixture and adapter proof."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/mesh-127"))
from native_convex_hull import apply_convex_hull_native  # noqa: E402


def _digest(obj):
    mesh = obj.data
    geometry = {
        "vertices": [[round(float(value), 9) for value in vertex.co] for vertex in mesh.vertices],
        "edges": [list(map(int, edge.vertices)) for edge in mesh.edges],
        "faces": [list(map(int, face.vertices)) for face in mesh.polygons],
    }
    payload = {"geometry": geometry, "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)]}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "geometry": geometry,
        "finite": all(math.isfinite(value) for point in geometry["vertices"] for value in point),
        "counts": payload["counts"],
    }


def _editable(obj):
    return (
        obj.library is None
        and obj.data.library is None
        and obj.data.users == 1
        and obj.data.shape_keys is None
        and obj.override_library is None
        and obj.data.override_library is None
    )


def _points(name, offset=0.0):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata([
        (offset, 0, 0), (offset + 1, 0, 0),
        (offset, 1, 0), (offset, 0, 1),
    ], [], [])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _coplanar(name, offset=0.0):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata([
        (offset, 0, 0), (offset + 1, 0, 0),
        (offset + 1, 1, 0), (offset, 1, 0),
    ], [], [])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _activate(obj):
    for candidate in bpy.context.scene.objects:
        candidate.select_set(candidate is obj)
        candidate.hide_set(candidate is not obj)
    bpy.context.view_layer.objects.active = obj


def _native_empty_selection(obj):
    _activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    before = _digest(obj)
    result = sorted(str(item) for item in bpy.ops.mesh.convex_hull(
        "EXEC_DEFAULT", delete_unused=False, use_existing_faces=False
    ))
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _digest(obj)
    return {"result": result, "zeroWrite": before == after, "before": before, "after": after}


def main(out_dir: str):
    out = Path(out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = _points("MESH127Source", offset=-4.0)
    working = _points("MESH127Working")
    source_before = _digest(source)
    working_before = _digest(working)
    _activate(working)
    positive = apply_convex_hull_native(
        working,
        {"mode": "v", "ids": [0, 1, 2, 3]},
        editable=_editable,
        selectable=True,
    )
    working_after = _digest(working)
    source_after = _digest(source)

    invalid = _coplanar("MESH127Invalid", offset=4.0)
    invalid_before = _digest(invalid)
    invalid_error = None
    try:
        apply_convex_hull_native(
            invalid,
            {"mode": "v", "ids": [0, 1, 2, 3]},
            editable=_editable,
            selectable=True,
        )
    except Exception as exc:
        invalid_error = f"{type(exc).__name__}: {exc}"
    invalid_after = _digest(invalid)
    native_empty = _native_empty_selection(_points("MESH127NativeEmpty", offset=8.0))

    report = {
        "blender": bpy.app.version_string,
        "background": bpy.app.background,
        "context": "factory-startup background EXEC_DEFAULT",
        "operator": "bpy.ops.mesh.convex_hull",
        "positive": positive,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "geometryChanged": working_before["geometry"] != working_after["geometry"],
        "finite": working_after["finite"],
        "budgetWithinLimit": max(working_after["counts"][:3]) <= 30000,
        "allTriangles": all(len(face) == 3 for face in working_after["geometry"]["faces"]),
        "invalid": {"error": invalid_error, "zeroWrite": invalid_before == invalid_after},
        "nativeEmptySelection": native_empty,
    }
    report["pass"] = bool(
        report["blender"] == "4.3.2"
        and report["background"]
        and report["positive"]["before"] == [4, 0, 0, 0]
        and report["positive"]["after"] == [4, 6, 4, 12]
        and report["geometryChanged"]
        and report["sourceUnchanged"]
        and report["finite"]
        and report["budgetWithinLimit"]
        and report["allTriangles"]
        and report["invalid"]["zeroWrite"]
        and report["nativeEmptySelection"]["result"] == ["FINISHED"]
        and report["nativeEmptySelection"]["zeroWrite"]
    )
    (out / "native-convex-hull.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH127 native Convex Hull invariant failed: " + json.dumps(report, sort_keys=True))
    print("MESH127_NATIVE_CONVEX_HULL_PASS", json.dumps({"positive": positive, "nativeEmptySelection": native_empty}, sort_keys=True))


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1])