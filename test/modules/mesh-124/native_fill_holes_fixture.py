"""MESH-124 Blender 4.3.2 native Fill Holes fixture and adapter proof."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/mesh-124"))
from native_fill_holes import apply_fill_holes_native  # noqa: E402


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


def _open_cube(name):
    vertices = [
        (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0),
        (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1),
    ]
    # Bottom and four walls; the top ring is intentionally open.
    faces = [
        (0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2),
        (2, 6, 7, 3), (3, 7, 4, 0),
    ]
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _wire(name, offset=0.0):
    vertices = [(offset - 1, -1, 0), (offset + 1, -1, 0),
                (offset + 1, 1, 0), (offset - 1, 1, 0)]
    edges = [(index, (index + 1) % 4) for index in range(4)]
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vertices, edges, [])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _activate(obj):
    for candidate in bpy.context.scene.objects:
        candidate.select_set(candidate is obj)
        candidate.hide_set(candidate is not obj)
    bpy.context.view_layer.objects.active = obj


def _top_edge_ids(obj):
    targets = {frozenset(pair) for pair in ((4, 5), (5, 6), (6, 7), (7, 4))}
    return [edge.index for edge in obj.data.edges if frozenset(edge.vertices) in targets]


def _native_empty_selection(obj):
    _activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    before = _digest(obj)
    result = sorted(str(item) for item in bpy.ops.mesh.fill_holes("EXEC_DEFAULT", sides=0))
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _digest(obj)
    return {"result": result, "zeroWrite": before == after, "before": before, "after": after}


def main(out_dir: str):
    out = Path(out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = _wire("MESH124Source", offset=-3.0)
    working = _open_cube("MESH124Working")
    source_before = _digest(source)
    working_before = _digest(working)
    _activate(working)
    positive = apply_fill_holes_native(
        working,
        {"mode": "e", "ids": _top_edge_ids(working)},
        editable=_editable,
        selectable=True,
    )
    working_after = _digest(working)
    source_after = _digest(source)

    invalid = _wire("MESH124InvalidOpen", offset=3.0)
    invalid_before = _digest(invalid)
    invalid_error = None
    try:
        apply_fill_holes_native(
            invalid,
            {"mode": "e", "ids": [0, 1, 2]},
            editable=_editable,
            selectable=True,
        )
    except Exception as exc:
        invalid_error = f"{type(exc).__name__}: {exc}"
    invalid_after = _digest(invalid)
    native_empty = _native_empty_selection(_wire("MESH124NativeEmpty", offset=6.0))

    report = {
        "blender": bpy.app.version_string,
        "background": bpy.app.background,
        "context": "factory-startup background EXEC_DEFAULT",
        "operator": "bpy.ops.mesh.fill_holes",
        "positive": positive,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "geometryChanged": working_before["geometry"] != working_after["geometry"],
        "finite": working_after["finite"],
        "budgetWithinLimit": max(working_after["counts"][:3]) <= 30000,
        "invalid": {"error": invalid_error, "zeroWrite": invalid_before == invalid_after},
        "nativeEmptySelection": native_empty,
    }
    report["pass"] = bool(
        report["blender"] == "4.3.2"
        and report["background"]
        and report["positive"]["before"] == [8, 12, 5, 20]
        and report["positive"]["after"] == [8, 12, 6, 24]
        and report["positive"]["loopSize"] == 4
        and report["geometryChanged"]
        and report["sourceUnchanged"]
        and report["finite"]
        and report["budgetWithinLimit"]
        and report["invalid"]["zeroWrite"]
        and report["nativeEmptySelection"]["result"] == ["FINISHED"]
        and report["nativeEmptySelection"]["zeroWrite"]
    )
    (out / "native-fill-holes.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH124 native Fill Holes invariant failed: " + json.dumps(report, sort_keys=True))
    print("MESH124_NATIVE_FILL_HOLES_PASS", json.dumps({"positive": positive, "nativeEmptySelection": native_empty}, sort_keys=True))


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1])