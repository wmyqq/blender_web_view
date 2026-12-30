"""QA-83: native Skin Add -> Flip Normals -> Skin Clear chain."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import bmesh
import bpy

ROOT = Path(sys.argv[sys.argv.index("--") + 1])
MESH107 = ROOT / "server/modules/mesh-107/native_flip_normals.py"
MESH158 = ROOT / "server/modules/mesh-158/native_skin_customdata.py"
MESH159 = ROOT / "server/modules/mesh-159/native_skin_customdata_clear.py"
DOT_ID = "f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379"
TARGET = "QA83 Skin Flip Normals Target"
UNRELATED = "QA83 Unrelated Object"
FLIP_DATA = {"mode": "f", "ids": [0], "method": "FLIP"}
SKIN_ADD_DATA = {"vertex_ids": [0, 1, 2]}
SKIN_CLEAR_DATA = {"vertex_ids": list(range(8))}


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


def _directed_cycle(row):
    return frozenset((row[index], row[(index + 1) % len(row)])
                     for index in range(len(row)))


def _reversed_cycle(row):
    return frozenset((row[(index + 1) % len(row)], row[index])
                     for index in range(len(row)))


def _groups(obj):
    rows = []
    for group in obj.vertex_groups:
        assignments = []
        for index in range(len(obj.data.vertices)):
            try:
                assignments.append((index, round(float(group.weight(index)), 8)))
            except RuntimeError:
                pass
        rows.append((group.name, tuple(assignments)))
    return tuple(sorted(rows))


def _material_state(mesh, coords):
    return tuple(sorted((_face_key(face, coords), int(face.material_index))
                       for face in mesh.polygons))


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


def _selection(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.select)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.select)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.select)),
    }


def _hidden(mesh, coords):
    return {
        "v": tuple(sorted(coords[item.index] for item in mesh.vertices
                           if item.hide)),
        "e": tuple(sorted(_edge_key(item, coords) for item in mesh.edges
                           if item.hide)),
        "f": tuple(sorted(_face_key(item, coords) for item in mesh.polygons
                           if item.hide)),
    }


def _structural(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons),
                   len(mesh.loops)],
        "vertex_set": tuple(sorted(coords)),
        "edges": tuple(sorted(_edge_key(edge, coords) for edge in mesh.edges)),
        "faces": tuple(sorted(_face_key(face, coords)
                               for face in mesh.polygons)),
        "winding": tuple(tuple(coords[int(index)] for index in face.vertices)
                          for face in mesh.polygons),
        "materials": tuple(slot.name if slot else None for slot in mesh.materials),
        "face_material": _material_state(mesh, coords),
        "seams": _seams(mesh, coords),
        "groups": _groups(obj),
        "skin": _skin_state(mesh, coords),
    }


def _full(obj):
    mesh = obj.data
    coords = _coords(mesh)
    return {
        "structural": _structural(obj),
        "selection": _selection(mesh, coords),
        "hidden": _hidden(mesh, coords),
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
    mesh.materials.append(bpy.data.materials.new("QA83 Material A"))
    mesh.materials.append(bpy.data.materials.new("QA83 Material B"))
    for face in mesh.polygons:
        face.material_index = 0
        face.select = False
        face.hide = False
    for edge in mesh.edges:
        edge.select = False
        edge.hide = False
        if edge.index == 0:
            edge.use_seam = True
    for vertex in mesh.vertices:
        vertex.select = False
        vertex.hide = False
    group = target.vertex_groups.new(name="QA83_Group")
    group.add([0, 1, 2], 1.0, "REPLACE")

    unrelated_mesh = bpy.data.meshes.new(UNRELATED + " Mesh")
    unrelated_mesh.from_pydata(
        [(5.0, 5.0, 0.0), (6.0, 5.0, 0.0), (5.0, 6.0, 0.0)],
        [], [(0, 1, 2)])
    unrelated_mesh.update()
    unrelated_mesh.materials.append(
        bpy.data.materials.new("QA83 Unrelated Material"))
    unrelated = bpy.data.objects.new(UNRELATED, unrelated_mesh)
    bpy.context.collection.objects.link(unrelated)
    unrelated.location = (3.0, 4.0, 5.0)
    unrelated.select_set(False)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)

def create(path):
    _make_fixture(path)
    print("QA83_FIXTURE_CREATED", json.dumps({
        "before_counts": [8, 12, 6, 24], "flip": FLIP_DATA,
        "skin_add": SKIN_ADD_DATA, "skin_clear": SKIN_CLEAR_DATA,
        "target": TARGET, "unrelated": UNRELATED, "dot_id": DOT_ID,
    }, ensure_ascii=False))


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


def _native_flip_normals(target):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    bm = bmesh.from_edit_mesh(target.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for sequence in (bm.verts, bm.edges, bm.faces):
        for item in sequence:
            item.select_set(False)
    for index in FLIP_DATA["ids"]:
        bm.faces[index].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(target.data, destructive=False)
    assert "FINISHED" in bpy.ops.mesh.flip_normals()
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def _native_skin_add(target):
    _native_select_vertices(target.data, SKIN_ADD_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_add("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def _native_skin_clear(target):
    _native_select_vertices(target.data, SKIN_CLEAR_DATA["vertex_ids"])
    assert "FINISHED" in bpy.ops.mesh.customdata_skin_clear("EXEC_DEFAULT")
    assert "FINISHED" in bpy.ops.object.mode_set(mode="OBJECT")


def chain(path, output):
    target, unrelated = _open(path)
    before = _full(target)
    before_other = _full(unrelated)
    m158 = _load(MESH158, "qa83_m158_chain")
    m107 = _load(MESH107, "qa83_m107_chain")
    m159 = _load(MESH159, "qa83_m159_chain")
    m158.apply_skin_customdata(target, SKIN_ADD_DATA,
                               editable=lambda _: True, selectable=True)
    seeded = _full(target)
    assert len(seeded["structural"]["skin"]) == 8
    flipped = m107.apply_flip_normals(
        target, FLIP_DATA, editable=lambda _: True, selectable=True)
    middle = _full(target)
    assert flipped["changed"] == [0] and flipped["count"] == [8, 12, 6, 24]
    assert _directed_cycle(middle["structural"]["winding"][0]) == _reversed_cycle(seeded["structural"]["winding"][0])
    assert middle["structural"]["counts"] == [8, 12, 6, 24]
    assert len(middle["structural"]["skin"]) == 8
    assert middle["structural"]["groups"] == seeded["structural"]["groups"]
    assert _full(unrelated) == before_other
    middle_path = str(output) + ".middle.blend"
    bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True)
    cleared = m159.apply_skin_customdata_clear(
        target, SKIN_CLEAR_DATA, editable=lambda _: True, selectable=True)
    after = _full(target)
    assert cleared["after_skin_layers"] == 0
    assert after["structural"]["counts"] == [8, 12, 6, 24]
    assert len(after["structural"]["skin"]) == 0
    assert _full(unrelated) == before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA83_CHAIN_PASS", json.dumps({
        "before_counts": before["structural"]["counts"],
        "after_flip_counts": middle["structural"]["counts"],
        "after_clear_counts": after["structural"]["counts"],
        "skin_rows": "8->8->0", "flip": flipped,
        "middle_saved": True, "unrelated_unchanged": True, "dot_id": DOT_ID,
    }, ensure_ascii=False))


def oracle(path, output):
    target, unrelated = _open(path)
    before_other = _full(unrelated)
    _native_skin_add(target)
    _native_flip_normals(target)
    middle = _full(target)
    assert middle["structural"]["counts"] == [8, 12, 6, 24]
    assert len(middle["structural"]["skin"]) == 8
    assert _full(unrelated) == before_other
    middle_path = str(output) + ".middle.blend"
    bpy.ops.wm.save_as_mainfile(filepath=middle_path, compress=True)
    _native_skin_clear(target)
    after = _full(target)
    assert after["structural"]["counts"] == [8, 12, 6, 24]
    assert len(after["structural"]["skin"]) == 0
    assert _full(unrelated) == before_other
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print("QA83_ORACLE_PASS", json.dumps({
        "after_flip_counts": middle["structural"]["counts"],
        "after_clear_counts": after["structural"]["counts"],
        "skin_rows": "8->8->0", "middle_saved": True,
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

    assert no_selection(cs) == no_selection(os)
    assert cother == oother
    assert no_selection(cms) == no_selection(oms)
    print("QA83_ORACLE_COMPARE_PASS", json.dumps({
        "final_counts": cs["structural"]["counts"],
        "middle_counts": cms["structural"]["counts"],
        "final_skin_rows": len(cs["structural"]["skin"]),
        "middle_skin_rows": len(cms["structural"]["skin"]),
        "identity_comparison": (
            "coordinate-key topology/material/seam/group/skin/hidden; "
            "MESH-107 has no face loops before Flip Normals; UV/color are not required"),
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def stale(path):
    target, _ = _open(path)
    m158 = _load(MESH158, "qa83_m158_stale")
    m107 = _load(MESH107, "qa83_m107_stale")
    m159 = _load(MESH159, "qa83_m159_stale")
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
    m158.apply_skin_customdata(target, SKIN_ADD_DATA,
                               editable=lambda _: True, selectable=True)
    seeded = _full(target)
    for data in ({"mode": "f", "ids": [999], "method": "FLIP"},
                 {"mode": "f", "ids": [0, 0], "method": "FLIP"}):
        try:
            m107.apply_flip_normals(
                target, data, editable=lambda _: True, selectable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid Flip Normals IDs accepted")
        assert _full(target) == seeded
    m107.apply_flip_normals(
        target, FLIP_DATA, editable=lambda _: True, selectable=True)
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
    m159.apply_skin_customdata_clear(
        target, SKIN_CLEAR_DATA, editable=lambda _: True, selectable=True)
    assert len(target.data.skin_vertices) == 0
    print("QA83_INVALID_PASS", json.dumps({
        "invalid_add_ids_zero_write": True,
        "invalid_flip_ids_zero_write": True,
        "invalid_clear_ids_zero_write": True,
        "dot_id": DOT_ID,
    }, ensure_ascii=False))


def inspect(path, middle_path):
    target, unrelated = _open(path)
    state = _full(target)
    counts = _structural(unrelated)["counts"]
    mid, _ = _open(middle_path)
    middle = _full(mid)
    assert state["structural"]["counts"] == [8, 12, 6, 24]
    assert len(state["structural"]["skin"]) == 0
    assert middle["structural"]["counts"] == [8, 12, 6, 24]
    assert len(middle["structural"]["skin"]) == 8
    print("QA83_REOPEN_PASS", json.dumps({
        "final_counts": state["structural"]["counts"],
        "middle_counts": middle["structural"]["counts"],
        "final_skin_rows": 0, "middle_skin_rows": 8,
        "unrelated_counts": counts, "dot_id": DOT_ID,
    }, ensure_ascii=False))


args = sys.argv[sys.argv.index("--") + 2:]
if args[0] == "create":
    create(args[1])
elif args[0] == "chain":
    chain(args[1], args[2])
elif args[0] == "oracle":
    oracle(args[1], args[2])
elif args[0] == "compare":
    compare(args[1], args[2], args[3], args[4])
elif args[0] == "stale":
    stale(args[1])
elif args[0] == "inspect":
    inspect(args[1], args[2])
else:
    raise SystemExit(f"unknown action: {args[0]}")
