"""Independent Blender 4.3.2 fixture, direct exporter, and native importer.

This program does not import the server or browser implementation.
Usage: blender -b -Y --python-exit-code 13 --python FILE -- create OUTPUT.blend
       blender -b -Y INPUT.blend --python-exit-code 13 --python FILE -- direct OUTPUT [GLB|GLTF] [SCENE|SELECTED] [true|false] [NAMES...]
       blender -b -Y --python-exit-code 13 --python FILE -- inspect INPUT OUTPUT.json
"""
from pathlib import Path, PurePosixPath
import json
import struct
import sys
import zipfile

import bpy


CHILD = "选择纹理 Child"
PARENT = "Fixture Parent"
DECOY = "SavedSelectionDecoy"
SECOND = "OtherSceneSentinel"
CAMERA = "Fixture Camera"
LIGHT = "Fixture Light"
CROSS_PARENT = "Foreign Scene Parent Mesh"
CROSS_CHILD = "Active Cross-Scene Child"


def make_mesh(scene, name, verts, faces):
    mesh = bpy.data.meshes.new(name + " Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    return ob


def create(dest):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Active Export Fixture"
    parent = bpy.data.objects.new(PARENT, None)
    scene.collection.objects.link(parent)
    parent.location = (2.5, -3.125, 1.75)
    parent.rotation_euler = (.17, -.25, .34)
    parent.scale = (1.3, .8, 1.12)
    child = make_mesh(scene, CHILD, [(1., 0., 0.), (2., 0., 0.), (2., 1., 0.), (1., 1., 0.)], [(0, 1, 2, 3)])
    child.parent = parent
    child.location = (.5, 0., .25)
    child.rotation_euler = (.02, .10, -.05)
    child.scale = (1., 1.2, .95)
    uv = child.data.uv_layers.new(name="NonAffine UV")
    for entry, pair in zip(uv.uv, [(0.05, .11), (.89, .02), (.96, .75), (.08, .87)]):
        entry.vector = pair
    modifier = child.modifiers.new("Native X Mirror", "MIRROR")
    modifier.use_axis = (True, False, False)
    modifier.use_mirror_merge = False

    # Save a real textured image, then embed it. The original is removed
    # after save, so an exporter cannot accidentally pass on filesystem access.
    image_path = dest.parent / "Packed Source Texture.png"
    generated = bpy.data.images.new("Packing Origin", width=2, height=2, alpha=True)
    generated.pixels[:] = [1., .0, .0, 1., .0, 1., .0, 1., .0, .0, 1., 1., .9, .7, .2, 1.]
    generated.filepath_raw = str(image_path)
    generated.file_format = "PNG"
    generated.save()
    image = bpy.data.images.load(str(image_path), check_existing=False)
    image.name = "Packed Source Texture.png"
    image.pack()
    assert image.packed_file and image.size[:] == (2, 2)
    bpy.data.images.remove(generated)
    mat = bpy.data.materials.new("Fixture Textured Material")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = .36
    bsdf.inputs["Metallic"].default_value = .23
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Closest"
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    child.data.materials.append(mat)

    decoy = make_mesh(scene, DECOY, [(0., 0., 0.), (0., 2., 0.), (0., 0., 3.)], [(0, 1, 2)])
    decoy.location = (-4., 3., 10.)
    camera = bpy.data.objects.new(CAMERA, bpy.data.cameras.new("Fixture Projection"))
    camera.location = (2., -5., 6.)
    camera.rotation_euler = (.65, 0., .35)
    scene.collection.objects.link(camera)
    scene.camera = camera
    light = bpy.data.objects.new(LIGHT, bpy.data.lights.new("Fixture Point", "POINT"))
    light.location = (.5, -1., 2.)
    light.data.energy = 18.
    scene.collection.objects.link(light)
    scene2 = bpy.data.scenes.new("Unrelated Scene")
    make_mesh(scene2, SECOND, [(0., 0., 0.), (3., 0., 0.), (0., 2., 0.)], [(0, 1, 2)])
    assert not child.select_get() and not parent.select_get()
    decoy.select_set(True)
    bpy.context.view_layer.objects.active = decoy
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
    image_path.unlink()
    assert dest.is_file()


def make_missing_texture(dest):
    image = bpy.data.images.get("Packed Source Texture.png")
    assert image and image.packed_file
    image.unpack(method="REMOVE")
    assert not image.packed_file
    image.filepath = "//intentionally-absent-io01-texture.png"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def make_cross_scene(dest):
    scene = bpy.context.scene
    assert scene.name == "Active Export Fixture"
    other = bpy.data.scenes["Unrelated Scene"]
    foreign_child = bpy.data.objects[SECOND]
    assert foreign_child not in list(scene.objects)
    foreign_child.parent = bpy.data.objects[PARENT]
    foreign_parent = make_mesh(other, CROSS_PARENT,
                               [(0., 0., 0.), (1.25, 0., 0.), (0., 2., 0.)], [(0, 1, 2)])
    foreign_parent.location = (8., -4., 2.)
    active_child = make_mesh(scene, CROSS_CHILD,
                             [(0., 0., 0.), (1.5, 0., 0.), (0., .75, 0.)], [(0, 1, 2)])
    active_child.parent = foreign_parent
    active_child.location = (1.5, 2., -3.)
    assert foreign_parent not in list(scene.objects)
    assert active_child not in list(other.objects)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def direct(dest, fmt, scope, apply, names):
    assert bpy.data.filepath
    scene = bpy.context.scene
    layer = bpy.context.view_layer
    assert scene.name == "Active Export Fixture"
    assert [ob.name for ob in bpy.context.selected_objects] == [DECOY]
    for ob in layer.objects:
        ob.select_set(False)
    picked = []
    for name in names:
        ob = layer.objects.get(name)
        assert ob is not None
        ob.select_set(True)
        picked.append(ob)
    layer.objects.active = picked[0] if picked else None
    assert ({ob.name for ob in bpy.context.selected_objects} == set(names))
    assert bpy.ops.export_scene.gltf(
        filepath=str(dest),
        check_existing=False,
        export_format="GLB" if fmt == "GLB" else "GLTF_SEPARATE",
        use_selection=scope == "SELECTED",
        use_active_scene=True,
        export_apply=(apply == "true"),
        export_cameras=True,
        export_lights=True,
        will_save_settings=False,
    ) == {"FINISHED"}
    assert dest.is_file()


def _decode_glb(path):
    data = path.read_bytes()
    assert len(data) >= 20
    magic, v, size = struct.unpack_from("<4sII", data)
    assert magic == b"glTF" and v == 2 and size == len(data)
    n, kind = struct.unpack_from("<I4s", data, 12)
    assert kind == b"JSON" and len(data) >= 20 + n
    return json.loads(data[20:20+n].decode("utf8"))


def _unpack_files(file, dest):
    with zipfile.ZipFile(file) as z:
        files = []
        for record in z.infolist():
            name = record.filename
            rel = PurePosixPath(name)
            assert (not rel.is_absolute() and ".." not in rel.parts and "\\" not in name and ":" not in name
                    and name and not (record.external_attr >> 16) & 0o170000 == 0o120000), name
            if record.is_dir():
                continue
            assert name not in files, name
            files.append(name)
            local = dest / rel
            local.parent.mkdir(parents=True, exist_ok=True)
            local.write_bytes(z.read(record))
        models = [dest / name for name in files if name.endswith(".gltf")]
        assert len(models) == 1 and any(n.endswith(".bin") for n in files), files
        return models[0], sorted(files)


def _rounded(seq, n=6):
    return [round(float(x), n) for x in seq]


def inspect(asset, output):
    source = asset
    files = None
    if asset.suffix.lower() == ".zip":
        source, files = _unpack_files(asset, output.parent / (output.stem + "-unzipped"))
    if source.suffix.lower() == ".glb":
        doc = _decode_glb(source)
    else:
        doc = json.loads(source.read_text())
        for section in ["buffers", "images"]:
            for entry in doc.get(section, []):
                if "uri" in entry:
                    assert not entry["uri"].startswith("data:"), entry
                    from urllib.parse import unquote
                    uri = PurePosixPath(unquote(entry["uri"]))
                    assert not uri.is_absolute() and ".." not in uri.parts, entry
                    assert (source.parent / uri).is_file(), entry
    assert doc.get("asset", {}).get("version") == "2.0"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(source)) == {"FINISHED"}
    bpy.context.view_layer.update()
    objects = {}
    for ob in bpy.context.scene.objects:
        if ob.type != "MESH":
            continue
        mesh = ob.data
        mesh.calc_loop_triangles()
        rows = []
        for tri in mesh.loop_triangles:
            vertices = [_rounded(ob.matrix_world @ mesh.vertices[i].co) for i in tri.vertices]
            uv = [_rounded(mesh.uv_layers.active.uv[i].vector) for i in tri.loops] if mesh.uv_layers.active else []
            rows.append({"world": vertices, "uv": uv, "material": tri.material_index})
        mats = []
        for material in mesh.materials:
            out = {"name": material.name}
            if material.use_nodes:
                for node in material.node_tree.nodes:
                    if node.type == "BSDF_PRINCIPLED":
                        out["roughness"] = round(float(node.inputs["Roughness"].default_value), 6)
                        out["metallic"] = round(float(node.inputs["Metallic"].default_value), 6)
                    if node.type == "TEX_IMAGE" and node.image:
                        out["imageSize"] = list(node.image.size)
                        out["pixels"] = _rounded(node.image.pixels[:])
            mats.append(out)
        objects[ob.name] = dict(
            matrix=[_rounded(row) for row in ob.matrix_world],
            triangles=rows,
            materials=mats,
            parent=ob.parent.name if ob.parent else None,
        )
    summary = dict(
        blender=bpy.app.version_string, version=doc["asset"]["version"],
        generator=doc["asset"].get("generator"),
        objectReports=objects, nodes=[d.get("name") for d in doc.get("nodes", [])],
        scenes=[d.get("name") for d in doc.get("scenes", [])],
        materialCount=len(doc.get("materials", [])),
        imageCount=len(doc.get("images", [])),
        cameraCount=len(doc.get("cameras", [])),
        lightCount=len(doc.get("extensions", {}).get("KHR_lights_punctual", {}).get("lights", [])),
        images=[dict(uri="uri" in d, bufferView="bufferView" in d, mimeType=d.get("mimeType")) for d in doc.get("images", [])],
        bundleFiles=files,
    )
    output.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")


def main():
    action, *args = sys.argv[sys.argv.index("--")+1:]
    if action == "create":
        create(Path(args[0]).resolve())
    elif action == "make-missing":
        make_missing_texture(Path(args[0]).resolve())
    elif action == "make-cross":
        make_cross_scene(Path(args[0]).resolve())
    elif action == "direct":
        direct(Path(args[0]).resolve(), *args[1:4], args[4:])
    elif action == "inspect":
        inspect(*(Path(p).resolve() for p in args))
    else:
        raise RuntimeError(action)


if __name__ == "__main__":
    main()
