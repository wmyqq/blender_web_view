"""Independent Blender native Tris to Quads oracle (MESH-48).

Run all three invocations with the same Blender version, in an empty directory:
  blender -b -Y --factory-startup --python-exit-code 1 --python PATH -- create DIR
  blender -b -Y DIR/source.blend --python-exit-code 1 --python PATH -- exercise DIR
  blender -b -Y DIR/result.blend --python-exit-code 1 --python PATH -- verify-reopen DIR
  blender -b -Y DIR/source.blend --python-exit-code 1 --python PATH -- compare-backend DIR --module-dir server/modules/mesh-48

The second invocation calls the operator directly, never imports product code,
and refuses to replace the original. The optional fourth invocation compares
the backend to that evidence without saving. Neither is an HTTP/browser test.
"""

from dataclasses import dataclass, field
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy


ANGLE_40 = math.radians(40.0)
DEFAULTS = dict(faceThreshold=ANGLE_40, shapeThreshold=ANGLE_40,
                uvs=False, vcols=False, seam=False, sharp=False, materials=False)
NATIVE_NAMES = {"faceThreshold": "face_threshold", "shapeThreshold": "shape_threshold"}
SPLIT_FLAGS = ("uvs", "vcols", "seam", "sharp", "materials")


@dataclass(frozen=True)
class Case:
    name: str
    topology: tuple
    ids: tuple = (0, 1, 2, 3)
    split: str = ""
    folded: bool = False
    skewed: bool = False
    omitted: bool = False
    options: dict = field(default_factory=dict)
    hidden_unrelated: bool = False


CASES = (
    Case("01_many_pairs", (17, 18, 5), hidden_unrelated=True),
    *(Case(f"0{i}_{flag}", (17, 19, 6), split=flag, options={flag: True})
      for i, flag in enumerate(SPLIT_FLAGS, 2)),
    Case("07_omit_native_threshold_two_tris", (17, 19, 6),
         ids=(0, 1), folded=True, omitted=True),
    Case("08_explicit_threshold_40_two_tris", (17, 20, 7),
         ids=(0, 1), folded=True),
    Case("09_explicit_threshold_pi_two_tris", (17, 19, 6),
         ids=(0, 1), folded=True, options={"faceThreshold": math.pi}),
    Case("10_explicit_threshold_40_many_tris", (17, 19, 6), folded=True),
    Case("11_explicit_threshold_pi_many_tris", (17, 18, 5),
         folded=True, options={"faceThreshold": math.pi}),
    Case("12_strict_shape", (17, 20, 7), ids=(0, 1), skewed=True,
         options={"shapeThreshold": 0.01}),
    Case("13_relaxed_shape", (17, 19, 6), ids=(0, 1), skewed=True,
         options={"shapeThreshold": math.pi}),
    Case("14_seam_no_op", (17, 20, 7), ids=(0, 1), split="seam",
         options={"seam": True}),
)


def vector(value):
    return [float(x) for x in value]


def sha_file(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def sizes(mesh):
    return [len(mesh.vertices), len(mesh.edges), len(mesh.polygons)]


def number_of_quads(mesh):
    return sum(len(face.vertices) == 4 for face in mesh.polygons)


def save_new(path):
    if path.exists():
        raise FileExistsError(path)
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(path))
    if result != {"FINISHED"} or not path.is_file():
        raise RuntimeError(f"Could not save fixture: {path}: {result}")


def seed_colors(mesh, split):
    colors = mesh.color_attributes.new(name="CornerColor", type="BYTE_COLOR", domain="CORNER")
    mesh.color_attributes.active_color = colors
    for face in mesh.polygons:
        for loop_index in face.loop_indices:
            colors.data[loop_index].color = (
                (0.2, 0.4, 0.8, 1.0) if split and face.index == 1 else (0.8, 0.4, 0.2, 1.0)
            )


def create_mesh(case, material_a, material_b):
    coords = []
    faces = []
    for i in range(3):
        start = len(coords)
        x = i * 5.0
        shape_width = 3 if i == 0 and case.skewed else 1
        z = 1.2 if i == 0 and case.folded else 0
        coords += [(x, 0, 0), (x + shape_width, 0, 0), (x + 1, 1, 0), (x, 1, z)]
        faces += [(start, start + 1, start + 2), (start, start + 2, start + 3)]
    coords += [(16, 0, 0), (17, 0, 0), (18, 1, 0), (17, 2, 0), (16, 1, 0)]
    faces.append((12, 13, 14, 15, 16))
    mesh = bpy.data.meshes.new(case.name + "_Mesh")
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(case.name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = (1.0, -2.0, 3.0)
    obj.rotation_euler[2] = 0.25
    obj.scale = (1.25, 1.5, 0.75)
    mesh.materials.append(material_a)
    mesh.materials.append(material_b)
    if case.split == "materials":
        mesh.polygons[1].material_index = 1
    mesh.polygons[6].material_index = 1

    active_uv = mesh.uv_layers.new(name="PrimaryUV")
    extra_uv = mesh.uv_layers.new(name="SecondaryUV")
    mesh.uv_layers.active = active_uv
    for face in mesh.polygons:
        for li in face.loop_indices:
            position = mesh.vertices[mesh.loops[li].vertex_index].co
            seam_shift = 1 if case.split == "uvs" and face.index == 1 else 0
            active_uv.uv[li].vector = (position.x / 20 + seam_shift, position.y / 4)
            active_uv.pin[li].value = face.index == 6
            extra_uv.uv[li].vector = (position.x / 32, position.y / 8)
    seed_colors(mesh, case.split == "vcols")

    for edge in mesh.edges:
        if set(edge.vertices) == {0, 2}:
            edge.use_seam = case.split == "seam"
            edge.use_edge_sharp = case.split == "sharp"
        if set(edge.vertices) == {8, 10}:
            edge.use_seam = True
            edge.use_edge_sharp = True
    if case.hidden_unrelated:
        for face in mesh.polygons:
            face.hide = all(i >= 8 for i in face.vertices)
        for edge in mesh.edges:
            edge.hide = all(i >= 8 for i in edge.vertices)
        for vert in mesh.vertices:
            vert.hide = vert.index >= 8
    if case.name == "01_many_pairs":
        obj.modifiers.new(name="UntouchedTriangulate", type="TRIANGULATE").show_viewport = False
    return obj


def uv_pin(mesh, layer, index):
    # Reading UVLoopLayer.pin would lazily add a missing all-false attribute.
    attribute = mesh.attributes.get(".pn." + layer.name)
    return bool(attribute.data[index].value) if attribute is not None else False


def snapshot(obj):
    mesh = obj.data
    active_color = mesh.color_attributes.active_color
    return {
        "vertices": [[vector(vert.co), bool(vert.hide), bool(vert.select)] for vert in mesh.vertices],
        "edges": [[list(edge.vertices), bool(edge.hide), bool(edge.select),
                   bool(edge.use_seam), bool(edge.use_edge_sharp)] for edge in mesh.edges],
        "faces": [[list(face.vertices), bool(face.hide), bool(face.select), face.material_index]
                  for face in mesh.polygons],
        "materialSlots": [m.name if m else None for m in mesh.materials],
        "uvLayers": {uv.name: [vector(entry.vector) for entry in uv.uv] for uv in mesh.uv_layers},
        "uvPins": {uv.name: [uv_pin(mesh, uv, i) for i in range(len(mesh.loops))] for uv in mesh.uv_layers},
        "activeUv": mesh.uv_layers.active.name if mesh.uv_layers.active else None,
        "colors": [vector(entry.color_srgb) for entry in active_color.data] if active_color else [],
        "activeColor": active_color.name if active_color else None,
        "modifiers": [[modifier.name, modifier.type, bool(modifier.show_viewport)] for modifier in obj.modifiers],
        "matrix": [vector(row) for row in obj.matrix_world],
    }


def invariant_unrelated(obj):
    """Capture per-corner data addressed by face loop, not changing polygon index."""
    mesh = obj.data
    colors = mesh.color_attributes.active_color
    return {
        "faces": {
            tuple(face.vertices): {
                "hidden": face.hide,
                "material": face.material_index,
                "uv": [[vector(layer.uv[i].vector) for i in face.loop_indices] for layer in mesh.uv_layers],
                "uvPin": [[uv_pin(mesh, layer, i) for i in face.loop_indices] for layer in mesh.uv_layers],
                "color": [vector(colors.data[i].color_srgb) for i in face.loop_indices],
            }
            for face in mesh.polygons if min(face.vertices) >= 8
        },
        "edges": {tuple(sorted(edge.vertices)): (edge.hide, edge.use_seam, edge.use_edge_sharp)
                  for edge in mesh.edges if min(edge.vertices) >= 8},
        "points": {v.index: (vector(v.co), bool(v.hide)) for v in mesh.vertices if v.index >= 8},
    }


def run_direct_native(obj, case, options):
    layer = bpy.context.view_layer
    for selected in list(bpy.context.selected_objects):
        selected.select_set(False)
    layer.objects.active = obj
    obj.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        assert bpy.ops.mesh.select_all(action="DESELECT") == {"FINISHED"}
        bm = bmesh.from_edit_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        for index in case.ids:
            assert not bm.faces[index].hide and len(bm.faces[index].verts) == 3
            bm.faces[index].select_set(True)
        bm.select_flush_mode()
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        kwargs = {} if case.omitted else {NATIVE_NAMES.get(k, k): v for k, v in options.items()}
        return sorted(bpy.ops.mesh.tris_convert_to_quads(**kwargs))
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
        layer.update()


def create(directory):
    directory.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material_a = bpy.data.materials.new("Material_A")
    material_b = bpy.data.materials.new("Material_B")
    for case in CASES:
        create_mesh(case, material_a, material_b)
    bpy.context.view_layer.update()
    save_new(directory / "source.blend")


def exercise(directory):
    source = directory / "source.blend"
    result = directory / "result.blend"
    report = directory / "oracle.json"
    assert Path(bpy.data.filepath).resolve() == source
    if result.exists() or report.exists():
        raise FileExistsError(result if result.exists() else report)
    before_hash = sha_file(source)
    before = {}
    rows = []
    for case in CASES:
        obj = bpy.data.objects[case.name]
        options = dict(DEFAULTS, **case.options)
        before[case.name] = snapshot(obj)
        assert sizes(obj.data) == [17, 20, 7]
        untouched = invariant_unrelated(obj)
        status = run_direct_native(obj, case, options)
        actual = sizes(obj.data)
        assert status == ["FINISHED"], (case.name, status)
        assert actual == list(case.topology), (case.name, actual, case.topology)
        assert number_of_quads(obj.data) == 7 - actual[2], case.name
        assert untouched == invariant_unrelated(obj), case.name
        assert snapshot(obj)["modifiers"] == before[case.name]["modifiers"], case.name
        assert snapshot(obj)["matrix"] == before[case.name]["matrix"], case.name
        rows.append({"object": case.name, "ids": list(case.ids), "options": options,
                     "nativeOmittedOptions": case.omitted, "result": status,
                     "before": [17, 20, 7], "after": actual})
        print(f"{case.name}: {rows[-1]['before']} -> {actual}, {status}", flush=True)
    save_new(result)
    assert before_hash == sha_file(source)
    evidence = {"blender": bpy.app.version_string, "buildHash": bpy.app.build_hash.decode("ascii"),
                "sourceSha256": before_hash, "savedSha256": sha_file(result),
                "cases": rows, "before": before,
                "after": {case.name: snapshot(bpy.data.objects[case.name]) for case in CASES}}
    with report.open("x", encoding="utf-8") as handle:
        json.dump(evidence, handle, indent=2, allow_nan=False)


def verify_reopen(directory):
    result = directory / "result.blend"
    assert Path(bpy.data.filepath).resolve() == result
    evidence = json.loads((directory / "oracle.json").read_text(encoding="utf-8"))
    assert bpy.app.version_string == evidence["blender"]
    assert sha_file(directory / "source.blend") == evidence["sourceSha256"]
    assert sha_file(result) == evidence["savedSha256"]
    bpy.context.view_layer.update()
    actual = {case.name: snapshot(bpy.data.objects[case.name]) for case in CASES}
    for name, expected in evidence["after"].items():
        assert name in actual, name
        for field_name, value in expected.items():
            assert value == actual[name][field_name], (name, field_name)
    print(f"MESH-48 native reopen verified {len(actual)} objects, Blender {evidence['blender']}", flush=True)


def compare_backend(directory, module_path):
    # The native oracle is generated separately, without product imports.
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(module_path))
    from native_tris_to_quads import apply_tris_to_quads, preview_tris_to_quads

    source = directory / "source.blend"
    assert Path(bpy.data.filepath).resolve() == source
    evidence = json.loads((directory / "oracle.json").read_text(encoding="utf-8"))
    assert bpy.app.version_string == evidence["blender"]
    assert sha_file(source) == evidence["sourceSha256"]
    allow = dict(editable=lambda obj: True, selectable=True, limit=100_000)
    accepted = rejected = 0
    for row in evidence["cases"]:
        if row["nativeOmittedOptions"]:
            continue  # The product contract always passes explicit defaults.
        obj = bpy.data.objects[row["object"]]
        before = snapshot(obj)
        request = dict(mode="f", ids=row["ids"], **row["options"])
        if row["before"] == row["after"]:
            try:
                preview_tris_to_quads(obj, request, **allow)
            except ValueError as error:
                assert "没有合并" in str(error), (obj.name, str(error))
            else:
                raise AssertionError(f"Unexpected confirmation for native no-op: {obj.name}")
            assert snapshot(obj) == before, obj.name
            rejected += 1
            print(f"Expected no-op rejection: {obj.name}", flush=True)
            continue
        preview = preview_tris_to_quads(obj, request, **allow)
        assert snapshot(obj) == before, obj.name
        assert preview["before"] == row["before"] and preview["after"] == row["after"], obj.name
        applied = apply_tris_to_quads(obj, dict(request, confirm=True, expected=preview), **allow)
        assert preview == applied, obj.name
        observed = snapshot(obj)
        for key, value in evidence["after"][obj.name].items():
            assert value == observed[key], (obj.name, key)
        accepted += 1
        print(f"Exact native oracle match: {obj.name}", flush=True)

    assert (accepted, rejected) == (10, 3)
    assert sha_file(source) == evidence["sourceSha256"]
    print(f"MESH-48 backend verified {accepted} native matches and {rejected} no-op rejections", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("create", "exercise", "verify-reopen", "compare-backend"))
    parser.add_argument("directory", type=lambda p: Path(p).resolve())
    parser.add_argument("--module-dir", type=lambda p: Path(p).resolve())
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.mode == "compare-backend":
        if args.module_dir is None:
            parser.error("compare-backend needs --module-dir")
        compare_backend(args.directory, args.module_dir)
        return
    {"create": create, "exercise": exercise, "verify-reopen": verify_reopen}[args.mode](args.directory)


if __name__ == "__main__":
    main()
