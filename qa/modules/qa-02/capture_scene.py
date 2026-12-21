"""Capture selected scene semantics from a trusted native .blend, without saving Blender data.

Invoke with Blender --background --factory-startup --disable-autoexec
--python-exit-code 1 INPUT.blend --python capture_scene.py -- --output OUT.json.
"""
import argparse
import json
from pathlib import Path
import sys

import bpy


COMMON = ("show_viewport", "show_render", "show_in_editmode", "show_on_cage")
MIRROR_VECTORS = ("use_axis", "use_bisect_axis", "use_bisect_flip_axis")
MIRROR_FLAGS = (
    "use_clip", "use_mirror_vertex_groups", "use_mirror_merge", "use_mirror_u",
    "use_mirror_v", "use_mirror_udim",
)
MIRROR_NUMBERS = (
    "mirror_offset_u", "mirror_offset_v", "offset_u", "offset_v",
    "merge_threshold", "bisect_threshold",
)
BOOLEAN_FLAGS = ("use_self", "use_hole_tolerant")
BOOLEAN_ENUMS = ("operation", "operand_type", "solver", "material_mode")


def id_key(value):
    if value is None:
        return None
    if value.library is None:
        return value.name_full
    # Qualify linked names by the Library datablock identity, without exporting its source path.
    return json.dumps([value.library.name_full, value.name_full], ensure_ascii=False, separators=(",", ":"))


def matrix_elements(matrix):
    return [float(matrix[row][column]) for column in range(4) for row in range(4)]


def snapshot_mesh(mesh):
    polygons = list(mesh.polygons)
    loop_indices = [tuple(poly.loop_indices) for poly in polygons]
    layers = []
    for layer in mesh.uv_layers:
        if hasattr(layer, "uv"):
            uv_data = layer.uv
            values = [list(item.vector) for item in uv_data]
        else:
            values = [list(item.uv) for item in layer.data]
        layers.append({
            "name": layer.name,
            "active": layer == mesh.uv_layers.active,
            "activeRender": bool(layer.active_render),
            "faces": [[values[index] for index in indices] for indices in loop_indices],
        })
    return {
        "key": id_key(mesh),
        "vertices": [list(vertex.co) for vertex in mesh.vertices],
        "edges": [list(edge.vertices) for edge in mesh.edges],
        "faces": [list(poly.vertices) for poly in polygons],
        "uvLayers": layers,
        "faceMaterials": [int(poly.material_index) for poly in polygons],
        "materials": [id_key(material) for material in mesh.materials],
    }


def snapshot_modifier(mod, scene_keys, path, add_unsupported):
    settings = {name: bool(getattr(mod, name)) for name in COMMON}

    def capture(names, convert):
        for name in names:
            if hasattr(mod, name):
                settings[name] = convert(getattr(mod, name))
            else:
                add_unsupported(f"{path}.settings.{name}", "Modifier RNA field is absent in this Blender build")

    def object_ref(name, value):
        key = id_key(value)
        if key is not None and key not in scene_keys:
            add_unsupported(f"{path}.settings.{name}", "Referenced object is outside the captured scene")
        return key

    if mod.type == "MIRROR":
        capture(MIRROR_VECTORS, lambda value: [bool(flag) for flag in value])
        capture(MIRROR_FLAGS, bool)
        capture(MIRROR_NUMBERS, float)
        settings["mirror_object"] = object_ref("mirror_object", mod.mirror_object)
    elif mod.type == "BOOLEAN":
        capture(BOOLEAN_FLAGS, bool)
        capture(BOOLEAN_ENUMS, str)
        capture(("double_threshold",), float)
        settings["object"] = object_ref("object", mod.object)
        settings["collection"] = id_key(mod.collection)
        members = [] if mod.collection is None else [id_key(obj) for obj in mod.collection.all_objects]
        settings["collection_objects"] = sorted(members)
        if any(key not in scene_keys for key in members):
            add_unsupported(f"{path}.settings.collection_objects", "Boolean collection has objects outside the captured scene")
    else:
        add_unsupported(path, f"Modifier settings beyond common visibility flags are not captured for {mod.type}")
    return {"name": mod.name, "type": mod.type, "settings": settings}


def snapshot_scene(scene, view_layer):
    unsupported = []

    def add_unsupported(path, reason):
        unsupported.append({"path": path, "reason": reason})

    objects = sorted(scene.objects, key=id_key)
    keys = {id_key(obj) for obj in objects}
    if len(objects) != len(keys):
        raise ValueError("Object matching keys are not unique in this scene")

    entries = []
    mesh_cache = {}
    with bpy.context.temp_override(scene=scene, view_layer=view_layer):
        for obj in objects:
            # If the trusted fixture was saved in Edit Mode, synchronize its
            # in-memory edit cage with object.data. It is never saved to disk.
            if obj.type == "MESH" and obj.mode == "EDIT":
                obj.update_from_editmode()
        view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        for obj in objects:
            key = id_key(obj)
            object_path = f"objects[{json.dumps(key, ensure_ascii=False)}]"
            mesh = None
            parent_key = id_key(obj.parent)
            if parent_key is not None and parent_key not in keys:
                add_unsupported(f"{object_path}.parentKey", "Parent is outside the captured scene")
            if obj.parent is not None and obj.parent_type != "OBJECT":
                add_unsupported(f"{object_path}.parentType", f"Only object parenting is modeled, not {obj.parent_type}")
            if obj.constraints:
                add_unsupported(f"{object_path}.constraints", "Evaluated matrix is captured, but constraint settings are not")
            if obj.type == "MESH":
                pointer = obj.data.as_pointer()
                if pointer not in mesh_cache:
                    mesh_cache[pointer] = snapshot_mesh(obj.data)
                mesh = mesh_cache[pointer]
                if obj.data.shape_keys is not None:
                    add_unsupported(f"{object_path}.mesh.shapeKeys", "Shape-key data is not captured")
            elif obj.type != "EMPTY":
                add_unsupported(f"{object_path}.type", f"Transform is captured, but {obj.type} data is not")
            mods = [
                snapshot_modifier(mod, keys, f"{object_path}.modifiers[{index}]", add_unsupported)
                for index, mod in enumerate(obj.modifiers)
            ]
            entries.append({
                "key": key,
                "name": obj.name_full,
                "type": obj.type,
                "parentKey": parent_key,
                "parentType": obj.parent_type,
                "parentBone": obj.parent_bone,
                "matrixWorld": matrix_elements(obj.evaluated_get(graph).matrix_world),
                "matrixLocal": matrix_elements(obj.matrix_local),
                "matrixParentInverse": matrix_elements(obj.matrix_parent_inverse),
                "mesh": mesh,
                "modifiers": mods,
            })
    return {
        "schemaVersion": 1,
        "meta": {
            "blenderVersion": bpy.app.version_string,
            "blenderBuildHash": bpy.app.build_hash.decode("ascii", "replace"),
            "scene": scene.name,
            "frame": scene.frame_current + scene.frame_subframe,
            "viewLayer": view_layer.name,
        },
        "objects": entries,
        "unsupported": unsupported,
    }


def main():
    if "--" not in sys.argv:
        raise SystemExit("Supply capture options after Blender's -- separator")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--scene", help="Exact scene name; defaults to the active scene")
    parser.add_argument("--view-layer", help="Exact view layer; defaults to the active or first view layer")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if bpy.data.filepath == "":
        parser.error("Load a trusted .blend before running the capture script")
    output = args.output
    if output.suffix.lower() != ".json":
        parser.error("Output must be a new .json file")
    if output.resolve() == Path(bpy.data.filepath).resolve():
        parser.error("Output must never be the source .blend")
    scene = bpy.context.scene if args.scene is None else bpy.data.scenes.get(args.scene)
    if scene is None:
        parser.error("Unknown scene")
    if args.view_layer is not None:
        layer = scene.view_layers.get(args.view_layer)
    elif scene == bpy.context.scene:
        layer = bpy.context.view_layer
    else:
        layer = scene.view_layers[0] if scene.view_layers else None
    if layer is None:
        parser.error("Unknown view layer")
    report = snapshot_scene(scene, layer)
    encoded = json.dumps(report, ensure_ascii=False, allow_nan=False, indent=2) + "\n"
    with output.open("x", encoding="utf-8") as stream:
        stream.write(encoded)
    print(f"QA-02 captured {len(report['objects'])} objects; unsupported={len(report['unsupported'])}")


if __name__ == "__main__":
    main()
