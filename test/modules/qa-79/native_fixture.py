"""QA-79: native Skin CustomData Add -> Edge Ring -> Skin Clear chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH141 = ROOT / "server/modules/mesh-141/native_edge_ring.py"
MESH159 = ROOT / "server/modules/mesh-159/native_skin_customdata_clear.py"
MESH158 = ROOT / "server/modules/mesh-158/native_skin_customdata.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA79 Skin Edge Ring Target"
UNRELATED = "QA79 Unrelated Object"
RING_DATA = {"ids": [6]}
SKIN_DATA = {"vertex_ids": [0, 1, 2]}


def _load(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _key(values):
    return tuple(round(float(value), 8) for value in values)


def _coords(mesh):
    return [_key(vertex.co) for vertex in mesh.vertices]


def _edge_key(edge, coords):
    return tuple(sorted((coords[int(edge.vertices[0])],
                         coords[int(edge.vertices[1])])))


def _face_key(polygon, coords):
    return tuple(sorted(coords[int(index)] for index in polygon.vertices))


def _uv_state(mesh, coords):
    records = {layer.name: [] for layer in mesh.uv_layers}
    for polygon in mesh.polygons:
        face_key = _face_key(polygon, coords)
        for layer in mesh.uv_layers:
            corners = tuple(sorted(
                (coords[int(mesh.loops[loop_index].vertex_index)],
                 _key(layer.data[loop_index].uv))
                for loop_index in polygon.loop_indices
            ))
            records[layer.name].append((face_key, corners))
    return {name: tuple(sorted(values)) for name, values in records.items()}


def _material_state(mesh, coords):
    return tuple(sorted(
        (_face_key(polygon, coords), int(polygon.material_index))
        for polygon in mesh.polygons
    ))


def _selection_by_coord(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.select)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.select)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.select)),
    }


def _hidden_by_coord(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.hide)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.hide)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.hide)),
    }


def _seams(mesh, coords):
    return tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges
                        if edge.use_seam))


def _skin_state(mesh, coords):
    if len(mesh.skin_vertices) == 0:
        return ()
    return tuple(sorted(
        (coords[index], _key(item.radius), bool(item.use_root),
         bool(item.use_loose))
        for index, item in enumerate(mesh.skin_vertices[0].data)
    ))


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons),
                   len(mesh.loops)],
        "vertex_set": tuple(sorted(coords)),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(polygon, coords)
                               for polygon in mesh.polygons)),
        "uv_names": tuple(layer.name for layer in mesh.uv_layers),
        "uv_active": int(mesh.uv_layers.active_index),
        "uv": _uv_state(mesh, coords),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _material_state(mesh, coords),
        "seams": _seams(mesh, coords),
        "skin": _skin_state(mesh, coords),
    }


def _full(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "structural": _structural(obj),
        "selection": _selection_by_coord(mesh, coords),
        "hidden": _hidden_by_coord(mesh, coords),
        "custom_normals": bool(mesh.has_custom_normals),
    }


def _open(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    return bpy.data.objects[TARGET], bpy.data.objects[UNRELATED]


def _make_fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=4, y_subdivisions=4, size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA79_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA79_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        x = float(vertex.co.x)
        y = float(vertex.co.y)
        z = float(vertex.co.z)
        main_uv.data[loop_index].uv = (x / 2.0 + 0.5, y / 2.0 + 0.5)
        alt_uv.data[loop_index].uv = (y / 4.0 + 0.25, z / 4.0 + 0.25)
    group = target.vertex_groups.new(name="QA79_Group")
    group.add([0, 1, 2], 1.0, "REPLACE")
    mesh.materials.append(bpy.data.materials.new("QA79 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA79 Material B"))
    for polygon in mesh.polygons:
        polygon.material_index = polygon.index % 2
        polygon.select = False
        polygon.hide = False
    for edge in mesh.edges:
        edge.select = False
        edge.hide = False
    for vertex in mesh.vertices:
        vertex.select = False
        vertex.hide = False
    mesh.edges[8].use_seam = True

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata(
        [(5.0, 5.0, 0.0), (6.0, 5.0, 0.0), (5.0, 6.0, 0.0)],
        [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(
        bpy.data.materials.new("QA79 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)

def create(path):
    _make_fixture(path)
    print("QA79_FIXTURE_CREATED", json.dumps({
        "before_counts": [25, 40, 16, 64], "edge_ring": RING_DATA,
        "skin_add": SKIN_DATA, "target": TARGET, "unrelated": UNRELATED,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def _native_select_faces(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.faces[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_select_vertices(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (True, False, False)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.verts[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh, destructive=False)


def _native_edge_ring(target):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bm = bmesh.from_edit_mesh(target.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    edge = bm.edges[RING_DATA["ids"][0]]
    edge.select_set(True)
    bm.select_history.clear()
    bm.select_history.add(edge)
    bmesh.update_edit_mesh(target.data, destructive=False)
    assert "FINISHED" in bpy.ops.mesh.loop_multi_select(ring=True)
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def _native_skin_add(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_add("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def _native_skin_clear(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_clear("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_other = _full(unrelated)
    m158 = _load(MESH158, "qa79_m158_chain")
    m141 = _load(MESH141, "qa79_m141_chain")
    m159 = _load(MESH159, "qa79_m159_chain")
    m158.apply_skin_customdata(target, SKIN_DATA, editable=lambda _: True,
                               selectable=True)
    seeded = _full(target)
    assert len(seeded["structural"]["skin"]) == 25
    ring_result = m141.apply_edge_ring(
        target, RING_DATA, editable=lambda _: True, selectable=True)
    middle = _full(target)
    assert (ring_result["counts"] == [25, 40, 16, 64]
            and len(ring_result["selected"]["e"]) > 1
            and middle["structural"]["counts"] == [25, 40, 16, 64])
    assert len(middle["structural"]["skin"]) == 25
    assert (middle["structural"]["materials"]
            == seeded["structural"]["materials"]
            and not middle["custom_normals"]
            and _full(unrelated) == before_other)
    middle_path = str(output) + ".middle.blend"
    bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True)
    cleared = m159.apply_skin_customdata_clear(
        target, SKIN_DATA, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert (cleared["after_skin_layers"] == 0
            and after["structural"]["counts"] == [25, 40, 16, 64]
            and len(after["structural"]["skin"]) == 0
            and _full(unrelated) == before_other)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA79_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_ring_counts": middle["structural"]["counts"],
        "after_clear_counts": after["structural"]["counts"],
        "skin_rows": "25->25->0", "ring_selected": ring_result["selected"],
        "middle_vertex_selection": list(middle["selection"]["v"]),
        "middle_saved": True, "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_other = _full(unrelated)
    _native_skin_add(target)
    _native_edge_ring(target)
    middle = _full(target)
    assert (middle["structural"]["counts"] == [25, 40, 16, 64]
            and len(middle["structural"]["skin"]) == 25
            and len(middle["selection"]["e"]) > 1
            and _full(unrelated) == before_other)
    middle_path = str(output) + ".middle.blend"
    bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True)
    _native_skin_clear(target)
    after = _full(target)
    assert (after["structural"]["counts"] == [25, 40, 16, 64]
            and len(after["structural"]["skin"]) == 0
            and _full(unrelated) == before_other)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA79_ORACLE_PASS", json.dumps({
        "after_ring_counts": middle["structural"]["counts"],
        "after_clear_counts": after["structural"]["counts"],
        "skin_rows": "25->25->0", "middle_saved": True,
        "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def compare(chain_path, oracle_path, chain_middle, oracle_middle):
    ct, co = _open(chain_path)
    cs = _full(ct)
    cother = _full(co)
    ot, oo = _open(oracle_path)
    os = _full(ot)
    oother = _full(oo)
    cm, _ = _open(chain_middle)
    cms = _full(cm)
    om, _ = _open(oracle_middle)
    oms = _full(om)

    def no_selection(state):
        copy = dict(state)
        copy["selection"] = None
        return copy

    assert (no_selection(cs) == no_selection(os)
            and cother == oother
            and no_selection(cms) == no_selection(oms))
    assert len(cms["selection"]["e"]) > 1
    assert len(oms["selection"]["e"]) > 1
    print("QA79_ORACLE_COMPARE_PASS", json.dumps({
        "final_counts": cs["structural"]["counts"],
        "middle_counts": cms["structural"]["counts"],
        "adapter_ring_edges": len(cms["selection"]["e"]),
        "native_ring_edges": len(oms["selection"]["e"]),
        "final_skin_rows": len(cs["structural"]["skin"]),
        "middle_skin_rows": len(cms["structural"]["skin"]),
        "identity_comparison": (
            "coordinate-key topology/UV/material/skin/seam/hidden plus "
            "independent nontrivial ring selection; native selection side "
            "effects vary by context"),
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    m158 = _load(MESH158, "qa79_m158_stale")
    m141 = _load(MESH141, "qa79_m141_stale")
    m159 = _load(MESH159, "qa79_m159_stale")
    frozen = _full(target)
    for data in ({"vertex_ids": [999]}, {"vertex_ids": [0, 0]}):
        try:
            m158.apply_skin_customdata(target, data, editable=lambda _: True,
                                       selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid Skin Add IDs accepted")
        assert _full(target) == frozen
    m158.apply_skin_customdata(target, SKIN_DATA, editable=lambda _: True,
                               selectable=True)
    seeded = _full(target)
    for data in ({"ids": [999]}, {"ids": [0, 0]}):
        try:
            m141.apply_edge_ring(target, data, editable=lambda _: True,
                                 selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid Edge Ring IDs accepted")
        assert _full(target) == seeded
    m141.apply_edge_ring(target, RING_DATA, editable=lambda _: True,
                         selectable=True)
    middle = _full(target)
    for data in ({"vertex_ids": [999]}, {"vertex_ids": [0, 0]}):
        try:
            m159.apply_skin_customdata_clear(
                target, data, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid Skin Clear IDs accepted")
        assert _full(target) == middle
    m159.apply_skin_customdata_clear(target, SKIN_DATA,
                                     editable=lambda _: True, selectable=True)
    assert len(target.data.skin_vertices) == 0
    print("QA79_INVALID_PASS", json.dumps({
        "invalid_add_ids_zero_write": True,
        "invalid_ring_ids_zero_write": True,
        "invalid_clear_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path, middle_path):
    target, unrelated = _open(path)
    state = _full(target)
    counts = _structural(unrelated)["counts"]
    mid, _ = _open(middle_path)
    middle = _full(mid)
    assert (state["structural"]["counts"] == [25, 40, 16, 64]
            and len(state["structural"]["skin"]) == 0
            and middle["structural"]["counts"] == [25, 40, 16, 64]
            and len(middle["structural"]["skin"]) == 25)
    print("QA79_REOPEN_PASS", json.dumps({
        "final_counts": state["structural"]["counts"],
        "middle_counts": middle["structural"]["counts"],
        "final_skin_rows": 0, "middle_skin_rows": 25,
        "unrelated_counts": counts, "dot_id": DOT_ID,
    }, ensure_ascii=False))

args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create": create(args[1])
elif args[0] == "chain": chain(args[1], args[2])
elif args[0] == "oracle": oracle(args[1], args[2])
elif args[0] == "compare": compare(args[1], args[2], args[3], args[4])
elif args[0] == "stale": stale(args[1])
elif args[0] == "inspect": inspect(args[1], args[2])
else: raise SystemExit(f"unknown action: {args[0]}")
