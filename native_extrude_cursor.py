"""MESH-115 S0: Blender 4.3.2 native extrude-to-cursor context probe.

This is an evidence leaf, not a production adapter.  It invokes only
``bpy.ops.mesh.dupli_extrude_cursor(rotate_source=False)`` on a disposable
selected-face copy.  A background Blender process has no active VIEW_3D/WINDOW
context at the call site; when a background screen exposes a VIEW_3D area we
record an explicit override separately.  PASS_THROUGH/no-write is retained as
evidence rather than presented as support.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bmesh
import bpy

MAX_ELEMENTS = 30_000


def _float(value: Any) -> float:
    return round(float(value), 9)


def _vector(value: Any) -> list[float]:
    return [_float(component) for component in value]


def _value(value: Any) -> Any:
    """Serialize mesh RNA values without depending on private identifiers."""
    if isinstance(value, (str, int, bool)) or value is None:
        return value
    if isinstance(value, float):
        return _float(value)
    try:
        return _vector(value)
    except (TypeError, ValueError):
        return str(value)


def _geometry(mesh: bpy.types.Mesh) -> dict[str, Any]:
    return {
        "vertices": [
            {
                "co": _vector(vertex.co),
                "select": bool(vertex.select),
                "hide": bool(vertex.hide),
            }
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


def _uvs(mesh: bpy.types.Mesh) -> list[dict[str, Any]]:
    layers: list[dict[str, Any]] = []
    for layer in mesh.uv_layers:
        layers.append({
            "name": layer.name,
            "data": [
                {
                    "uv": _vector(item.uv),
                    "select": bool(item.select),
                    "pin": bool(item.pin_uv),
                }
                for item in layer.data
            ],
        })
    return layers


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


def _snapshot(mesh: bpy.types.Mesh, cursor: bpy.types.SceneCursor) -> dict[str, Any]:
    mesh.update()
    payload: dict[str, Any] = {
        "geometry": _geometry(mesh),
        "uvLayers": _uvs(mesh),
        "attributes": _attributes(mesh),
        "materials": [slot.material.name if slot.material else None for slot in mesh.materials],
        "cursor": {
            "location": _vector(cursor.location),
            "rotationEuler": _vector(cursor.rotation_euler),
            "rotationMode": cursor.rotation_mode,
        },
    }
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "payload": payload,
        "finite": all(
            math.isfinite(float(component))
            for point in payload["geometry"]["vertices"]
            for component in point["co"]
        ) and all(
            math.isfinite(float(component))
            for component in payload["cursor"]["location"]
        ),
        "counts": {
            "vertices": len(mesh.vertices),
            "edges": len(mesh.edges),
            "polygons": len(mesh.polygons),
            "loops": len(mesh.loops),
        },
    }


def _make_cube(name: str) -> bpy.types.Object:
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


def _prepare_working(obj: bpy.types.Object) -> None:
    for candidate in bpy.context.scene.objects:
        candidate.select_set(False)
        candidate.hide_set(candidate is not obj)
    obj.hide_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    bm = bmesh.from_edit_mesh(obj.data)
    for sequence in (bm.verts, bm.edges, bm.faces):
        for element in sequence:
            element.select_set(False)
    # One local face is selected, matching the operator's intended face-mode
    # precondition while keeping the source object entirely untouched.
    bm.faces.ensure_lookup_table()
    bm.faces[0].select_set(True)
    bm.select_flush_mode()
    bm.select_history.clear()
    bm.select_history.add(bm.faces[0])
    bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
    # Normalize the selection into the object mesh before taking the digest;
    # entering edit mode itself can transiently flush all connected elements.
    bpy.ops.object.mode_set(mode="OBJECT")


def _context_evidence() -> dict[str, Any]:
    window = bpy.context.window
    screen = window.screen if window else None
    areas = [] if screen is None else list(screen.areas)
    view_3d = [area for area in areas if area.type == "VIEW_3D"]
    windows = [region for area in view_3d for region in area.regions if region.type == "WINDOW"]
    return {
        "contextArea": bpy.context.area.type if bpy.context.area else None,
        "contextRegion": bpy.context.region.type if bpy.context.region else None,
        "headlessPoll": bool(bpy.ops.mesh.dupli_extrude_cursor.poll()),
        "windowCount": len(bpy.context.window_manager.windows),
        "screenAreaTypes": [area.type for area in areas],
        "view3DAreaCount": len(view_3d),
        "windowRegionCount": len(windows),
        "overrideAvailable": bool(window and view_3d and windows),
    }


def _run() -> dict[str, Any]:
    source = _make_cube("MESH115Source")
    working = source.copy()
    working.data = source.data.copy()
    working.name = "MESH115Working"
    bpy.context.scene.collection.objects.link(working)
    cursor = bpy.context.scene.cursor
    cursor.location = (0.0, 0.0, 1.25)
    cursor.rotation_euler = (0.0, 0.0, 0.0)
    cursor.rotation_mode = "XYZ"
    try:
        _prepare_working(working)
        source_before = _snapshot(source.data, cursor)
        before = _snapshot(working.data, cursor)
        bpy.ops.object.mode_set(mode="EDIT")
        context = _context_evidence()
        result: list[str] = []
        error: str | None = None
        invoked = False
        override = None
        if context["overrideAvailable"]:
            window = bpy.context.window
            area = next(area for area in window.screen.areas if area.type == "VIEW_3D")
            region = next(region for region in area.regions if region.type == "WINDOW")
            override = {"areaType": area.type, "regionType": region.type}
            try:
                with bpy.context.temp_override(window=window, area=area, region=region):
                    override["poll"] = bool(bpy.ops.mesh.dupli_extrude_cursor.poll())
                    # This is intentionally the sole native operation call in
                    # this leaf.  No EXEC_DEFAULT or substitute implementation.
                    invoked = True
                    result = sorted(str(item) for item in bpy.ops.mesh.dupli_extrude_cursor(rotate_source=False))
            except Exception as exc:
                error = f"{type(exc).__name__}: {exc}"
        else:
            error = "blocked: no VIEW_3D/WINDOW override available"
        if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        after = _snapshot(working.data, cursor)
        source_after = _snapshot(source.data, cursor)
        no_write = before["sha256"] == after["sha256"]
        source_unchanged = source_before["sha256"] == source_after["sha256"]
        return {
            "operator": "bpy.ops.mesh.dupli_extrude_cursor",
            "arguments": {"rotate_source": False},
            "blender": bpy.app.version_string,
            "background": bool(bpy.app.background),
            "context": context,
            "override": override,
            "operatorInvoked": invoked,
            "operatorResult": result,
            "error": error,
            "before": before,
            "after": after,
            "sourceBefore": source_before,
            "sourceAfter": source_after,
            "sourceUnchanged": source_unchanged,
            "noWrite": no_write,
            "changedGeometry": before["payload"]["geometry"] != after["payload"]["geometry"],
            "finite": bool(after["finite"]),
            "budgetWithinLimit": max(after["counts"].values()) <= MAX_ELEMENTS,
            # S0 passes only as an auditable context/no-write observation. It is
            # deliberately not a production-support claim.
            "pass": bool(
                context["headlessPoll"] is False
                and source_unchanged
                and no_write
                and after["finite"]
                and max(after["counts"].values()) <= MAX_ELEMENTS
                and (not context["overrideAvailable"] or result == ["PASS_THROUGH"] or error is not None)
            ),
        }
    finally:
        if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        working_mesh = working.data
        source_mesh = source.data
        bpy.data.objects.remove(working, do_unlink=True)
        bpy.data.objects.remove(source, do_unlink=True)
        if working_mesh.users == 0:
            bpy.data.meshes.remove(working_mesh)
        if source_mesh.users == 0:
            bpy.data.meshes.remove(source_mesh)


def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    report = _run()
    report["source"] = "factory-startup background; disposable selected-face copy"
    output = out_dir / "native-extrude-cursor.json"
    output.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH115 S0 invariant failed: " + json.dumps(report, sort_keys=True))
    print("MESH115_NATIVE_EXTRUDE_CURSOR_PASS", json.dumps({
        "blender": report["blender"],
        "headlessPoll": report["context"]["headlessPoll"],
        "operatorResult": report["operatorResult"],
        "operatorInvoked": report["operatorInvoked"],
        "noWrite": report["noWrite"],
        "sourceUnchanged": report["sourceUnchanged"],
    }, sort_keys=True))


if __name__ == "__main__":
    main()
