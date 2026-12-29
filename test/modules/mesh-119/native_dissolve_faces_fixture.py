"""MESH-119 Blender 4.3.2 native Dissolve Faces fixture and proof."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/mesh-119"))
from native_dissolve_faces import apply_dissolve_faces_native  # noqa: E402


def _digest(obj):
    mesh = obj.data
    geometry = {
        "vertices": [[round(float(value), 9) for value in vertex.co] for vertex in mesh.vertices],
        "edges": [list(map(int, edge.vertices)) for edge in mesh.edges],
        "faces": [list(map(int, face.vertices)) for face in mesh.polygons],
    }
    payload = {"geometry": geometry,
               "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)]}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "geometry": geometry,
        "finite": all(math.isfinite(value) for point in geometry["vertices"] for value in point),
        "counts": payload["counts"],
    }


def _editable(obj):
    return (obj.library is None and obj.data.library is None and obj.data.users == 1
            and obj.data.shape_keys is None and obj.override_library is None
            and obj.data.override_library is None)


def _quad_pair(name, offset=0.0):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(
        [(offset - 1, -1, 0), (offset + 1, -1, 0),
         (offset + 1, 1, 0), (offset - 1, 1, 0)],
        [], [(0, 1, 2), (0, 2, 3)],
    )
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _nonadjacent_pair(name, offset=0.0):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(
        [(offset - 3, -1, 0), (offset - 1, -1, 0), (offset - 2, 1, 0),
         (offset + 1, -1, 0), (offset + 3, -1, 0), (offset + 2, 1, 0)],
        [], [(0, 1, 2), (3, 4, 5)],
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
    bpy.ops.mesh.select_mode(type="FACE")
    bpy.ops.mesh.select_all(action="DESELECT")
    before = _digest(obj)
    result = sorted(str(item) for item in bpy.ops.mesh.dissolve_faces(use_verts=False))
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _digest(obj)
    return {"result": result, "zeroWrite": before == after,
            "before": before, "after": after}


def main(out_dir: str):
    out = Path(out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = _quad_pair("MESH119Source", offset=-4.0)
    working = _quad_pair("MESH119Working")
    unrelated = _quad_pair("MESH119Unrelated", offset=4.0)
    _activate(working)
    source_path = out / "source.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(source_path), compress=True)
    source_bytes = source_path.read_bytes()
    source_before = _digest(source)
    working_before = _digest(working)
    positive = apply_dissolve_faces_native(
        working, {"mode": "f", "ids": [0, 1]},
        editable=_editable, selectable=True,
    )
    working_after = _digest(working)
    source_after = _digest(source)
    unrelated_before = _digest(unrelated)
    unrelated_after = _digest(unrelated)

    invalid = _nonadjacent_pair("MESH119InvalidNonAdjacent", offset=8.0)
    invalid_before = _digest(invalid)
    invalid_error = None
    try:
        apply_dissolve_faces_native(invalid, {"mode": "f", "ids": [0, 1]},
                                    editable=_editable, selectable=True)
    except Exception as exc:
        invalid_error = f"{type(exc).__name__}: {exc}"
    invalid_after = _digest(invalid)
    native_empty = _native_empty_selection(_quad_pair("MESH119NativeEmpty", offset=12.0))

    report = {
        "blender": bpy.app.version_string,
        "background": bpy.app.background,
        "context": "factory-startup background EXEC_DEFAULT",
        "operator": "bpy.ops.mesh.dissolve_faces",
        "positive": positive,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "sourceFileUnchanged": source_path.read_bytes() == source_bytes,
        "unrelatedUnchanged": unrelated_before == unrelated_after,
        "geometryChanged": working_before["geometry"] != working_after["geometry"],
        "finite": working_after["finite"],
        "budgetWithinLimit": max(working_after["counts"][:3]) <= 30000,
        "invalid": {"error": invalid_error, "zeroWrite": invalid_before == invalid_after},
        "nativeEmptySelection": native_empty,
    }
    report["pass"] = bool(
        report["blender"] == "4.3.2" and report["background"]
        and report["positive"]["before"] == [4, 5, 2, 6]
        and report["positive"]["after"] == [4, 4, 1, 4]
        and report["geometryChanged"] and report["sourceUnchanged"]
        and report["sourceFileUnchanged"] and report["unrelatedUnchanged"]
        and report["finite"] and report["budgetWithinLimit"]
        and report["invalid"]["zeroWrite"] and report["nativeEmptySelection"]["zeroWrite"]
    )
    (out / "native-dissolve-faces.json").write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    if not report["pass"]:
        raise RuntimeError("MESH119 native Dissolve Faces invariant failed: "
                           + json.dumps(report, sort_keys=True))
    print("MESH119_NATIVE_DISSOLVE_FACES_PASS", json.dumps({
        "positive": positive, "nativeEmptySelection": native_empty,
    }, sort_keys=True))


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1])
