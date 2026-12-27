"""Independent Blender OBJ/FBX fixture/exporter/importer. No server imports."""
from pathlib import Path, PurePosixPath
import json
import re
import sys
import zipfile

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "io-01"))
import verify_native_gltf_export as base

HIDDEN = "Hidden Active Mesh"
LOCKED = "Unselectable Active Mesh"


def axis_obj(axis):
    return "NEGATIVE_" + axis[1:] if axis.startswith("-") else axis.lstrip("+")


def cross(dest):
    base.make_cross_scene(dest)
    scene = bpy.context.scene
    hidden = base.make_mesh(scene, HIDDEN, [(0,0,0),(1,0,0),(0,1,0)], [(0,1,2)])
    hidden.location = (0,8,0)
    hidden.hide_set(True)
    locked = base.make_mesh(scene, LOCKED, [(0,0,0),(1,0,0),(0,1,0)], [(0,1,2)])
    locked.location = (0,9,0)
    locked.hide_select = True
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def make_mixed(dest):
    scene = bpy.context.scene
    ob = base.make_mesh(scene, "Mixed Slot Fixture",
        [(0,0,0),(1,0,0),(0,1,0),(3,0,0),(4,0,0),(3,1,0)], [(0,1,2),(3,4,5)])
    mat = bpy.data.materials["Fixture Textured Material"]
    ob.data.materials.append(mat)
    ob.data.materials.append(mat)
    ob.material_slots[1].material = None
    assert ob.material_slots[1].material is None
    ob.data.polygons[0].material_index = 0
    ob.data.polygons[1].material_index = 1
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def make_gn(dest):
    scene = bpy.context.scene
    ob = base.make_mesh(scene, "Material Driven GN",
        [(0,0,0),(1,0,0),(0,1,0),(3,0,0),(4,0,0),(3,1,0)], [(0,1,2),(3,4,5)])
    material = bpy.data.materials["Fixture Textured Material"]
    other = bpy.data.materials.new("Fixture Unselected Material")
    ob.data.materials.append(other)
    ob.data.materials.append(material)
    ob.data.polygons[0].material_index = 0
    ob.data.polygons[1].material_index = 1
    ng = bpy.data.node_groups.new("Select faces by material", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    input_node=ng.nodes.new("NodeGroupInput")
    output_node=ng.nodes.new("NodeGroupOutput")
    select=ng.nodes.new("GeometryNodeMaterialSelection")
    select.inputs["Material"].default_value=material
    separate=ng.nodes.new("GeometryNodeSeparateGeometry")
    separate.domain="FACE"
    ng.links.new(input_node.outputs["Geometry"],separate.inputs["Geometry"])
    ng.links.new(select.outputs["Selection"],separate.inputs["Selection"])
    ng.links.new(separate.outputs["Selection"],output_node.inputs["Geometry"])
    modifier=ob.modifiers.new("Material evaluated filter", "NODES")
    modifier.node_group=ng
    bpy.context.view_layer.update()
    evaluated=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=evaluated.to_mesh()
    assert len(mesh.polygons)==1
    assert all(v.co.x>=3 for v in mesh.vertices)
    evaluated.to_mesh_clear()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def inspect_slots(asset, output):
    if asset.suffix == ".zip":
        asset, _ = unpack(asset, output.parent/(output.stem+"-unzip"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.obj_import(filepath=str(asset))
    bpy.context.view_layer.update()
    result = {}
    for ob in bpy.context.scene.objects:
        if ob.type != "MESH":
            continue
        faces = []
        for p in ob.data.polygons:
            mat = ob.data.materials[p.material_index] if p.material_index<len(ob.data.materials) else None
            image_count = len([n for n in mat.node_tree.nodes if n.type=="TEX_IMAGE" and n.image]) if mat and mat.use_nodes else 0
            centroid = ob.matrix_world @ p.center
            faces.append({"x":round(centroid.x,3),"imageNodes":image_count})
        result[ob.name] = sorted(faces,key=lambda row:row["x"])
    output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")


def direct(dest, fmt, scope, apply, scale, forward, up, materials, names):
    layer = bpy.context.view_layer
    for ob in layer.objects:
        ob.select_set(False)
    for name in names:
        layer.objects[name].select_set(True)
    layer.objects.active = layer.objects[names[0]] if names else None
    assert {o.name for o in bpy.context.selected_objects} == set(names)
    if materials == "true":
        # Stock OBJ does not write an already-packed image. Materialize exact
        # image bytes in this isolated oracle directory before native export.
        if fmt == "OBJ":
            for img in bpy.data.images:
                if img.packed_file:
                    path = dest.parent / "oracle-image-source" / img.name
                    path.parent.mkdir(exist_ok=True)
                    path.write_bytes(bytes(img.packed_file.data))
                    img.unpack(method="REMOVE")
                    img.filepath = str(path)
                    img.reload()
    elif fmt == "FBX":
        # FBX offers no native material checkbox. Independent oracle removes
        # material slots only in disposable Blender memory.
        for ob in bpy.context.scene.objects:
            if ob.type == "MESH":
                ob.data.materials.clear()
    if fmt == "OBJ":
        status = bpy.ops.wm.obj_export(filepath=str(dest), check_existing=False,
            export_selected_objects=scope=="SELECTED", apply_modifiers=apply=="true",
            global_scale=float(scale), forward_axis=axis_obj(forward), up_axis=axis_obj(up),
            export_materials=materials=="true", path_mode="COPY")
    else:
        status = bpy.ops.export_scene.fbx(filepath=str(dest), check_existing=False,
            use_selection=scope=="SELECTED", use_mesh_modifiers=apply=="true",
            global_scale=float(scale), axis_forward=forward.lstrip("+"), axis_up=up.lstrip("+"),
            path_mode="COPY", embed_textures=materials=="true")
    assert status == {"FINISHED"}, status
    assert dest.is_file()


def unpack(asset, dest):
    files=[]
    with zipfile.ZipFile(asset) as z:
        for rec in z.infolist():
            rel=PurePosixPath(rec.filename)
            assert not rel.is_absolute() and ".." not in rel.parts and "\\" not in rec.filename and ":" not in rec.filename
            assert not (rec.external_attr >> 16) & 0o170000 == 0o120000
            if rec.is_dir():
                continue
            assert rec.filename not in files
            files.append(rec.filename)
            target=dest/rel
            target.parent.mkdir(exist_ok=True,parents=True)
            target.write_bytes(z.read(rec))
    objs=[x for x in files if x.lower().endswith(".obj")]
    assert len(objs)==1
    return dest/objs[0], sorted(files)


def rounded(seq):
    return [round(float(x),5) for x in seq]


def inspect(asset, output, fmt, forward, up):
    files=None
    if asset.suffix==".zip":
        asset,files=unpack(asset,output.parent/(output.stem+"-unzip"))
    if fmt=="OBJ":
        obj_text=asset.read_text(encoding="utf8")
        # The OBJ references only bundled MTL; MTL diffuse map uses a
        # local bundled resource, and Blender must import the latter.
        mtl=[]
        for row in obj_text.splitlines():
            if row.startswith("mtllib "):
                lib=(asset.parent/row[7:].strip())
                assert lib.is_file()
                mtl.append(lib.name)
        info={"mtlReferences":mtl}
    else:
        assert asset.read_bytes()[:23]==b"Kaydara FBX Binary  \x00\x1a\x00"
        info={}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if fmt=="OBJ":
        assert bpy.ops.wm.obj_import(filepath=str(asset), forward_axis=axis_obj(forward), up_axis=axis_obj(up)) == {"FINISHED"}
    else:
        assert bpy.ops.import_scene.fbx(filepath=str(asset), use_anim=False) == {"FINISHED"}
    bpy.context.view_layer.update()
    reports={}
    for ob in bpy.context.scene.objects:
        if ob.type!="MESH":
            continue
        mesh=ob.data
        # Canonical face rows by oriented cycle, preserving per-corner UV.
        # OBJ names may sanitize spaces; compare direct output plus stable
        # ASCII sentinel subset rather than hardcode source Unicode mapping.
        faces=[]
        for poly in mesh.polygons:
            rows=[]
            for li in poly.loop_indices:
                v=rounded(ob.matrix_world @ mesh.vertices[mesh.loops[li].vertex_index].co)
                uv=rounded(mesh.uv_layers.active.uv[li].vector) if mesh.uv_layers.active else []
                rows.append([v,uv])
            rotations=[rows[k:]+rows[:k] for k in range(len(rows))]
            faces.append(min(rotations))
        mats=[]
        for material in mesh.materials:
            if not material:
                continue
            images=[]
            if material.use_nodes:
                for node in material.node_tree.nodes:
                    if node.type=="TEX_IMAGE" and node.image:
                        img=node.image
                        images.append({"size":list(img.size),"pixels":rounded(img.pixels[:])})
            mats.append({"name":material.name,"images":images})
        reports[ob.name]={"faces":sorted(faces),"materials":mats,"parent":ob.parent.name if ob.parent else None,
                          "matrix":[rounded(row) for row in ob.matrix_world]}
    output.write_text(json.dumps(dict(blender=bpy.app.version_string, objects=reports, files=files, **info), ensure_ascii=False,indent=2)+"\n")


def main():
    action,*args=sys.argv[sys.argv.index("--")+1:]
    if action=="create":
        base.create(Path(args[0]).resolve())
    elif action=="cross":
        cross(Path(args[0]).resolve())
    elif action=="gn":
        make_gn(Path(args[0]).resolve())
    elif action=="mixed":
        make_mixed(Path(args[0]).resolve())
    elif action=="inspect-slots":
        inspect_slots(Path(args[0]).resolve(),Path(args[1]).resolve())
    elif action=="missing":
        base.make_missing_texture(Path(args[0]).resolve())
    elif action=="direct":
        direct(Path(args[0]).resolve(),*args[1:8],args[8:])
    elif action=="inspect":
        inspect(Path(args[0]).resolve(),Path(args[1]).resolve(),*args[2:])
    else:
        raise RuntimeError(action)


if __name__=="__main__":
    main()
