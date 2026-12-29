"""MESH-114: reproducible Blender 4.3.2 headless operator evidence.

This leaf deliberately does not expose an HTTP/API/UI route.  It records what
Blender actually does in the cloud's ``--background`` context when these
operator calls are made with a valid edit-mode selection.  A ``FINISHED`` return
is not treated as a successful modeling write: the probe compares geometry and
mesh-authored flags before/after and fails if any supposedly no-op case starts
writing.  The evidence is intended to prevent a future CORE adapter from
claiming support based only on an operator return token.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any, Callable

import bmesh
import bpy

MAX_ELEMENTS = 30_000


def _stable(value: Any) -> Any:
    if isinstance(value, tuple):
        return [_stable(item) for item in value]
    if isinstance(value, list):
        return [_stable(item) for item in value]
    if isinstance(value, dict):
        return {str(key): _stable(item) for key, item in sorted(value.items())}
    return value


def _geometry(mesh: bpy.types.Mesh) -> dict[str, Any]:
    return {
        "vertices": [
            [round(float(coordinate), 9) for coordinate in vertex.co]
            for vertex in mesh.vertices
        ],
        "edges": [list(map(int, edge.vertices)) for edge in mesh.edges],
        "faces": [list(map(int, polygon.vertices)) for polygon in mesh.polygons],
    }


def _authored(mesh: bpy.types.Mesh) -> dict[str, Any]:
    # Do not include Blender's built-in edit-mode selection/connectivity
    # attributes here.  4.3.2 materializes those layers on the first operator
    # call even when the operation writes no authored mesh state.
    return {
        "edgeSeam": [bool(edge.use_seam) for edge in mesh.edges],
        "edgeSharp": [bool(edge.use_edge_sharp) for edge in mesh.edges],
        "faceSmooth": [bool(polygon.use_smooth) for polygon in mesh.polygons],
        "materialIndices": [int(polygon.material_index) for polygon in mesh.polygons],
    }


def _selection(mesh: bpy.types.Mesh) -> dict[str, list[int]]:
    return {
        "vertices": [vertex.index for vertex in mesh.vertices if vertex.select],
        "edges": [edge.index for edge in mesh.edges if edge.select],
        "faces": [polygon.index for polygon in mesh.polygons if polygon.select],
    }


def _digest(mesh: bpy.types.Mesh) -> dict[str, Any]:
    mesh.update()
    geometry = _geometry(mesh)
    authored = _authored(mesh)
    selection = _selection(mesh)
    payload = {"geometry": geometry, "authored": authored, "selection": selection}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return {
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "geometry": geometry,
        "authored": authored,
        "selection": selection,
        "finite": all(
            math.isfinite(float(value))
            for point in geometry["vertices"]
            for value in point
        ),
        "counts": [
            len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)
        ],
    }


def _geometry_changed(before: dict[str, Any], after: dict[str, Any]) -> bool:
    return before["geometry"] != after["geometry"]


def _authored_changed(before: dict[str, Any], after: dict[str, Any]) -> bool:
    return before["authored"] != after["authored"]


def _selection_changed(before: dict[str, Any], after: dict[str, Any]) -> bool:
    return before["selection"] != after["selection"]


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


def _activate(obj: bpy.types.Object) -> None:
    if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for candidate in bpy.context.scene.objects:
        candidate.select_set(False)
        candidate.hide_set(candidate is not obj)
    obj.hide_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def _select_none(obj: bpy.types.Object, mode: str) -> None:
    _activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type=mode)
    bm = bmesh.from_edit_mesh(obj.data)
    for sequence in (bm.verts, bm.edges, bm.faces):
        for element in sequence:
            element.select_set(False)
    bm.select_flush_mode()
    bm.select_history.clear()
    bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)


def _invoke(name: str) -> set[str]:
    if name == "extrude_region":
        return bpy.ops.mesh.extrude_region("EXEC_DEFAULT")
    if name == "extrude_region_move":
        return bpy.ops.mesh.extrude_region_move(
            "EXEC_DEFAULT",
            MESH_OT_extrude_region={
                "use_normal_flip": False,
                "use_dissolve_ortho_edges": False,
                "mirror": False,
            },
            TRANSFORM_OT_translate={
                "value": (0.0, 0.0, 0.25),
                "orient_type": "GLOBAL",
                "constraint_axis": (False, False, False),
                "mirror": False,
                "use_proportional_edit": False,
                "snap": False,
                "use_automerge_and_split": False,
            },
        )
    if name == "quads_convert_to_tris":
        return bpy.ops.mesh.quads_convert_to_tris(
            "EXEC_DEFAULT", quad_method="BEAUTY", ngon_method="BEAUTY"
        )
    if name == "subdivide":
        return bpy.ops.mesh.subdivide(
            "EXEC_DEFAULT", number_cuts=1, smoothness=0.0, fractal=0.0
        )
    if name == "bevel":
        return bpy.ops.mesh.bevel(
            "EXEC_DEFAULT",
            offset=0.2,
            offset_type="OFFSET",
            segments=1,
            affect="EDGES",
            clamp_overlap=True,
        )
    if name == "edge_crease":
        # Blender 4.3.2 does not register this under bpy.ops.mesh.  Keep this
        # direct call so the resulting AttributeError is part of the contract.
        return bpy.ops.mesh.edge_crease("EXEC_DEFAULT", value=0.5)
    if name == "mark_seam":
        return bpy.ops.mesh.mark_seam("EXEC_DEFAULT", clear=False)
    if name == "mark_sharp":
        return bpy.ops.mesh.mark_sharp("EXEC_DEFAULT", clear=False)
    raise ValueError(f"unknown MESH-114 case: {name}")


def _run_case(name: str, mode: str) -> dict[str, Any]:
    source = _make_cube("MESH114Source_" + name)
    working = source.copy()
    working.data = source.data.copy()
    working.name = "MESH114Working_" + name
    bpy.context.scene.collection.objects.link(working)
    try:
        _select_none(working, mode)
        source_before = _digest(source.data)
        before = _digest(working.data)
        result: list[str] = []
        error: str | None = None
        try:
            result = sorted(str(item) for item in _invoke(name))
        except Exception as exc:  # expected for edge_crease on Blender 4.3.2
            error = f"{type(exc).__name__}: {exc}"
        finally:
            if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
                bpy.ops.object.mode_set(mode="OBJECT")
        after = _digest(working.data)
        source_after = _digest(source.data)
        available = error is None
        unavailable_expected = name == "edge_crease"
        no_write = not _geometry_changed(before, after) and not _authored_changed(before, after)
        expected_result = ["CANCELLED"] if name == "bevel" else ["FINISHED"]
        passed = bool(
            (not unavailable_expected and available and result == expected_result and no_write)
            or (
                unavailable_expected
                and not available
                and error is not None
                and "could not be found" in error
                and no_write
            )
        )
        return {
            "operator": "bpy.ops.mesh." + name,
            "mode": mode,
            "available": available,
            "operatorResult": result,
            "error": error,
            "before": before,
            "after": after,
            "sourceUnchanged": source_before == source_after,
            "changedGeometry": _geometry_changed(before, after),
            "changedAuthored": _authored_changed(before, after),
            "changedSelection": _selection_changed(before, after),
            "finite": bool(after["finite"]),
            "budgetWithinLimit": max(after["counts"][:3]) <= MAX_ELEMENTS,
            "noWrite": no_write,
            "pass": passed,
        }
    finally:
        if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        # Keep the mesh datablock handles before removing their owner objects;
        # reading ``working.data`` after object removal raises StructRNA
        # ReferenceError in Blender 4.3.2.
        working_mesh = working.data
        source_mesh = source.data
        bpy.data.objects.remove(working, do_unlink=True)
        if working_mesh.users == 0:
            bpy.data.meshes.remove(working_mesh)
        bpy.data.objects.remove(source, do_unlink=True)
        if source_mesh.users == 0:
            bpy.data.meshes.remove(source_mesh)


def main() -> None:
    out_dir = Path(sys.argv[-1]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cases = (
        ("extrude_region", "FACE"),
        ("extrude_region_move", "FACE"),
        ("quads_convert_to_tris", "FACE"),
        ("subdivide", "FACE"),
        ("bevel", "EDGE"),
        ("edge_crease", "EDGE"),
        ("mark_seam", "EDGE"),
        ("mark_sharp", "EDGE"),
    )
    records = [_run_case(name, mode) for name, mode in cases]
    report = {
        "blender": bpy.app.version_string,
        "background": bool(bpy.app.background),
        "context": "factory-startup background EXEC_DEFAULT",
        "cases": records,
        "pass": all(record["pass"] and record["sourceUnchanged"] and record["finite"]
                     and record["budgetWithinLimit"] for record in records),
    }
    output = out_dir / "native-headless-noop.json"
    output.write_text(json.dumps(_stable(report), indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if not report["pass"]:
        raise RuntimeError("MESH114 evidence invariant failed: " + json.dumps(report, sort_keys=True))
    print("MESH114_HEADLESS_NATIVE_PASS", json.dumps({
        "blender": report["blender"],
        "background": report["background"],
        "cases": [
            {
                "operator": item["operator"],
                "available": item["available"],
                "operatorResult": item["operatorResult"],
                "error": item["error"],
                "changedGeometry": item["changedGeometry"],
                "changedAuthored": item["changedAuthored"],
                "noWrite": item["noWrite"],
            }
            for item in records
        ],
    }, sort_keys=True))


if __name__ == "__main__":
    main()
