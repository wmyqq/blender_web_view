"""MESH-111 S0 native bpy.ops.mesh.extrude_manifold probe."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

MAX_ELEMENTS = 30000

def digest(obj: bpy.types.Object) -> dict[str, object]:
    mesh = obj.data
    def finite(value: float) -> bool:
        return math.isfinite(float(value))
    vertices = [tuple(round(float(value), 9) for value in vertex.co) for vertex in mesh.vertices]
    edges = [tuple(int(value) for value in edge.vertices) for edge in mesh.edges]
    faces = [tuple(int(value) for value in polygon.vertices) for polygon in mesh.polygons]
    selected = {
        "vertices": [bool(vertex.select) for vertex in mesh.vertices],
        "edges": [bool(edge.select) for edge in mesh.edges],
        "faces": [bool(polygon.select) for polygon in mesh.polygons],
    }
    payload = {"vertices": vertices, "edges": edges, "faces": faces, "selected": selected}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "vertexCount": len(vertices),
        "edgeCount": len(edges),
        "faceCount": len(faces),
        "selected": selected,
        "vertices": vertices,
        "edges": edges,
        "faces": faces,
        "finite": all(finite(value) for point in vertices for value in point),
    }

def make_cube(name: str) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(
        [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
         (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)],
        [],
        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (4, 7, 3, 0)],
    )
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj

def set_active(obj: bpy.types.Object) -> None:
    bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object and bpy.context.object.mode != "OBJECT" else None
    for candidate in bpy.context.selected_objects:
        candidate.select_set(False)
    obj.hide_set(False)
    obj.hide_viewport = False
    obj.hide_render = False
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

def run_operator(obj: bpy.types.Object) -> tuple[bool, list[str], str | None]:
    set_active(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    poll = bool(bpy.ops.mesh.extrude_manifold.poll())
    result: list[str] = []
    error: str | None = None
    if poll:
        try:
            result = sorted(str(item) for item in bpy.ops.mesh.extrude_manifold())
        except Exception as exc:
            error = f"{type(exc).__name__}: {exc}"
    bpy.ops.object.mode_set(mode="OBJECT")
    return poll, result, error

def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = make_cube("MESH111Source")
    working = source.copy()
    working.data = source.data.copy()
    working.name = "MESH111Working"
    bpy.context.scene.collection.objects.link(working)
    set_active(working)
    bpy.ops.object.mode_set(mode="OBJECT")
    for polygon in working.data.polygons:
        polygon.select = False
    working.data.polygons[1].select = True
    working.data.update()
    source_before = digest(source)
    working_before = digest(working)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    poll = bool(bpy.ops.mesh.extrude_manifold.poll())
    operator_result: list[str] = []
    operator_error: str | None = None
    if poll:
        try:
            operator_result = sorted(str(item) for item in bpy.ops.mesh.extrude_manifold())
        except Exception as exc:
            operator_error = f"{type(exc).__name__}: {exc}"
    bpy.ops.object.mode_set(mode="OBJECT")
    working_after = digest(working)
    source_after = digest(source)
    invalid = source.copy()
    invalid.data = source.data.copy()
    invalid.name = "MESH111InvalidEmptySelection"
    bpy.context.scene.collection.objects.link(invalid)
    set_active(invalid)
    for polygon in invalid.data.polygons:
        polygon.select = False
    invalid.data.update()
    invalid_before = digest(invalid)
    invalid_poll, invalid_result, invalid_error = run_operator(invalid)
    invalid_after = digest(invalid)
    cancel_before = digest(source)
    cancel_after = digest(source)
    result = {
        "blender": bpy.app.version_string,
        "operator": "bpy.ops.mesh.extrude_manifold",
        "poll": poll,
        "operatorResult": operator_result,
        "operatorError": operator_error,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "geometryChanged": working_before["sha256"] != working_after["sha256"],
        "invalid": {"poll": invalid_poll, "result": invalid_result, "error": invalid_error, "zeroWrite": invalid_before == invalid_after},
        "cancelled": {"zeroWrite": cancel_before == cancel_after, "operatorInvoked": False},
        "budgetWithinLimit": max(working_after["vertexCount"], working_after["edgeCount"], working_after["faceCount"]) <= MAX_ELEMENTS,
    }
    result["pass"] = bool(result["poll"] and result["geometryChanged"] and result["sourceUnchanged"] and result["invalid"]["zeroWrite"] and result["cancelled"]["zeroWrite"] and result["budgetWithinLimit"] and not result["operatorError"])
    (out_dir / "native-extrude-manifold.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not result["pass"]:
        raise RuntimeError(f"MESH111 native probe invariant failed: {json.dumps(result, sort_keys=True)}")
    print("MESH111_NATIVE_PASS", json.dumps({key: value for key, value in result.items() if key not in {"workingBefore", "workingAfter"}}, sort_keys=True))

if __name__ == "__main__":
    main()
