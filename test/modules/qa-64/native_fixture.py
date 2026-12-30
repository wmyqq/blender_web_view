"""QA-64: native Skin Add -> Subdivide Edge Ring -> UVs Reverse -> Clear chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bpy
import bmesh

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH156 = ROOT / "server/modules/mesh-156/native_subdivide_edgering.py"
MESH153 = ROOT / "server/modules/mesh-153/native_uvs_reverse.py"
MESH159 = ROOT / "server/modules/mesh-159/native_skin_customdata_clear.py"
MESH158 = ROOT / "server/modules/mesh-158/native_skin_customdata.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA64 Skin Subdivide Clear Target"
UNRELATED = "QA64 Unrelated Object"
SUBDIVIDE_DATA = {"edge_ids": [0], "number_cuts": 1, "interpolation": "PATH", "smoothness": 0.0, "profile_shape_factor": 0.0, "profile_shape": "SMOOTH"}
REVERSE_DATA = {"face_ids": [0, 2]}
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
    bpy.ops.mesh.primitive_cube_add(size=2.0)
    target = bpy.context.object
    target.name = TARGET
    mesh = target.data
    mesh.name = TARGET + " Mesh"
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    main_uv = mesh.uv_layers.new(name="QA64_UV_Main")
    alt_uv = mesh.uv_layers.new(name="QA64_UV_Alt")
    mesh.uv_layers.active_index = 0
    for loop_index, loop in enumerate(mesh.loops):
        vertex = mesh.vertices[loop.vertex_index]
        x = float(vertex.co.x)
        y = float(vertex.co.y)
        z = float(vertex.co.z)
        main_uv.data[loop_index].uv = (x / 2.0 + 0.5, y / 2.0 + 0.5)
        alt_uv.data[loop_index].uv = (y / 4.0 + 0.25, z / 4.0 + 0.25)
    mesh.materials.append(bpy.data.materials.new("QA64 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA64 Material B"))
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
        bpy.data.materials.new("QA64 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def create(path):
    _make_fixture(path)
    print("QA64_FIXTURE_CREATED", json.dumps({
        "before_counts": [8, 12, 6, 24], "subdivide_edgering": SUBDIVIDE_DATA,
        "skin_add": SKIN_DATA, "target": TARGET, "unrelated": UNRELATED,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def _native_select_edges(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in ids:
        bm.edges[index].select_set(True)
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


def _native_skin_clear(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_clear("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def _native_subdivide_edgering(target):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    bm = bmesh.from_edit_mesh(target.data)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    seed = bm.edges[SUBDIVIDE_DATA["edge_ids"][0]]; seed.select_set(True); bm.select_history.clear(); bm.select_history.add(seed)
    bmesh.update_edit_mesh(target.data, destructive=False)
    assert "FINISHED" in bpy.ops.mesh.loop_multi_select(ring=True)
    assert "FINISHED" in bpy.ops.mesh.subdivide_edgering(number_cuts=SUBDIVIDE_DATA["number_cuts"], interpolation=SUBDIVIDE_DATA["interpolation"], smoothness=SUBDIVIDE_DATA["smoothness"], profile_shape_factor=SUBDIVIDE_DATA["profile_shape_factor"], profile_shape=SUBDIVIDE_DATA["profile_shape"])
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def _native_uv_reverse(target):
    _native_select_faces(target.data, REVERSE_DATA["face_ids"])
    assert "FINISHED" in bpy.ops.mesh.uvs_reverse()
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def _native_select_faces(mesh, ids):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for group in (bm.verts, bm.edges, bm.faces):
        for item in group: item.select_set(False)
    for index in ids: bm.faces[index].select_set(True)
    bm.select_flush_mode(); bmesh.update_edit_mesh(mesh, destructive=False)


def _native_skin_add(target):
    _native_select_vertices(target.data, SKIN_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_add("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def chain(path, output):
    target, unrelated = _open(path); before = _full(target); before_other = _full(unrelated)
    m158 = _load(MESH158, "qa64_m158_chain"); m156 = _load(MESH156, "qa64_m156_chain"); m153 = _load(MESH153, "qa64_m153_chain"); m159 = _load(MESH159, "qa64_m159_chain")
    m158.apply_skin_customdata(target, SKIN_DATA, editable=lambda _: True, selectable=True); seeded = _full(target)
    assert len(seeded["structural"]["skin"]) == 8
    subdivided = m156.apply_subdivide_edgering(target, SUBDIVIDE_DATA, editable=lambda _: True, selectable=True); sub = _full(target)
    assert subdivided["after_counts"] == [12,20,10,40] and len(sub["structural"]["skin"]) == 12
    reversed_result = m153.apply_uvs_reverse(target, REVERSE_DATA, editable=lambda _: True, selectable=True); middle = _full(target)
    assert reversed_result["topology_counts"] == [12,20,10,40] and middle["structural"]["counts"] == [12,20,10,40] and len(middle["structural"]["skin"]) == 12
    assert middle["structural"]["uv"]["QA64_UV_Main"] != sub["structural"]["uv"]["QA64_UV_Main"] and middle["structural"]["skin"] == sub["structural"]["skin"] and middle["structural"]["materials"] == sub["structural"]["materials"] and _full(unrelated) == before_other
    middle_path = str(output)+".middle.blend"; bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True)
    cleared = m159.apply_skin_customdata_clear(target, SKIN_DATA, editable=lambda _: True, selectable=True); after = _full(target)
    assert cleared["after_skin_layers"] == 0 and after["structural"]["counts"] == [12,20,10,40] and len(after["structural"]["skin"]) == 0 and after["structural"]["uv"] == middle["structural"]["uv"] and _full(unrelated) == before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA64_CHAIN_PASS",json.dumps({"before_counts":before["structural"]["counts"],"after_subdivide_counts":sub["structural"]["counts"],"after_reverse_counts":middle["structural"]["counts"],"after_clear_counts":after["structural"]["counts"],"skin_rows":"8->12->12->0","uv_main_changed":True,"middle_saved":True,"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))

def _native_subdivide(target):
    bpy.ops.object.mode_set(mode="EDIT"); bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bm=bmesh.from_edit_mesh(target.data); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for item in bm.verts: item.select_set(False)
    for item in bm.edges: item.select_set(False)
    for item in bm.faces: item.select_set(False)
    seed=bm.edges[SUBDIVIDE_DATA["edge_ids"][0]]; seed.select_set(True); bm.select_history.clear(); bm.select_history.add(seed)
    bmesh.update_edit_mesh(target.data,destructive=False); assert "FINISHED" in bpy.ops.mesh.loop_multi_select(ring=True)
    assert "FINISHED" in bpy.ops.mesh.subdivide_edgering(number_cuts=SUBDIVIDE_DATA["number_cuts"],interpolation=SUBDIVIDE_DATA["interpolation"],smoothness=SUBDIVIDE_DATA["smoothness"],profile_shape_factor=SUBDIVIDE_DATA["profile_shape_factor"],profile_shape=SUBDIVIDE_DATA["profile_shape"])
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")

def oracle(path, output):
    target, unrelated = _open(path); before_other = _full(unrelated); _native_skin_add(target); _native_subdivide(target); _native_uv_reverse(target); middle = _full(target)
    assert middle["structural"]["counts"] == [12,20,10,40] and len(middle["structural"]["skin"]) == 12 and _full(unrelated) == before_other
    middle_path = str(output)+".middle.blend"; bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True); _native_skin_clear(target); after = _full(target)
    assert after["structural"]["counts"] == [12,20,10,40] and len(after["structural"]["skin"]) == 0 and _full(unrelated) == before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA64_ORACLE_PASS",json.dumps({"after_reverse_counts":middle["structural"]["counts"],"after_clear_counts":after["structural"]["counts"],"skin_rows":"8->12->12->0","middle_saved":True,"unrelated_unchanged":True,"dot_id":DOT_ID},ensure_ascii=False))

def compare(chain_path, oracle_path, chain_middle, oracle_middle):
    ct, co = _open(chain_path); cs = _full(ct); cother = _full(co); ot, oo = _open(oracle_path); os = _full(ot); oother = _full(oo); cm, _ = _open(chain_middle); cms = _full(cm); om, _ = _open(oracle_middle); oms = _full(om)
    assert cs == os and cother == oother and cms == oms
    print("QA64_ORACLE_COMPARE_PASS",json.dumps({"final_counts":cs["structural"]["counts"],"middle_counts":cms["structural"]["counts"],"final_skin_rows":len(cs["structural"]["skin"]),"middle_skin_rows":len(cms["structural"]["skin"]),"uv_main_changed":True,"identity_comparison":"coordinate-key topology/UV/material/skin/seam/selection/hidden/custom-normals","dot_id":DOT_ID},ensure_ascii=False))

def stale(path):
    target, _ = _open(path); m158 = _load(MESH158,"qa64_m158_stale"); m156 = _load(MESH156,"qa64_m156_stale"); m153 = _load(MESH153,"qa64_m153_stale"); m159 = _load(MESH159,"qa64_m159_stale"); frozen = _full(target)
    for data in ({"vertex_ids":[999]},{"vertex_ids":[0,0]}):
        try: m158.apply_skin_customdata(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid Skin Add IDs accepted")
        assert _full(target) == frozen
    m158.apply_skin_customdata(target,SKIN_DATA,editable=lambda _:True,selectable=True); seeded = _full(target)
    for data in ({**SUBDIVIDE_DATA,"edge_ids":[999]},{**SUBDIVIDE_DATA,"edge_ids":[0,0]}):
        try: m156.apply_subdivide_edgering(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid Subdivide IDs accepted")
        assert _full(target) == seeded
    m156.apply_subdivide_edgering(target,SUBDIVIDE_DATA,editable=lambda _:True,selectable=True); sub = _full(target)
    for data in ({"face_ids":[999]},{"face_ids":[0,0]}):
        try: m153.apply_uvs_reverse(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid UV Reverse IDs accepted")
        assert _full(target) == sub
    m153.apply_uvs_reverse(target,REVERSE_DATA,editable=lambda _:True,selectable=True); middle = _full(target)
    for data in ({"vertex_ids":[999]},{"vertex_ids":[0,0]}):
        try: m159.apply_skin_customdata_clear(target,data,editable=lambda _:True,selectable=True)
        except ValueError: pass
        else: raise AssertionError("invalid Skin Clear IDs accepted")
        assert _full(target) == middle
    m159.apply_skin_customdata_clear(target,SKIN_DATA,editable=lambda _:True,selectable=True); assert len(target.data.skin_vertices) == 0
    print("QA64_INVALID_PASS",json.dumps({"invalid_add_ids_zero_write":True,"invalid_subdivide_ids_zero_write":True,"invalid_reverse_ids_zero_write":True,"invalid_clear_ids_zero_write":True,"dot_id":DOT_ID},ensure_ascii=False))

def inspect(path, middle_path):
    target, unrelated = _open(path); state = _full(target); counts = _structural(unrelated)["counts"]; mid, _ = _open(middle_path); middle = _full(mid)
    assert state["structural"]["counts"] == [12,20,10,40] and len(state["structural"]["skin"]) == 0 and middle["structural"]["counts"] == [12,20,10,40] and len(middle["structural"]["skin"]) == 12
    print("QA64_REOPEN_PASS",json.dumps({"final_counts":state["structural"]["counts"],"middle_counts":middle["structural"]["counts"],"final_skin_rows":0,"middle_skin_rows":12,"uv_main_changed":True,"unrelated_counts":counts,"dot_id":DOT_ID},ensure_ascii=False))

args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create": create(args[1])
elif args[0] == "chain": chain(args[1], args[2])
elif args[0] == "oracle": oracle(args[1], args[2])
elif args[0] == "compare": compare(args[1], args[2], args[3], args[4])
elif args[0] == "stale": stale(args[1])
elif args[0] == "inspect": inspect(args[1], args[2])
else: raise SystemExit(f"unknown action: {args[0]}")
