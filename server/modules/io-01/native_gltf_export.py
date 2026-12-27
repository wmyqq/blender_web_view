"""Read-only helper started in a disposable native Blender process by IO-01.

It never saves or changes the on-disk .blend; all settings and selection below
live only in the child. Separate vanilla glTF and its URI resources are packed
together so a browser download cannot lose its binary buffer or textures.
"""
import json
import os
from pathlib import Path, PurePosixPath, PureWindowsPath
import struct
import sys
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile

import bpy


class ExportRejected(Exception):
    pass


def reject(reason):
    raise ExportRejected(reason)


def export_objects(request):
    """Select explicit members in the loaded active scene/view layer."""
    ctx = bpy.context
    scene, layer = ctx.scene, ctx.view_layer
    if not scene or not layer or not ctx.window or not bpy.data.filepath:
        reject("native")
    if ctx.object and ctx.object.mode != "OBJECT":
        if not bpy.ops.object.mode_set.poll() or bpy.ops.object.mode_set(mode="OBJECT") != {"FINISHED"}:
            reject("native")
    if request["scope"] == "SCENE":
        return list(scene.objects)

    names = request["objects"]
    if not names or len(names) != len(set(names)):
        reject("selection")
    # Use the view layer rather than global ID lookup (linked libraries or
    # archives with multiple scenes can have other objects with the same name).
    targets = []
    candidates = {name: [] for name in names}
    for obj in layer.objects:
        if obj.name in candidates:
            candidates[obj.name].append(obj)
    selectable = set(ctx.selectable_objects)
    for name in names:
        found = candidates[name]
        if len(found) != 1:
            reject("selection")
        obj = found[0]
        if obj not in selectable or not obj.visible_get(view_layer=layer) or obj.hide_select:
            reject("selection")
        targets.append(obj)
    for obj in layer.objects:
        if obj.select_get(view_layer=layer):
            obj.select_set(False, view_layer=layer)
    for obj in targets:
        obj.select_set(True, view_layer=layer)
    if {o.name for o in layer.objects if o.select_get(view_layer=layer)} != set(names):
        reject("selection")
    layer.objects.active = targets[0]
    return targets


def native_scope_collection(targets):
    """Give Blender an explicit scene-membership filter independent of names.

    In Blender 4.3 an 'active scene' export can traverse global child objects
    parented to active scene objects even when linked only into a different
    scene. Unlike visible/selected filtering, the collection filter does not
    alter hidden, excluded, or unselectable members of a whole scene. Blender
    still applies its own handling of collection instances and dependencies.
    The scope collection is a data-block for lookup, not a scene collection.
    """
    scene = bpy.context.scene
    allowed = bpy.data.collections.new("IO-01 Export Membership")
    for obj in targets:
        allowed.objects.link(obj)

    # The native tree starts at parentless scene objects. An active scene
    # child with an external ancestor needs that tree root for its evaluated
    # transform. Link ancestors in the isolated process only; the membership
    # filter excludes those ancestors' own mesh unless already in scope.
    scene_members = set(scene.objects)
    missing, seen = set(), set()
    for obj in targets:
        parent = obj.parent
        while parent is not None and parent not in seen:
            seen.add(parent)
            if parent not in scene_members:
                missing.add(parent)
            parent = parent.parent
    if missing:
        ancestry = bpy.data.collections.new("IO-01 Export Ancestors")
        scene.collection.children.link(ancestry)
        for obj in sorted(missing, key=lambda value: value.name_full):
            ancestry.objects.link(obj)
        bpy.context.view_layer.update()
    return allowed.name


def used_materials(objects, apply_modifiers):
    """Inspect directly participating materials, avoiding unused scene assets."""
    ctx = bpy.context
    depsgraph = ctx.evaluated_depsgraph_get() if apply_modifiers else None
    materials = set()
    seen = set()
    todo = list(objects)
    # Native collection instances may carry meshes not listed as selected.
    while todo:
        obj = todo.pop()
        if obj in seen:
            continue
        seen.add(obj)
        if obj.instance_type == "COLLECTION" and obj.instance_collection:
            todo.extend(obj.instance_collection.all_objects)
        # A missing texture on an unused material slot is not missing
        # geometry's texture. Follow the retained cage or evaluated faces
        # according to the same apply-modifier toggle as Blender.
        authored = obj.evaluated_get(depsgraph) if depsgraph is not None and obj.modifiers else obj
        slots = authored.material_slots
        if authored.type == "MESH":
            assigned = {polygon.material_index for polygon in authored.data.polygons}
            if slots:
                materials.update(slots[min(i, len(slots) - 1)].material for i in assigned)
            else:
                materials.update(authored.data.materials[i] for i in assigned if i < len(authored.data.materials))
        else:
            materials.update(slot.material for slot in slots)
    materials.discard(None)
    return materials


def material_images(material):
    """Collect linked shader images; an unused node is not an export blocker."""
    if not material.use_nodes or not material.node_tree:
        return set()
    output_nodes = [n for n in material.node_tree.nodes
                    if n.type == "OUTPUT_MATERIAL" and n.is_active_output]
    todo = [ln.from_socket for node in output_nodes for socket in node.inputs
            if socket.name == "Surface" for ln in socket.links if ln.is_valid]
    seen, images = set(), set()
    while todo:
        socket = todo.pop()
        if socket in seen:
            continue
        seen.add(socket)
        node = socket.node
        if node.mute:
            live_inputs = [ln.from_socket for ln in node.internal_links if ln.to_socket == socket]
        else:
            live_inputs = list(node.inputs)
            if node.type == "TEX_IMAGE" and node.image:
                images.add(node.image)
            if node.type == "GROUP" and node.node_tree:
                for end in node.node_tree.nodes:
                    if end.type == "GROUP_OUTPUT" and end.is_active_output:
                        live_inputs.extend(s for s in end.inputs if s.identifier == socket.identifier)
        todo.extend(ln.from_socket for s in live_inputs for ln in s.links if ln.is_valid)
    return images


def require_readable_images(objects, apply_modifiers):
    images = set()
    for material in used_materials(objects, apply_modifiers):
        images.update(material_images(material))
    for img in images:
        if img.source not in {"FILE", "TILED"}:
            continue
        if img.packed_file or img.packed_files:
            if img.source == "TILED":
                reject("packedUDIM")
            continue
        raw = img.filepath_raw or img.filepath
        if not raw:
            reject("missingTexture")
        p = bpy.path.abspath(raw, library=img.library)
        paths = [p]
        if img.source == "TILED":
            paths = [p.replace("<UDIM>", str(tile.number)).replace(
                "<UVTILE>", f"u{(tile.number - 1001) % 10 + 1}_v{(tile.number - 1001) // 10 + 1}")
                for tile in img.tiles]
        try:
            for name in paths:
                if not os.path.isfile(name):
                    reject("missingTexture")
                with open(name, "rb") as f:
                    if not f.read(1):
                        reject("missingTexture")
            if img.source == "FILE" and (img.size[0] <= 0 or img.size[1] <= 0):
                reject("missingTexture")
        except OSError:
            reject("missingTexture")


def require_file(file, maximum):
    if not file.is_file() or file.is_symlink():
        reject("native")
    size = file.stat().st_size
    if not size:
        reject("native")
    if size > maximum:
        reject("outputLimit")
    return size


def external_resources(doc):
    if not isinstance(doc, dict) or doc.get("asset", {}).get("version") != "2.0":
        reject("native")
    uris = set()
    for field in ("buffers", "images"):
        for resource in doc.get(field, []):
            uri = resource.get("uri")
            if uri is None:
                continue
            if not isinstance(uri, str) or not uri:
                reject("native")
            if not uri.startswith("data:"):
                uris.add(uri)
    return uris


def safe_output_uri(uri, root):
    split = urlsplit(uri)
    decoded = unquote(split.path, encoding="utf-8", errors="strict")
    file = PurePosixPath(decoded)
    if (split.scheme or split.netloc or split.query or split.fragment or not file.parts or
            file.is_absolute() or PureWindowsPath(decoded).drive or
            "\\" in decoded or "\x00" in decoded or
            any(x in {"", ".", ".."} for x in decoded.split("/"))):
        reject("native")
    actual = root / file
    if not actual.resolve().is_relative_to(root.resolve()):
        reject("native")
    if any(p.is_symlink() for p in (actual, *actual.parents) if p != root and p.is_relative_to(root)):
        reject("native")
    return actual


def validate_glb(file, max_bytes):
    size = require_file(file, max_bytes)
    with file.open("rb") as f:
        magic, version, length, json_length, chunk_kind = struct.unpack("<4sIIII", f.read(20))
        if (magic != b"glTF" or version != 2 or length != size or chunk_kind != 0x4E4F534A or
                json_length < 2 or json_length % 4 or 20 + json_length > size):
            reject("native")
        if external_resources(json.loads(f.read(json_length))):
            reject("native")


def package_gltf(gltf, root, output, max_bytes, max_files):
    total = require_file(gltf, max_bytes)
    uris = external_resources(json.loads(gltf.read_bytes()))
    if len(uris) + 1 > max_files:
        reject("outputLimit")
    resources = {gltf}
    for uri in uris:
        member = safe_output_uri(uri, root)
        if member in resources:
            continue
        resources.add(member)
        total += require_file(member, max_bytes)
        if total > max_bytes:
            reject("outputLimit")
    with ZipFile(output, mode="x", compression=ZIP_DEFLATED, compresslevel=3, allowZip64=False) as archive:
        for member in sorted(resources):
            archive.write(member, member.relative_to(root).as_posix())
    require_file(output, max_bytes)


def run(scratch, request):
    root = scratch / "export"
    root.mkdir()
    targets = export_objects(request)
    require_readable_images(targets, request["applyModifiers"])
    scope_collection = native_scope_collection(targets)

    glb = request["format"] == "GLB"
    output = root / ("scene.glb" if glb else "scene.gltf")
    status = bpy.ops.export_scene.gltf(
        filepath=str(output), check_existing=False,
        export_format="GLB" if glb else "GLTF_SEPARATE",
        use_active_scene=True, use_selection=request["scope"] == "SELECTED",
        collection=scope_collection,
        export_apply=request["applyModifiers"], export_cameras=True, export_lights=True,
        export_keep_originals=False, export_texture_dir="textures" if not glb else "",
        will_save_settings=False,
    )
    if status != {"FINISHED"}:
        reject("native")
    if glb:
        validate_glb(output, request["maxBytes"])
    else:
        package_gltf(output, root, scratch / "scene.gltf.zip", request["maxBytes"], request["maxFiles"])


def main():
    scratch = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    result = scratch / "result.json"
    try:
        request = json.loads((scratch / "request.json").read_text(encoding="utf-8"))
        run(scratch, request)
    except ExportRejected as error:
        result.write_text(json.dumps({"ok": False, "reason": str(error)}), encoding="utf-8")
    except Exception:
        # Don't surface Blender stderr, absolute paths or source-dependent exceptions.
        result.write_text('{"ok":false,"reason":"native"}', encoding="utf-8")
    else:
        result.write_text('{"ok":true}', encoding="utf-8")


if __name__ == "__main__":
    main()
