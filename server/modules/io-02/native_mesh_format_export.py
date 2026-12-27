"""OBJ/FBX native export in a disposable process, without changing the archive."""
import json
from pathlib import Path, PurePosixPath, PureWindowsPath
import re
import shutil
import sys
from zipfile import ZIP_DEFLATED, ZipFile

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "io-01"))
from native_gltf_export import (ExportRejected, reject, export_objects, native_scope_collection,
                                used_materials, material_images, require_file)


EXTENSIONS = {
    "BMP": ".bmp", "IRIS": ".rgb", "PNG": ".png", "JPEG": ".jpg",
    "JPEG2000": ".jp2", "TARGA": ".tga", "TARGA_RAW": ".tga",
    "CINEON": ".cin", "DPX": ".dpx", "OPEN_EXR_MULTILAYER": ".exr",
    "OPEN_EXR": ".exr", "HDR": ".hdr", "TIFF": ".tiff", "WEBP": ".webp",
    "DDS": ".dds",
}


def selected_images(targets, apply):
    images = set()
    for mat in used_materials(targets, apply):
        images.update(material_images(mat))
    return sorted(images, key=lambda img: img.name_full)


def image_extension(image):
    suffix = Path(image.filepath_raw or image.filepath).suffix.lower()
    if re.fullmatch(r"\.[a-z0-9]{1,7}", suffix):
        return suffix
    return EXTENSIONS.get(image.file_format, ".png")


def stage_images(targets, request, scratch):
    """Native OBJ doesn't copy packed images. Materialize texture files privately."""
    images = selected_images(targets, request["applyModifiers"])
    maximum = request["maxBytes"]
    source_dir = scratch / "textures-source"
    source_dir.mkdir()
    total = 0
    for index, image in enumerate(images):
        if image.source == "TILED":
            reject("packedUDIM")
        if image.source not in {"FILE", "GENERATED"}:
            reject("unsupportedTexture")

        # Native exporter COPY writes the basename; reserve unique portable
        # names so textures with the same source basename can't collide.
        name = Path(image.filepath_raw or image.name).stem
        name = re.sub(r"[^A-Za-z0-9_-]+", "-", name).strip("-")[:32] or "image"
        extension = image_extension(image)
        staged = source_dir / f"tex-{index:04d}-{name}{extension}"
        if index >= request["maxFiles"]:
            reject("outputLimit")
        try:
            if image.packed_file or image.packed_files:
                if not image.packed_file or len(image.packed_files) > 1:
                    reject("unsupportedTexture")
                content = image.packed_file.data
                if not content:
                    reject("missingTexture")
                if total + len(content) > maximum:
                    reject("outputLimit")
                staged.write_bytes(content)
                # REMOVE removes the packed copy in memory without writing
                # the original file. Native FBX reads the now staged file.
                image.unpack(method="REMOVE")
            elif image.source == "GENERATED" or image.is_dirty:
                extension = ".png"
                staged = staged.with_suffix(extension)
                image.file_format = "PNG"
                image.save(filepath=str(staged))
            else:
                raw = image.filepath_raw or image.filepath
                if not raw:
                    reject("missingTexture")
                actual = Path(bpy.path.abspath(raw, library=image.library))
                if not actual.is_file():
                    reject("missingTexture")
                size = actual.stat().st_size
                if not size:
                    reject("missingTexture")
                if total + size > maximum:
                    reject("outputLimit")
                shutil.copyfile(actual, staged)
            size = require_file(staged, maximum)
            total += size
            if total > maximum:
                reject("outputLimit")
            image.filepath_raw = str(staged)
            if image.source != "FILE":
                image.source = "FILE"
            image.reload()
            if image.size[0] <= 0 or image.size[1] <= 0:
                reject("missingTexture")
        except ExportRejected:
            raise
        except OSError:
            reject("missingTexture")
        except Exception:
            reject("unsupportedTexture")


def native_fbx_without_material_records(output, **kwargs):
    """Filter native FBX serialization data AFTER modifier evaluation.

    Deleting Blender material IDs before evaluation can change geometry
    driven by Geometry Nodes' material selection. The native extractor,
    cage, modifier evaluation, transforms, UV and skin remain unchanged;
    only material/image/texture records, face links and definitions are
    excluded from the native writer. Fail closed if its data contract
    changes; validate the written file independently.
    """
    from io_scene_fbx import export_fbx_bin as fbx
    original = fbx.fbx_data_from_scene

    def filtered(*args, **inner):
        native = original(*args, **inner)
        required = {"data_materials", "data_textures", "data_videos", "mesh_material_indices",
                    "connections", "templates", "templates_users"}
        if not required.issubset(native._fields):
            reject("materialOmission")
        discarded = {fbx.get_fbx_uuid_from_key(value[0])
                     for kind in (native.data_materials, native.data_textures, native.data_videos)
                     for value in kind.values()}
        templates = {key: value for key, value in native.templates.items()
                     if key not in {b"Material", b"TextureFile", b"Video"}}
        return native._replace(
            data_materials={}, data_textures={}, data_videos={}, mesh_material_indices={},
            connections=[row for row in native.connections
                         if row[1] not in discarded and row[2] not in discarded],
            templates=templates, templates_users=sum(t.nbr_users for t in templates.values()),
        )

    try:
        fbx.fbx_data_from_scene = filtered
        return bpy.ops.export_scene.fbx(filepath=str(output), check_existing=False,
                                        embed_textures=False, **kwargs)
    except ExportRejected:
        raise
    except Exception:
        reject("materialOmission")
    finally:
        fbx.fbx_data_from_scene = original


def safe_member(root, value):
    parts = value.replace("\\", "/").split("/")
    p = PurePosixPath(value)
    if (not value or p.is_absolute() or PureWindowsPath(value).drive or
            "\\" in value or "\0" in value or any(x in ("", ".", "..") for x in parts)):
        reject("native")
    member = root / p
    if not member.resolve().is_relative_to(root.resolve()):
        reject("native")
    if any(x.is_symlink() for x in (member, *member.parents)
           if x != root and x.is_relative_to(root)):
        reject("native")
    return member


def repair_obj_material_resets(obj, mtls, maximum):
    """Repair native OBJ's sticky usemtl state without changing face geometry.

    Blender emits no usemtl for a material-free object and blank usemtl for
    a null material slot. OBJ's selection is sticky across o/g boundaries,
    so a preceding textured surface can otherwise mis-texture these faces.
    Use a collision-free explicitly neutral material only for such faces.
    """
    names = set()
    for mtl in mtls:
        require_file(mtl, maximum)
        with mtl.open("r", encoding="utf-8", errors="strict") as stream:
            names.update(line[7:].strip() for line in stream if line.startswith("newmtl "))
    if not names:
        return
    name = "IO02_Unassigned"
    index = 0
    while name in names:
        index += 1
        name = "IO02_Unassigned_" + str(index)
    neutral = "usemtl " + name + "\n"
    changed = False
    pending_object = True
    rewrite = obj.with_suffix(".obj.rewrite")
    with obj.open("r", encoding="utf-8", newline="") as src, \
            rewrite.open("x", encoding="utf-8", newline="") as dest:
        for line in src:
            if line.startswith("o "):
                pending_object = True
            elif line.startswith("usemtl "):
                pending_object = False
                if not line[7:].strip():
                    line = neutral
                    changed = True
            elif line.startswith("f ") and pending_object:
                dest.write(neutral)
                pending_object = False
                changed = True
            dest.write(line)
    if changed:
        require_file(rewrite, maximum)
        rewrite.replace(obj)
        with sorted(mtls)[0].open("a", encoding="utf-8") as mtl:
            mtl.write("\nnewmtl " + name +
                      "\nKa 0.0 0.0 0.0\nKd 0.8 0.8 0.8\nKs 0.0 0.0 0.0\nd 1.0\nillum 1\n")
    else:
        rewrite.unlink()


def package_obj(root, artifact, request):
    maximum = request["maxBytes"]
    obj = root / "scene.obj"
    total = require_file(obj, maximum)
    members = {obj}
    mtls = set()
    with obj.open("r", encoding="utf-8", errors="strict") as file:
        for line in file:
            if line.startswith("mtllib "):
                if not request["exportMaterials"]:
                    reject("materialOmission")
                mtl = safe_member(root, line[7:].strip())
                mtls.add(mtl)
            if not request["exportMaterials"] and line.startswith("usemtl "):
                reject("materialOmission")

    if request["exportMaterials"] and mtls:
        repair_obj_material_resets(obj, mtls, maximum)
        total = require_file(obj, maximum)

    for mtl in mtls:
        total += require_file(mtl, maximum)
        members.add(mtl)
        with mtl.open("r", encoding="utf-8", errors="strict") as file:
            for line in file:
                fields = line.split()
                if not fields:
                    continue
                keyword = fields[0].lower()
                if keyword.startswith("map_") or keyword in {"bump", "disp", "decal", "refl", "norm"}:
                    # Staged names are portable and contain no spaces; the
                    # native writer's final field is the relative image path.
                    img = safe_member(mtl.parent, fields[-1])
                    if img not in members:
                        total += require_file(img, maximum)
                        members.add(img)
                    if total > maximum or len(members) > request["maxFiles"]:
                        reject("outputLimit")

    if total > maximum or len(members) > request["maxFiles"]:
        reject("outputLimit")
    with ZipFile(artifact, "x", compression=ZIP_DEFLATED, compresslevel=3, allowZip64=False) as archive:
        for member in sorted(members):
            archive.write(member, member.relative_to(root).as_posix())
    require_file(artifact, maximum)


def validate_fbx(file, request):
    require_file(file, request["maxBytes"])
    # Blender's own FBX parser verifies the binary artifact, including the
    # material-off guarantee and that native embedded Video has actual bytes.
    from io_scene_fbx.parse_fbx import parse
    root, version = parse(str(file))
    if version < 7000:
        reject("native")
    for container in root.elems:
        if container.id != b"Objects":
            continue
        for obj in container.elems:
            if not request["exportMaterials"] and obj.id in {b"Material", b"Video", b"Texture"}:
                reject("materialOmission")
            if request["exportMaterials"] and obj.id == b"Video":
                contents = [row for row in obj.elems if row.id == b"Content"]
                if not contents or not contents[0].props or not contents[0].props[0]:
                    reject("missingTexture")


def run(scratch, request):
    root = scratch / "export"
    root.mkdir()
    targets = export_objects(request)
    scope = native_scope_collection(targets)
    apply = request["applyModifiers"]
    materials = request["exportMaterials"]
    scale = request["globalScale"]
    forward = request["axisForward"]
    up = request["axisUp"]
    if materials:
        stage_images(targets, request, scratch)

    def obj_axis(value):
        return "NEGATIVE_" + value[1] if value.startswith("-") else value

    if request["format"] == "OBJ":
        output = root / "scene.obj"
        status = bpy.ops.wm.obj_export(
            filepath=str(output), check_existing=False,
            export_selected_objects=request["scope"] == "SELECTED", collection=scope,
            apply_modifiers=apply, global_scale=scale,
            forward_axis=obj_axis(forward), up_axis=obj_axis(up),
            export_materials=materials, path_mode="COPY",
        )
        if status != {"FINISHED"}:
            reject("native")
        package_obj(root, scratch / "scene.obj.zip", request)
    else:
        output = root / "scene.fbx"
        options = dict(
            use_selection=request["scope"] == "SELECTED", collection=scope,
            global_scale=scale, axis_forward=forward, axis_up=up,
            use_mesh_modifiers=apply, path_mode="COPY",
        )
        if materials:
            status = bpy.ops.export_scene.fbx(filepath=str(output), check_existing=False,
                                              embed_textures=True, **options)
        else:
            status = native_fbx_without_material_records(output, **options)
        if status != {"FINISHED"}:
            reject("native")
        validate_fbx(output, request)


def main():
    scratch = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    result = scratch / "result.json"
    try:
        request = json.loads((scratch / "request.json").read_text(encoding="utf-8"))
        run(scratch, request)
    except ExportRejected as error:
        result.write_text(json.dumps({"ok": False, "reason": str(error)}), encoding="utf-8")
    except Exception:
        result.write_text('{"ok":false,"reason":"native"}', encoding="utf-8")
    else:
        result.write_text('{"ok":true}', encoding="utf-8")


if __name__ == "__main__":
    main()
