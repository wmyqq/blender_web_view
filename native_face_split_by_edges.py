"""MESH-117 S0 native Blender ``face_split_by_edges`` leaf probe.

This is a disposable, leaf-only probe.  It exercises Blender's native face
split operator on a local copy, and never calls a UI/API fallback.  The probe
records a full geometry/state digest so a successful native edit and every
rejected preflight are auditable as topology changes or zero-write cases.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
import bmesh

MAX_ELEMENTS = 30_000
EPSILON = 1.0e-9


def _round(value: Any) -> Any:
    if isinstance(value, bool) or isinstance(value, int):
        return value
    if isinstance(value, float):
        return round(value, 9)
    return value


def _value(value: Any) -> Any:
    if value is None or isinstance(value, (str, int, bool, float)):
        return _round(value)
    try:
        return [round(float(component), 9) for component in value]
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


def _attributes(mesh: bpy.types.Mesh) -> list[dict[str, Any]]:
    result = []
    for attribute in mesh.attributes:
        values = []
        for item in attribute.data:
            for field in ("value", "vector", "color", "quaternion"):
                if hasattr(item, field):
                    values.append(_value(getattr(item, field)))
                    break
            else:
                values.append(str(item))
        result.append({"name": attribute.name, "domain": attribute.domain,
                       "dataType": attribute.data_type, "values": values})
    return result


def _materials(mesh: bpy.types.Mesh) -> list[dict[str, Any] | None]:
    result = []
    for material in mesh.materials:
        result.append(None if material is None else {
            "name": material.name,
            "diffuseColor": _value(material.diffuse_color),
        })
    return result


def _snapshot(mesh: bpy.types.Mesh) -> dict[str, Any]:
    mesh.update()
    geometry = {
        "vertices": [{"co": _value(vertex.co), "select": bool(vertex.select),
                      "hide": bool(vertex.hide)} for vertex in mesh.vertices],
        "edges": [{"vertices": list(map(int, edge.vertices)),
                   "select": bool(edge.select), "hide": bool(edge.hide),
                   "seam": bool(edge.use_seam), "sharp": bool(edge.use_edge_sharp)}
                  for edge in mesh.edges],
        "polygons": [{"vertices": list(map(int, polygon.vertices)),
                      "select": bool(polygon.select), "hide": bool(polygon.hide),
                      "smooth": bool(polygon.use_smooth),
                      "materialIndex": int(polygon.material_index)}
                     for polygon in mesh.polygons],
        "loops": [{"vertex": int(loop.vertex_index), "edge": int(loop.edge_index)}
                  for loop in mesh.loops],
    }
    uv_layers = [{"name": layer.name, "data": [
        {"uv": _value(item.uv), "select": bool(item.select), "pin": bool(item.pin_uv)}
        for item in layer.data]} for layer in mesh.uv_layers]
    payload = {"geometry": geometry, "uvLayers": uv_layers,
               "materials": _materials(mesh), "attributes": _attributes(mesh)}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return {"sha256": hashlib.sha256(encoded).hexdigest(), "payload": payload,
            "counts": {"vertices": len(mesh.vertices), "edges": len(mesh.edges),
                       "polygons": len(mesh.polygons), "loops": len(mesh.loops)},
            "finite": _finite(payload)}


def _content_digest(snapshot: dict[str, Any]) -> str:
    """Digest geometry/state excluding selection flags flushed by mode changes."""
    payload = json.loads(json.dumps(snapshot["payload"]))
    for group in ("vertices", "edges", "polygons"):
        for item in payload["geometry"][group]:
            item.pop("select", None)
    for layer in payload["uvLayers"]:
        for item in layer["data"]:
            item.pop("select", None)
    payload["attributes"] = [
        attribute for attribute in payload["attributes"]
        if not attribute["name"].startswith(".select_")
    ]
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def _preflight(obj: bpy.types.Object) -> tuple[bool, list[str]]:
    reasons: list[str] = []
    mesh = obj.data
    if obj.type != "MESH":
        reasons.append("requires_mesh")
    if obj.mode != "EDIT":
        reasons.append("requires_edit_mode")
    if bpy.context.tool_settings.mesh_select_mode[:] != (False, False, True):
        reasons.append("requires_face_mode")
    if mesh.users != 1:
        reasons.append("linked_mesh")
    if len(mesh.vertices) + len(mesh.edges) + len(mesh.polygons) > MAX_ELEMENTS:
        reasons.append("budget_exceeded")
    if any(vertex.hide for vertex in mesh.vertices) or any(edge.hide for edge in mesh.edges) or any(face.hide for face in mesh.polygons):
        reasons.append("hidden_geometry")
    if not mesh.polygons:
        reasons.append("requires_face")
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    selected_faces = [face for face in bm.faces if face.select]
    if len(selected_faces) != 1:
        reasons.append("requires_one_selected_face")
    selected_edges = [edge for edge in bm.edges if edge.select]
    # Face mode selects a face's boundary edges too.  The operator's candidate
    # is the additionally selected loose/internal edge, not those boundaries.
    candidates = [edge for edge in selected_edges if not any(edge in face.edges for face in bm.faces)]
    if not candidates:
        reasons.append("requires_selected_internal_edge")
    if any(len(edge.link_faces) > 2 for edge in candidates):
        reasons.append("nonmanifold_edge")
    if len(candidates) > 1:
        reasons.append("requires_one_selected_internal_edge")
    if candidates and selected_faces:
        edge = candidates[0]
        face = selected_faces[0]
        if not set(edge.verts).issubset(set(face.verts)):
            reasons.append("nonintersecting_edge")
    if any(not math.isfinite(float(value)) for vertex in mesh.vertices for value in vertex.co):
        reasons.append("nonfinite_coordinate")
    if len({tuple(round(float(value), 9) for value in vertex.co) for vertex in mesh.vertices}) != len(mesh.vertices):
        reasons.append("duplicate_vertex")
    if any(len(set(face.vertices)) < 3 for face in mesh.polygons):
        reasons.append("degenerate_face")
    if obj.modifiers:
        reasons.append("modifiers_present")
    if mesh.shape_keys:
        reasons.append("shape_keys_present")
    if obj.animation_data is not None:
        reasons.append("animation_present")
    if bool(getattr(mesh, "has_custom_normals", False)):
        reasons.append("custom_normals_present")
    return not reasons, reasons


def _make_fixture(name: str, points: list[tuple[float, float, float]], diagonal: tuple[int, int] | None,
                  *, hide_face: bool = False, empty_selection: bool = False,
                  linked: bool = False, duplicate: bool = False) -> tuple[bpy.types.Object, bpy.types.Object]:
    points = list(points)
    if duplicate and len(points) >= 4:
        points[-1] = points[-2]
    mesh = bpy.data.meshes.new(f"MESH117Source_{name}")
    mesh.from_pydata(points, [], [tuple(range(len(points)))])
    mesh.update()
    material = bpy.data.materials.new(f"MESH117Source_{name}Material")
    material.diffuse_color = (0.2, 0.6, 0.9, 1.0)
    mesh.materials.append(material)
    uv = mesh.uv_layers.new(name="MESH117UV")
    for loop in mesh.loops:
        point = points[loop.vertex_index]
        uv.data[loop.index].uv = (float(point[0]), float(point[1]))
    weights = mesh.attributes.new(name="MESH117Weight", type="FLOAT", domain="POINT")
    for index, item in enumerate(weights.data):
        item.value = (index + 1) / max(1, len(points))
    source = bpy.data.objects.new(f"MESH117Source_{name}", mesh)
    bpy.context.collection.objects.link(source)
    bpy.context.view_layer.objects.active = source
    source.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.mesh.select_mode(type="EDGE")
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    if diagonal is not None:
        edge = bm.edges.new((bm.verts[diagonal[0]], bm.verts[diagonal[1]]))
        edge.select = True
    bm.faces[0].select = not empty_selection
    if not empty_selection:
        bm.verts.ensure_lookup_table()
        for vertex in bm.verts:
            vertex.select = True
    if hide_face:
        bm.faces[0].hide = True
    bmesh.update_edit_mesh(mesh)
    bpy.ops.object.mode_set(mode="OBJECT")
    working = source.copy()
    working.data = mesh.copy()
    working.name = f"MESH117Working_{name}"
    bpy.context.collection.objects.link(working)
    if linked:
        # A second object shares only the working mesh, making this a safe
        # linked-mesh rejection while leaving the source digest untouched.
        alias = source.copy()
        alias.data = working.data
        alias.name = f"MESH117Alias_{name}"
        bpy.context.collection.objects.link(alias)
    # Copy mesh selection state into the working data, then activate it.
    bpy.ops.object.select_all(action="DESELECT")
    working.select_set(True)
    bpy.context.view_layer.objects.active = working
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    return source, working


def _run_case(name: str, points: list[tuple[float, float, float]], diagonal: tuple[int, int] | None,
              **options: Any) -> dict[str, Any]:
    source, working = _make_fixture(name, points, diagonal, **options)
    # Stable baseline in Object mode; preflight itself still runs in Edit mode.
    bpy.ops.object.mode_set(mode="OBJECT")
    before = _snapshot(working.data)
    source_before = _snapshot(source.data)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    # Restore the explicit internal edge after Blender's mode transition, which
    # otherwise deselects loose edges while entering Face mode.
    if diagonal := options.get("diagonal", diagonal):
        bm = bmesh.from_edit_mesh(working.data)
        bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        target = tuple(sorted(map(int, diagonal)))
        for edge in bm.edges:
            if tuple(sorted(int(vertex.index) for vertex in edge.verts)) == target:
                edge.select = True
        if not options.get("empty_selection", False):
            bm.faces[0].select = True
        bmesh.update_edit_mesh(working.data)
    valid, reasons = _preflight(working)
    invoked = False
    result: list[str] = []
    error = None
    if valid:
        invoked = True
        try:
            result = sorted(str(item) for item in bpy.ops.mesh.face_split_by_edges())
        except Exception as exc:  # pragma: no cover - reported for audit
            error = f"{type(exc).__name__}: {exc}"
    # Object mode flushes native topology and gives a stable state digest.
    bpy.ops.object.mode_set(mode="OBJECT")
    after = _snapshot(working.data)
    source_after = _snapshot(source.data)
    changed = _content_digest(before) != _content_digest(after)
    no_write = not changed
    pass_case = (valid and invoked and error is None and result == ["FINISHED"] and changed) or ((not valid) and not invoked and error is None and no_write)
    report = {"name": name, "valid": valid, "guardReasons": reasons,
              "operator": "bpy.ops.mesh.face_split_by_edges",
              "operatorInvoked": invoked, "operatorResult": result, "error": error,
              "before": before, "after": after, "sourceBefore": source_before,
              "sourceAfter": source_after, "sourceUnchanged": source_before["sha256"] == source_after["sha256"],
              "noWrite": no_write, "changedGeometry": changed,
              "finite": bool(before["finite"] and after["finite"] and source_before["finite"] and source_after["finite"]),
              "pass": pass_case}
    # Remove only this fixture after all digest evidence is captured.
    for obj in list(bpy.data.objects):
        if obj.name.startswith("MESH117Alias_") and obj.name.endswith(name):
            bpy.data.objects.remove(obj, do_unlink=True)
    for obj in (working, source):
        bpy.data.objects.remove(obj, do_unlink=True)
    return report


def main() -> None:
    output_dir = Path(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else Path("/tmp/mesh117")
    output_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    concave = [(-2.0, -1.0, 0.0), (2.0, -1.0, 0.0), (2.0, 1.0, 0.0), (0.0, 0.0, 0.0), (-2.0, 1.0, 0.0)]
    quad = [(-1.0, -1.0, 0.0), (1.0, -1.0, 0.0), (1.0, 1.0, 0.0), (-1.0, 1.0, 0.0)]
    cases = [
        _run_case("valid_quad", quad, (0, 2)),
        _run_case("valid_concave_ngon", concave, (0, 2)),
        _run_case("empty_selection", quad, (0, 2), empty_selection=True),
        _run_case("hidden_face", quad, (0, 2), hide_face=True),
        _run_case("degenerate_duplicate", quad, (0, 2), duplicate=True),
        _run_case("nonintersecting_edge", quad, None),
        _run_case("linked_mesh", quad, (0, 2), linked=True),
    ]
    report = {"blender": bpy.app.version_string, "background": bpy.app.background,
              "operator": "bpy.ops.mesh.face_split_by_edges",
              "contract": {"validQuadInputCounts": [4, 5, 1, 4], "validQuadOutputCounts": [4, 5, 2, 6],
                           "validConcaveInputCounts": [5, 6, 1, 5], "validConcaveOutputCounts": [5, 6, 2, 7]},
              "cases": cases, "pass": all(case["pass"] and case["sourceUnchanged"] and case["finite"] for case in cases)}
    (output_dir / "native-face-split-by-edges.json").write_text(json.dumps(report, indent=2, sort_keys=True), encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH117 native probe invariant failed")
    print("MESH117_NATIVE_FACE_SPLIT_BY_EDGES_PASS")


if __name__ == "__main__":
    main()
