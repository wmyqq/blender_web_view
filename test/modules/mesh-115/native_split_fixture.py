"""MESH-115 Blender 4.3.2 native split fixture and adapter proof."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/mesh-115"))
from native_split import apply_split_native  # noqa: E402


def _digest(obj):
    mesh = obj.data
    geometry = {
        "vertices": [[round(float(value), 9) for value in vertex.co] for vertex in mesh.vertices],
        "edges": [list(map(int, edge.vertices)) for edge in mesh.edges],
        "faces": [list(map(int, face.vertices)) for face in mesh.polygons],
    }
    authored = {
        "seam": [bool(edge.use_seam) for edge in mesh.edges],
        "sharp": [bool(edge.use_edge_sharp) for edge in mesh.edges],
        "smooth": [bool(face.use_smooth) for face in mesh.polygons],
        "materials": [int(face.material_index) for face in mesh.polygons],
    }
    payload = {"geometry": geometry, "authored": authored}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "geometry": geometry,
        "authored": authored,
        "finite": all(math.isfinite(value) for point in geometry["vertices"] for value in point),
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)],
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


def _cube(name):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(
        [
            (-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
            (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1),
        ],
        [],
        [
            (0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
            (1, 2, 6, 5), (2, 3, 7, 6), (4, 7, 3, 0),
        ],
    )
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
    result = sorted(str(item) for item in bpy.ops.mesh.split("EXEC_DEFAULT"))
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _digest(obj)
    return {
        "result": result,
        "zeroWrite": before == after,
        "before": before,
        "after": after,
    }


def main(out_dir: str):
    out = Path(out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = _cube("MESH115Source")
    working = _cube("MESH115Working")
    source_before = _digest(source)
    working_before = _digest(working)
    positive = apply_split_native(
        working,
        {"mode": "f", "ids": [0]},
        editable=_editable,
        selectable=True,
    )
    working_after = _digest(working)
    source_after = _digest(source)

    invalid = _cube("MESH115InvalidEmptyIds")
    invalid_before = _digest(invalid)
    invalid_error = None
    try:
        apply_split_native(invalid, {"mode": "f", "ids": []}, editable=_editable, selectable=True)
    except Exception as exc:  # strict validation is the expected result
        invalid_error = f"{type(exc).__name__}: {exc}"
    invalid_after = _digest(invalid)

    native_empty = _native_empty_selection(_cube("MESH115NativeEmptySelection"))
    report = {
        "blender": bpy.app.version_string,
        "background": bpy.app.background,
        "context": "factory-startup background EXEC_DEFAULT",
        "operator": "bpy.ops.mesh.split",
        "positive": positive,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "geometryChanged": working_before["geometry"] != working_after["geometry"],
        "finite": working_after["finite"],
        "budgetWithinLimit": max(working_after["counts"][:3]) <= 30000,
        "invalid": {
            "error": invalid_error,
            "zeroWrite": invalid_before == invalid_after,
        },
        "nativeEmptySelection": native_empty,
    }
    report["pass"] = bool(
        report["blender"] == "4.3.2"
        and report["background"]
        and report["positive"]["before"] == [8, 12, 6, 24]
        and report["positive"]["after"] == [12, 16, 6, 24]
        and report["geometryChanged"]
        and report["sourceUnchanged"]
        and report["finite"]
        and report["budgetWithinLimit"]
        and report["invalid"]["zeroWrite"]
        and report["nativeEmptySelection"]["result"] == ["FINISHED"]
        and report["nativeEmptySelection"]["zeroWrite"]
    )
    (out / "native-split.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH115 native split invariant failed: " + json.dumps(report, sort_keys=True))
    print("MESH115_NATIVE_SPLIT_PASS", json.dumps({"positive": positive, "nativeEmptySelection": native_empty}, sort_keys=True))


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1])
