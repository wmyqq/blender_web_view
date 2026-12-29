"""MESH-116 S0: native Blender ``vert_connect_concave`` leaf probe.

The probe is deliberately self-contained and disposable.  It exercises only
``bpy.ops.mesh.vert_connect_concave()`` on a unique working copy of one
selected concave n-gon.  Every guard failure is recorded as a zero-write case;
no fallback triangulator or API/UI route is used here.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy

MAX_ELEMENTS = 30_000
MIN_SIDES = 5
MAX_SIDES = 32
EPSILON = 1.0e-9


# ---------------------------- stable serialization -------------------------
def _number(value: Any) -> Any:
    if isinstance(value, bool) or isinstance(value, int):
        return value
    if isinstance(value, float):
        return round(value, 9)
    return value


def _vec(value: Any) -> list[float]:
    return [round(float(component), 9) for component in value]


def _value(value: Any) -> Any:
    if value is None or isinstance(value, (str, int, bool, float)):
        return _number(value)
    try:
        return _vec(value)
    except (TypeError, ValueError):
        return str(value)


def _finite(value: Any) -> bool:
    if isinstance(value, float):
        return math.isfinite(value)
    if isinstance(value, (list, tuple)):
        return all(_finite(item) for item in value)
    if isinstance(value, dict):
        return all(_finite(item) for item in value.values())
    return True


# ------------------------------- full digest -------------------------------
def _attributes(mesh: bpy.types.Mesh) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for attribute in mesh.attributes:
        values: list[Any] = []
        for item in attribute.data:
            if hasattr(item, "value"):
                values.append(_value(item.value))
            elif hasattr(item, "vector"):
                values.append(_value(item.vector))
            elif hasattr(item, "color"):
                values.append(_value(item.color))
            elif hasattr(item, "quaternion"):
                values.append(_value(item.quaternion))
            else:
                values.append(str(item))
        result.append({
            "name": attribute.name,
            "domain": attribute.domain,
            "dataType": attribute.data_type,
            "values": values,
        })
    return result


def _materials(mesh: bpy.types.Mesh) -> list[dict[str, Any] | None]:
    result: list[dict[str, Any] | None] = []
    for slot in mesh.materials:
        material = slot
        if material is None:
            result.append(None)
            continue
        result.append({
            "name": material.name,
            "diffuseColor": _vec(material.diffuse_color),
        })
    return result


def _snapshot(mesh: bpy.types.Mesh) -> dict[str, Any]:
    mesh.update()
    geometry = {
        "vertices": [
            {"co": _vec(vertex.co), "select": bool(vertex.select), "hide": bool(vertex.hide)}
            for vertex in mesh.vertices
        ],
        "edges": [
            {
                "vertices": list(map(int, edge.vertices)),
                "select": bool(edge.select),
                "hide": bool(edge.hide),
                "seam": bool(edge.use_seam),
                "sharp": bool(edge.use_edge_sharp),
            }
            for edge in mesh.edges
        ],
        "polygons": [
            {
                "vertices": list(map(int, polygon.vertices)),
                "select": bool(polygon.select),
                "hide": bool(polygon.hide),
                "smooth": bool(polygon.use_smooth),
                "materialIndex": int(polygon.material_index),
            }
            for polygon in mesh.polygons
        ],
        "loops": [
            {"vertex": int(loop.vertex_index), "edge": int(loop.edge_index)}
            for loop in mesh.loops
        ],
    }
    uv_layers = [
        {
            "name": layer.name,
            "data": [
                {"uv": _vec(item.uv), "select": bool(item.select), "pin": bool(item.pin_uv)}
                for item in layer.data
            ],
        }
        for layer in mesh.uv_layers
    ]
    payload = {
        "geometry": geometry,
        "uvLayers": uv_layers,
        "materials": _materials(mesh),
        "attributes": _attributes(mesh),
    }
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "payload": payload,
        "counts": {
            "vertices": len(mesh.vertices),
            "edges": len(mesh.edges),
            "polygons": len(mesh.polygons),
            "loops": len(mesh.loops),
        },
        "finite": _finite(payload),
    }


# ------------------------------ preflight guards ---------------------------
def _xy(points: list[tuple[float, float, float]]) -> list[tuple[float, float]]:
    return [(point[0], point[1]) for point in points]


def _signed_area(points: list[tuple[float, float]]) -> float:
    return 0.5 * sum(
        points[index][0] * points[(index + 1) % len(points)][1]
        - points[(index + 1) % len(points)][0] * points[index][1]
        for index in range(len(points))
    )


def _cross(a: tuple[float, float], b: tuple[float, float], c: tuple[float, float]) -> float:
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])


def _is_concave(points: list[tuple[float, float]]) -> bool:
    signs = [value for value in (
        _cross(points[index - 1], points[index], points[(index + 1) % len(points)])
        for index in range(len(points))
    ) if abs(value) > EPSILON]
    return bool(signs and any(value > 0 for value in signs) and any(value < 0 for value in signs))


def _preflight(obj: bpy.types.Object, selection: str = "all") -> tuple[bool, list[str]]:
    mesh = obj.data
    reasons: list[str] = []
    sides = len(mesh.polygons[0].vertices) if len(mesh.polygons) == 1 else 0
    if len(mesh.polygons) != 1:
        reasons.append("requires_one_face")
    if not MIN_SIDES <= sides <= MAX_SIDES:
        reasons.append("requires_5_to_32_sides")
    if any(vertex.hide for vertex in mesh.vertices) or any(edge.hide for edge in mesh.edges) or any(face.hide for face in mesh.polygons):
        reasons.append("hidden_geometry")
    if not all(bool(vertex.select) for vertex in mesh.vertices) or not all(bool(edge.select) for edge in mesh.edges) or not all(bool(face.select) for face in mesh.polygons):
        reasons.append("requires_full_selection")
    if selection == "empty":
        reasons.append("empty_selection")
    points = [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]
    if not all(math.isfinite(value) for point in points for value in point):
        reasons.append("nonfinite_coordinate")
    if len({point for point in points}) != len(points):
        reasons.append("duplicate_vertex")
    if len(points) >= 3:
        xy = _xy(points)
        if abs(_signed_area(xy)) <= EPSILON:
            reasons.append("degenerate_area")
        elif not _is_concave(xy):
            reasons.append("requires_concave_ngon")
    else:
        reasons.append("degenerate_area")
    # The working object must be a unique scratch copy and carry no state that
    # can make a native edit ambiguous.
    if mesh.users != 1:
        reasons.append("linked_mesh")
    if obj.modifiers:
        reasons.append("modifiers_present")
    if obj.data.shape_keys:
        reasons.append("shape_keys_present")
    if obj.animation_data is not None:
        reasons.append("animation_present")
    if bool(getattr(mesh, "has_custom_normals", False)):
        reasons.append("custom_normals_present")
    if max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)) > MAX_ELEMENTS:
        reasons.append("element_budget")
    if not _snapshot(mesh)["finite"]:
        reasons.append("nonfinite_payload")
    return not reasons, reasons


# ------------------------------ fixture setup ------------------------------
def _make_ngon(name: str, points: list[tuple[float, float, float]]) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(points, [], [tuple(range(len(points)))])
    mesh.update()
    material = bpy.data.materials.new(name + "Material")
    material.diffuse_color = (0.2, 0.45, 0.8, 1.0)
    mesh.materials.append(material)
    mesh.polygons[0].material_index = 0
    uv = mesh.uv_layers.new(name="MESH116UV")
    for loop, vertex in zip(mesh.loops, mesh.vertices):
        uv.data[loop.index].uv = (round(vertex.co.x * 0.25 + 0.5, 6), round(vertex.co.y * 0.25 + 0.5, 6))
    weights = mesh.attributes.new(name="MESH116Weight", type="FLOAT", domain="POINT")
    for index, item in enumerate(weights.data):
        item.value = round(index / max(1, len(mesh.vertices) - 1), 6)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _activate_and_select(obj: bpy.types.Object, selected: bool) -> None:
    for candidate in bpy.context.scene.objects:
        candidate.select_set(False)
        candidate.hide_set(candidate is not obj)
    obj.hide_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for vertex in obj.data.vertices:
        vertex.select = selected
    for edge in obj.data.edges:
        edge.select = selected
    for polygon in obj.data.polygons:
        polygon.select = selected
    obj.data.update()


def _run_case(name: str, points: list[tuple[float, float, float]], *, selected: bool = True, hidden: bool = False) -> dict[str, Any]:
    source = _make_ngon("MESH116Source_" + name, points)
    working = source.copy()
    working.data = source.data.copy()
    working.name = "MESH116Working_" + name
    bpy.context.scene.collection.objects.link(working)
    try:
        _activate_and_select(working, selected)
        if hidden:
            working.data.polygons[0].hide = True
        source_before = _snapshot(source.data)
        before = _snapshot(working.data)
        valid, reasons = _preflight(working, "all" if selected else "empty")
        operator_result: list[str] = []
        error: str | None = None
        invoked = False
        if valid:
            try:
                bpy.ops.object.mode_set(mode="EDIT")
                bpy.ops.mesh.select_mode(type="FACE")
                invoked = True
                operator_result = sorted(str(item) for item in bpy.ops.mesh.vert_connect_concave())
            except Exception as exc:
                error = f"{type(exc).__name__}: {exc}"
            finally:
                if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
                    bpy.ops.object.mode_set(mode="OBJECT")
        after = _snapshot(working.data)
        source_after = _snapshot(source.data)
        counts = {key: int(value) for key, value in after["counts"].items()}
        expected = {"vertices": 5, "edges": 7, "polygons": 3, "loops": 9}
        return {
            "name": name,
            "valid": valid,
            "guardReasons": reasons,
            "operator": "bpy.ops.mesh.vert_connect_concave",
            "operatorInvoked": invoked,
            "operatorResult": operator_result,
            "error": error,
            "before": before,
            "after": after,
            "sourceBefore": source_before,
            "sourceAfter": source_after,
            "sourceUnchanged": source_before["sha256"] == source_after["sha256"],
            "noWrite": before["sha256"] == after["sha256"],
            "changedGeometry": before["payload"]["geometry"] != after["payload"]["geometry"],
            "finite": after["finite"],
            "budgetWithinLimit": max(counts.values()) <= MAX_ELEMENTS,
            "expectedCounts": expected if name == "valid_concave_pentagon" else None,
            "pass": bool(
                (name == "valid_concave_pentagon" and valid and operator_result == ["FINISHED"]
                 and counts == expected and not source_before["sha256"] != source_after["sha256"]
                 and before["payload"]["geometry"] != after["payload"]["geometry"])
                or (name != "valid_concave_pentagon" and not valid and not invoked
                    and before["sha256"] == after["sha256"] and source_before["sha256"] == source_after["sha256"])
            ),
        }
    finally:
        if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        source_mesh = source.data
        working_mesh = working.data
        bpy.data.objects.remove(working, do_unlink=True)
        bpy.data.objects.remove(source, do_unlink=True)
        if working_mesh.users == 0:
            bpy.data.meshes.remove(working_mesh)
        if source_mesh.users == 0:
            bpy.data.meshes.remove(source_mesh)


def main() -> None:
    output_dir = Path(sys.argv[-1]).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    valid = [(-2.0, -1.0, 0.0), (2.0, -1.0, 0.0), (2.0, 1.0, 0.0), (0.0, 0.0, 0.0), (-2.0, 1.0, 0.0)]
    cases = [
        _run_case("valid_concave_pentagon", valid),
        _run_case("convex_pentagon", [(-2.0, -1.0, 0.0), (0.0, -2.0, 0.0), (2.0, -1.0, 0.0), (1.0, 1.0, 0.0), (-1.0, 1.0, 0.0)]),
        _run_case("triangle", [(0.0, 0.0, 0.0), (2.0, 0.0, 0.0), (0.0, 2.0, 0.0)]),
        _run_case("quad", [(-1.0, -1.0, 0.0), (1.0, -1.0, 0.0), (1.0, 1.0, 0.0), (-1.0, 1.0, 0.0)]),
        _run_case("empty_selection", valid, selected=False),
        _run_case("degenerate_duplicate", [(-2.0, -1.0, 0.0), (2.0, -1.0, 0.0), (2.0, 1.0, 0.0), (2.0, 1.0, 0.0), (-2.0, 1.0, 0.0)]),
        _run_case("hidden_face", valid, hidden=True),
    ]
    result = {
        "blender": bpy.app.version_string,
        "background": bool(bpy.app.background),
        "operator": "bpy.ops.mesh.vert_connect_concave",
        "contract": {"inputCounts": [5, 5, 1, 5], "outputCounts": [5, 7, 3, 9]},
        "cases": cases,
        "pass": bool(all(case["pass"] for case in cases)),
    }
    path = output_dir / "native-connect-concave.json"
    path.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not result["pass"]:
        raise RuntimeError("MESH116 native probe invariant failed: " + json.dumps(result, sort_keys=True))
    print("MESH116_NATIVE_CONNECT_CONCAVE_PASS", json.dumps({"blender": result["blender"], "cases": len(cases), "pass": True}, sort_keys=True))


if __name__ == "__main__":
    main()
