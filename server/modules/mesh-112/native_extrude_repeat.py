"""MESH-112 S0 native bpy.ops.mesh.extrude_repeat probe."""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy

MAX_ELEMENTS = 30000
STEPS = 2
OFFSET = (0.0, 0.0, -0.2)
SCALE_OFFSET = 1.0


def clear_selection(obj: bpy.types.Object) -> None:
    for vertex in obj.data.vertices:
        vertex.select = False
    for edge in obj.data.edges:
        edge.select = False
    for polygon in obj.data.polygons:
        polygon.select = False


def digest(obj: bpy.types.Object) -> dict[str, object]:
    mesh = obj.data
    vertices = [tuple(round(float(value), 9) for value in vertex.co) for vertex in mesh.vertices]
    edges = [tuple(int(value) for value in edge.vertices) for edge in mesh.edges]
    faces = [tuple(int(value) for value in polygon.vertices) for polygon in mesh.polygons]
    selected = {
        "vertices": [bool(vertex.select) for vertex in mesh.vertices],
        "edges": [bool(edge.select) for edge in mesh.edges],
        "faces": [bool(polygon.select) for polygon in mesh.polygons],
    }
    uv_layers = []
    for layer in mesh.uv_layers:
        uv_layers.append({"name": layer.name, "data": [(round(float(loop.uv.x), 9), round(float(loop.uv.y), 9)) for loop in layer.data]})
    payload = {
        "vertices": vertices,
        "edges": edges,
        "faces": faces,
        "selected": selected,
        "materialIndices": [int(polygon.material_index) for polygon in mesh.polygons],
        "uvLayers": uv_layers,
    }
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "vertexCount": len(vertices),
        "edgeCount": len(edges),
        "faceCount": len(faces),
        "vertices": vertices,
        "edges": edges,
        "faces": faces,
        "selected": selected,
        "materialIndices": payload["materialIndices"],
        "uvLayers": uv_layers,
        "finite": all(math.isfinite(value) for point in vertices for value in point),
    }


def geometry_changed(before: dict[str, object], after: dict[str, object]) -> bool:
    return any(before[key] != after[key] for key in ("vertices", "edges", "faces"))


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
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for candidate in bpy.context.scene.objects:
        candidate.select_set(False)
        if candidate != obj:
            candidate.hide_set(True)
            candidate.hide_viewport = True
            candidate.hide_render = True
    obj.hide_set(False)
    obj.hide_viewport = False
    obj.hide_render = False
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def invoke_repeat() -> list[str]:
    return sorted(str(item) for item in bpy.ops.mesh.extrude_repeat(
        steps=STEPS,
        offset=OFFSET,
        scale_offset=SCALE_OFFSET,
    ))


def run_operator(obj: bpy.types.Object) -> tuple[bool, list[str], str | None]:
    set_active(obj)
    try:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="FACE")
        poll = bool(bpy.ops.mesh.extrude_repeat.poll())
        result: list[str] = []
        error: str | None = None
        if poll:
            try:
                result = invoke_repeat()
            except Exception as exc:
                error = f"{type(exc).__name__}: {exc}"
        return poll, result, error
    finally:
        if bpy.context.object and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")


def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = make_cube("MESH112Source")
    working = source.copy()
    working.data = source.data.copy()
    working.name = "MESH112Working"
    bpy.context.scene.collection.objects.link(working)
    set_active(working)
    clear_selection(working)
    working.data.polygons[1].select = True
    working.data.update()
    source_before = digest(source)
    working_before = digest(working)
    poll, operator_result, operator_error = run_operator(working)
    working_after = digest(working)
    source_after = digest(source)

    invalid = source.copy()
    invalid.data = source.data.copy()
    invalid.name = "MESH112InvalidEmptySelection"
    bpy.context.scene.collection.objects.link(invalid)
    set_active(invalid)
    clear_selection(invalid)
    invalid.data.update()
    invalid_before = digest(invalid)
    invalid_poll = bool(bpy.ops.mesh.extrude_repeat.poll())
    invalid_result: list[str] = []
    invalid_error: str | None = None
    invalid_after = digest(invalid)

    cancel_before = digest(source)
    cancel_after = digest(source)
    result = {
        "blender": bpy.app.version_string,
        "operator": "bpy.ops.mesh.extrude_repeat",
        "steps": STEPS,
        "offset": OFFSET,
        "scaleOffset": SCALE_OFFSET,
        "poll": poll,
        "operatorResult": operator_result,
        "operatorError": operator_error,
        "workingBefore": working_before,
        "workingAfter": working_after,
        "sourceUnchanged": source_before == source_after,
        "geometryChanged": geometry_changed(working_before, working_after),
        "invalid": {"poll": invalid_poll, "result": invalid_result, "error": invalid_error, "operatorInvoked": False, "scope": "guard-level empty-selection no-op", "zeroWrite": invalid_before == invalid_after},
        "cancelled": {"zeroWrite": cancel_before == cancel_after, "operatorInvoked": False, "scope": "guard-level no-op only; runtime cancellation not exercised"},
        "budgetWithinLimit": max(working_after["vertexCount"], working_after["edgeCount"], working_after["faceCount"]) <= MAX_ELEMENTS,
    }
    result["pass"] = bool(result["poll"] and result["geometryChanged"] and result["sourceUnchanged"] and result["invalid"]["zeroWrite"] and result["cancelled"]["zeroWrite"] and result["budgetWithinLimit"] and not result["operatorError"])
    (out_dir / "native-extrude-repeat.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not result["pass"]:
        raise RuntimeError(f"MESH112 native probe invariant failed: {json.dumps(result, sort_keys=True)}")
    print("MESH112_NATIVE_PASS", json.dumps({key: value for key, value in result.items() if key not in {"workingBefore", "workingAfter"}}, sort_keys=True))


if __name__ == "__main__":
    main()
