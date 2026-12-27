"""Independent MAT-21 native Base Color texture acceptance.

blender -b --factory-startup --python-exit-code 1 --python test/modules/mat-21/verify_native_base_color_texture.py

Fixtures are locally generated, not fetched. MAT21_MODULE can select another
independent server worktree. Tests exercise Blender native graph/archive data,
not the as-yet unwired production HTTP or browser route.
"""
import hashlib
import base64
import importlib.util
import os
from pathlib import Path
import struct
import tempfile
import zlib

import bpy

ROOT=Path(__file__).resolve().parents[3]
MODULE=Path(os.environ.get("MAT21_MODULE",ROOT / "server/modules/mat-21/base_color_texture.py"))
spec=importlib.util.spec_from_file_location("mat21_leaf",MODULE)
leaf=importlib.util.module_from_spec(spec)
spec.loader.exec_module(leaf)


def chunk(kind,data):
    return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data))


def png(width,height,rows):
    assert len(rows)==height and all(len(row)==width*4 for row in rows)
    raw=b"".join(b"\0"+bytes(row) for row in rows)
    return (b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",width,height,8,6,0,0,0))
            +chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))


def generate(directory):
    directory.mkdir()
    first=directory/"彩色 Texture.png"
    first.write_bytes(png(3,2,[
        (250,20,41,255,0,210,40,169,20,31,230,64),
        (230,140,16,0,36,180,230,255,223,19,160,203),
    ]))
    second=directory/"Second.PNG"
    second.write_bytes(png(2,3,[
        (230,50,32,200,60,113,220,73),
        (230,230,11,0,90,65,206,255),
        (115,8,55,179,100,190,140,43),
    ]))
    third=directory/"Third texture.JPG"
    image=bpy.data.images.new("Temporary JPEG fixture",width=4,height=3)
    image.pixels.foreach_set([component for y in range(3) for x in range(4)
                               for component in (x/4,y/3,(x+y+1)/10,1)])
    image.filepath_raw=str(third)
    image.file_format="JPEG"
    image.save()
    bpy.data.images.remove(image)
    return first,second,third


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_hash(path):
    return sha(Path(path).read_bytes())


def plain(value):
    if isinstance(value,(str,int,float,bool,type(None))):
        return value
    try:
        return tuple(plain(x) for x in value)
    except TypeError:
        if isinstance(value,bpy.types.ID):
            return (value.bl_rna.identifier,value.name)
        return str(value)


def socket_state(socket):
    return (socket.identifier,socket.name,socket.bl_idname,
            plain(getattr(socket,"default_value",None)))


def node_state(node):
    img=getattr(node,"image",None)
    return (node.name,node.bl_idname,node.label,tuple(node.location),node.mute,node.select,
            node.parent.name if node.parent else None,node.width,node.height,
            tuple(socket_state(s) for s in node.inputs),
            tuple(socket_state(s) for s in node.outputs),
            img.name if img else None,
            getattr(node,"interpolation",None),getattr(node,"projection",None),
            getattr(node,"extension",None),getattr(node,"is_active_output",None))


def material_state(mat):
    tree=mat.node_tree
    return (
        mat.name, mat.users, mat.use_fake_user, mat.use_nodes,
        tuple(mat.diffuse_color),mat.metallic,mat.roughness,
        tuple(sorted(node_state(n) for n in tree.nodes)) if tree else None,
        tuple(sorted((ln.from_node.name,ln.from_socket.identifier,ln.to_node.name,ln.to_socket.identifier,
                      ln.is_valid) for ln in tree.links)) if tree else None,
        tree.nodes.active.name if tree and tree.nodes.active else None,
        mat.get("fixture"),
    )


def image_state(img, *, pixels=False):
    packed=img.packed_file
    return (img.name,img.users,img.use_fake_user,img.source,img.filepath,
            tuple(img.size),img.file_format,img.colorspace_settings.name if img.source=="FILE" else None,
            (packed.size,sha(packed.data)) if packed else None,
            tuple(img.pixels) if pixels else None)


def mesh_state(obj):
    mesh=obj.data
    return (
        tuple((v.index,tuple(v.co)) for v in mesh.vertices),
        tuple((e.index,tuple(e.vertices),e.use_seam,e.use_edge_sharp) for e in mesh.edges),
        tuple((p.index,tuple(p.vertices),tuple(p.loop_indices),p.material_index,p.use_smooth)
              for p in mesh.polygons),
        tuple((loop.index,loop.vertex_index,loop.edge_index) for loop in mesh.loops),
        tuple((layer.name,tuple(tuple(x.uv) for x in layer.data)) for layer in mesh.uv_layers),
        tuple((slot.link,slot.material.name if slot.material else None) for slot in obj.material_slots),
        tuple(m.name if m else None for m in mesh.materials),obj.active_material_index,
        tuple(tuple(row) for row in obj.matrix_world),obj.get("fixture"),
    )


def scene_state():
    bpy.context.view_layer.update()
    return (
        tuple(sorted((o.name,mesh_state(o)) for o in bpy.context.scene.objects if o.type=="MESH")),
        tuple(sorted(material_state(m) for m in bpy.data.materials)),
        tuple(sorted(image_state(i) for i in bpy.data.images)),
        tuple(sorted(bpy.data.objects.keys())),tuple(sorted(bpy.data.meshes.keys())),
        tuple(sorted(o.name for o in bpy.context.selected_objects)),
        bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
    )


def material(name, color):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=color
    mat["fixture"]="Unrelated material properties must be preserved"
    principled=next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    principled.inputs["Base Color"].default_value=color
    principled.inputs["Roughness"].default_value=.37
    principled.inputs["Metallic"].default_value=.21
    principled.inputs["Alpha"].default_value=.83
    # Separate real unlinked node, to expose accidental graph resets.
    node=mat.node_tree.nodes.new("ShaderNodeValue")
    node.name="Unrelated Value"
    node.outputs[0].default_value=.63
    node.location=(-430,225)
    mat.node_tree.nodes.active=principled
    return mat


def fixture(name="MAT21 Editable"):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(0,0,0),(2,0,0),(2.75,1.5,.25),(0,1,0),(3,1,.5)],
                     [],[(0,1,2,3),(1,4,2)])
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location=(1.5,-2.25,3.125)
    obj.rotation_euler=(.25,-.5,.125)
    obj.scale=(.75,1.25,1.5)
    obj["fixture"]="Retained object properties"
    uv=mesh.uv_layers.new(name="保留 UV")
    for i,corner in enumerate(uv.data):
        corner.uv=(i*.137, .91-i*.119)
    mesh.edges[0].use_seam=True
    mesh.edges[-1].use_edge_sharp=True
    mesh.polygons[1].use_smooth=True
    target=material(name+" Target",(.18,.37,.64,1))
    other=material(name+" Other",(.71,.19,.26,1))
    mesh.materials.append(target)
    mesh.materials.append(other)
    mesh.polygons[0].material_index=0
    mesh.polygons[1].material_index=1
    obj.active_material_index=0
    activate(obj)
    return obj,target,other


def activate(obj):
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.context.view_layer.update()


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")


def active_image_node(mat):
    color=principled(mat).inputs["Base Color"]
    assert len(color.links)==1
    link=color.links[0]
    assert link.from_node.type=="TEX_IMAGE" and link.from_socket.name=="Color"
    assert link.is_valid
    return link.from_node


def stable_native_graph(mat, *, omit_image=None):
    tree=mat.node_tree
    return (
        tuple(sorted(node_state(n) for n in tree.nodes if n!=omit_image)),
        tuple(sorted((ln.from_node.name,ln.from_socket.identifier,ln.to_node.name,
                      ln.to_socket.identifier,ln.is_valid)
                     for ln in tree.links if ln.from_node!=omit_image and ln.to_node!=omit_image)),
        tuple(mat.diffuse_color),mat.metallic,mat.roughness,mat.get("fixture"),
        tree.nodes.active.name if tree.nodes.active else None,
    )


def native_image_expected(path):
    img=bpy.data.images.load(str(path),check_existing=False)
    try:
        return (tuple(img.size),img.file_format,img.colorspace_settings.name if img.source=="FILE" else None,tuple(img.pixels))
    finally:
        bpy.data.images.remove(img)


def capture_packed(img,path,expected):
    assert img is not None and img.source=="FILE"
    assert img.packed_file is not None
    assert img.packed_file.data == path.read_bytes()
    assert len(img.packed_files)==1
    assert (tuple(img.size),img.file_format,img.colorspace_settings.name if img.source=="FILE" else None,tuple(img.pixels))==expected
    return image_state(img,pixels=True)


def reject(call):
    before=scene_state()
    try:
        call()
    except (ValueError,TypeError,RuntimeError) as err:
        assert str(err),repr(err)
    else:
        raise AssertionError("Invalid request accepted")
    assert scene_state()==before,"Rejected mutation changed native object/material/image graph"


def store(path):
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)=={"FINISHED"}


def reopen(path):
    assert bpy.ops.wm.open_mainfile(filepath=str(path),use_scripts=False)=={"FINISHED"}
    bpy.context.view_layer.update()


def request(obj,path,**overrides):
    result={"index":obj.active_material_index,"fromCount":len(obj.material_slots),
            "material":obj.active_material.name,"filename":path.name,
            "imageBase64":base64.b64encode(path.read_bytes()).decode("ascii")}
    result.update(overrides)
    return result


def inspect(obj):
    before=scene_state()
    result=leaf.inspect_base_color_texture(obj)
    assert scene_state()==before,"Read/preview unexpectedly changed native data"
    assert isinstance(result,dict) and {"index","fromCount","material","baseColorLinked","texture","editable","block"} <= result.keys()
    if obj.type=="MESH":
        assert result["index"]==obj.active_material_index
        assert result["fromCount"]==len(obj.material_slots)
        assert result["material"]==(obj.active_material.name if obj.active_material else None)
    return result


def assert_metadata(obj,path,expected):
    metadata=inspect(obj)
    assert metadata["baseColorLinked"] is True
    tex=metadata["texture"]
    assert isinstance(tex,dict),repr(tex)
    node=active_image_node(obj.active_material)
    img=node.image
    assert tex["nodeName"]==node.name and tex["imageName"]==img.name
    assert tex["source"]==img.source=="FILE" and tex["packed"] is True
    assert tuple(tex["dimensions"])==tuple(img.size)
    assert tex["format"]==img.file_format
    assert tex["colorSpace"]==img.colorspace_settings.name
    assert tex["interpolation"]==node.interpolation
    assert tex["extension"]==node.extension and tex["projection"]==node.projection
    suffix="png" if path.suffix.lower()==".png" else "jpg"
    mime="image/png" if suffix=="png" else "image/jpeg"
    assert tex["mime"]==mime
    assert tex["packedPath"]=="//textures/base-color-"+file_hash(path)+"."+suffix, repr(tex)
    assert img.filepath==tex["packedPath"]
    capture_packed(img,path,expected)
    before=scene_state()
    packed=leaf.base_color_texture_bytes(obj)
    assert scene_state()==before
    assert packed=={"mime":mime,"imageBase64":base64.b64encode(path.read_bytes()).decode("ascii")},repr(packed)
    return tex,node,img


def assert_malformed(obj,good_path,directory):
    good=request(obj,good_path)
    corrupt=base64.b64encode(b"this is not a real image").decode("ascii")
    bad=[{}, {k:v for k,v in good.items() if k!="material"},
         {**good,"index":True},{**good,"index":99},{**good,"fromCount":False},
         {**good,"fromCount":99},{**good,"material":"Stale target"},
         {**good,"filename":"/tmp/secret.png"},{**good,"filename":"../secret.png"},
         {**good,"filename":"C:\\Users\\secret.png"},{**good,"filename":"file://private.png"},
         {**good,"filename":"nested/asset.png"},{**good,"filename":"bad\0name.png"},
         {**good,"filename":"bad\nname.png"},{**good,"filename":" .png"},
         {**good,"filename":"texture.svg"},{**good,"filename":"wrong.jpg"},
         {**good,"imageBase64":False},{**good,"imageBase64":""},
         {**good,"imageBase64":"!not-base64!"},{**good,"imageBase64":corrupt},
         {**good,"filepath":str(good_path)},{**good,"confirm":False}]
    for i,data in enumerate(bad):
        try:
            reject(lambda:leaf.set_base_color_texture(obj,data))
        except AssertionError as err:
            raise AssertionError(f"Malformed case {i} name={data.get('filename')!r}: {err}") from err
    # PNG signature but truncated image content. Never accept filename or
    # magic alone as proof of trustworthy native decoding.
    truncated=good_path.read_bytes()[:30]
    reject(lambda:leaf.set_base_color_texture(obj,request(obj,good_path,imageBase64=base64.b64encode(truncated).decode("ascii"))))
    assert not any((directory/"secret.png").exists() for _ in (1,))
    print("PASS malformed Base64, unsupported/incorrect extension, path traversal/absolute/local file, stale slots/material, malformed PNG and extra fields rejected without new IDs or graph changes")


def assert_success(obj,target,other,paths):
    p1,p2,p3=paths
    expected={p:native_image_expected(p) for p in paths}
    raw=mesh_state(obj)
    other_before=material_state(other)
    cube=bpy.data.objects["Cube"]
    cube_before=mesh_state(cube)
    before_graph=stable_native_graph(target)
    before_materials=tuple(sorted(bpy.data.materials.keys()))
    before_images=tuple(sorted(bpy.data.images.keys()))
    before_base=tuple(principled(target).inputs["Base Color"].default_value)
    before_alpha=principled(target).inputs["Alpha"].default_value
    result=inspect(obj)
    assert result["editable"] and result["block"] is None and not result["baseColorLinked"] and result["texture"] is None,repr(result)
    assert_malformed(obj,p1,p1.parent)
    old=scene_state()
    # An actual user cancellation at the leaf is no mutate call. Inspection
    # must neither allocate an Image/Node nor touch the original material.
    assert inspect(obj)==result and scene_state()==old
    print("PASS native empty Base Color inspection and cancel-by-no-commit allocate no graph or image data")

    mutation=leaf.set_base_color_texture(obj,request(obj,p1))
    meta,node,img=assert_metadata(obj,p1,expected[p1])
    assert mutation==inspect(obj), (mutation,inspect(obj))
    assert stable_native_graph(target,omit_image=node)==before_graph
    assert tuple(principled(target).inputs["Base Color"].default_value)==before_base
    assert principled(target).inputs["Alpha"].default_value==before_alpha
    assert mesh_state(obj)==raw and mesh_state(cube)==cube_before
    assert material_state(other)==other_before
    assert tuple(sorted(bpy.data.materials.keys()))==before_materials
    assert set(bpy.data.images.keys())==set(before_images)|{img.name}
    image1_name=img.name
    first_state=image_state(img,pixels=True)
    print("PASS direct native Image Texture Color -> Principled Base Color, original graph/socket/alpha fallback and mesh/material slots intact; exact PNG bytes and pixels")

    # Native image node parameters and Vector input are deliberately changed
    # by the fixture, not MAT-21. Replacing image must keep these exactly.
    node.interpolation="Closest"
    node.extension="CLIP"
    node.projection="BOX"
    node.location=(-440,115)
    vector=target.node_tree.nodes.new("ShaderNodeTexCoord")
    vector.name="Unrelated Coordinate source"
    target.node_tree.links.new(vector.outputs["Object"],node.inputs["Vector"])
    bpy.context.view_layer.update()
    node_identity=node.as_pointer()
    old_settings=(node.name,node.interpolation,node.extension,node.projection,tuple(node.location),
                  tuple((ln.from_node.name,ln.from_socket.name,ln.to_socket.name) for ln in node.inputs["Vector"].links))
    unrelated_graph=stable_native_graph(target,omit_image=node)
    # Same exact packed bytes should not create an additional native Image.
    reject(lambda:leaf.set_base_color_texture(obj,request(obj,p1)))
    mutation=leaf.set_base_color_texture(obj,request(obj,p2))
    assert mutation==inspect(obj)
    meta,node,img=assert_metadata(obj,p2,expected[p2])
    assert node.as_pointer()==node_identity
    assert (node.name,node.interpolation,node.extension,node.projection,tuple(node.location),
            tuple((ln.from_node.name,ln.from_socket.name,ln.to_socket.name) for ln in node.inputs["Vector"].links))==old_settings
    assert stable_native_graph(target,omit_image=node)==unrelated_graph
    assert image1_name in bpy.data.images and bpy.data.images[image1_name].packed_file is not None
    old_img=bpy.data.images[image1_name]
    # Old native ID remains, and its bytes/content persist, although users may change.
    old_state=image_state(old_img,pixels=True)
    assert old_state[0]==first_state[0] and old_state[2:]==first_state[2:]
    assert mesh_state(obj)==raw and mesh_state(cube)==cube_before and material_state(other)==other_before
    print("PASS replacement maintains same native node identity, Vector links, interpolation/extension/projection, original non-target graph and old Image data")

    mutation=leaf.set_base_color_texture(obj,request(obj,p3))
    assert mutation==inspect(obj)
    meta,node,img=assert_metadata(obj,p3,expected[p3])
    assert node.as_pointer()==node_identity
    assert mesh_state(obj)==raw and material_state(other)==other_before
    assert stable_native_graph(target,omit_image=node)==unrelated_graph
    print("PASS real native JPEG decode, exact packed original JPEG bytes/color-space/pixels; PNG and JPEG supported")
    return expected


def assert_unsupported(path):
    candidate,mat,other=fixture("MAT21 Procedural")
    tree=mat.node_tree
    noise=tree.nodes.new("ShaderNodeTexNoise")
    tree.links.new(noise.outputs["Color"],principled(mat).inputs["Base Color"])
    assert inspect(candidate)["editable"] is False
    reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,path)))
    print("PASS procedural Base Color link refused without replacing or dropping any existing node")

    candidate,mat,other=fixture("MAT21 Shared Material")
    clone,_,_=fixture("MAT21 Material User")
    clone.data.materials[0]=mat
    assert mat.users>1
    activate(candidate)
    assert inspect(candidate)["editable"] is False
    reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,path)))

    candidate,mat,other=fixture("MAT21 Shared Mesh")
    clone=candidate.copy()
    clone.name="MAT21 Shared Mesh Bystander"
    bpy.context.scene.collection.objects.link(clone)
    assert candidate.data.users>1
    activate(candidate)
    assert inspect(candidate)["editable"] is False
    reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,path)))

    for kind in ("Hidden","SelectLock","ObjectSlot"):
        candidate,mat,other=fixture("MAT21 "+kind)
        if kind=="Hidden":
            candidate.hide_set(True)
        elif kind=="SelectLock":
            candidate.hide_select=True
        else:
            candidate.material_slots[0].link="OBJECT"
            candidate.material_slots[0].material=mat
        assert inspect(candidate)["editable"] is False,kind
        reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,path)))
    print("PASS shared material/mesh, hidden/locked object, non-DATA native slot and exclusive owner protections")

    for kind in ("FakeUser","Animated Node Tree","Ambiguous Surface","Edit Mode"):
        candidate,mat,other=fixture("MAT21 "+kind)
        tree=mat.node_tree
        if kind=="FakeUser":
            mat.use_fake_user=True
        elif kind=="Animated Node Tree":
            principled(mat).inputs["Roughness"].keyframe_insert(data_path="default_value",frame=1)
            assert tree.animation_data is not None
        elif kind=="Ambiguous Surface":
            # Remove actual direct Principled -> Output surface; feed another
            # native shader instead, leaving original Principled in graph.
            output=next(n for n in tree.nodes if n.type=="OUTPUT_MATERIAL")
            diffuse=tree.nodes.new("ShaderNodeBsdfDiffuse")
            tree.links.new(diffuse.outputs["BSDF"],output.inputs["Surface"])
            assert output.inputs["Surface"].links[0].from_node==diffuse
        else:
            bpy.ops.object.mode_set(mode="EDIT")
        try:
            assert inspect(candidate)["editable"] is False,kind
            reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,path)))
        finally:
            if kind=="Edit Mode":
                bpy.ops.object.mode_set(mode="OBJECT")
    print("PASS native fake-user/animated tree/non-Principled output/real Edit Mode guards reject")

    obj,mat,other=fixture("MAT21 Linked Material Consumer")
    # Genuine native external library Material, not merely a simulated flag.
    lib=path.parent.parent/"foreign-material.blend"
    bpy.data.libraries.write(str(lib),{mat})
    with bpy.data.libraries.load(str(lib),link=True) as (src,dst):
        assert mat.name in src.materials
        dst.materials=[mat.name]
    linked=next(m for m in dst.materials if m and m.library)
    obj.data.materials[0]=linked
    assert linked.library is not None
    assert inspect(obj)["editable"] is False
    reject(lambda:leaf.set_base_color_texture(obj,request(obj,path)))
    print("PASS genuine external linked native Material remains read-only")

    candidate,mat,other=fixture("MAT21 Extra Link")
    leaf.set_base_color_texture(candidate,request(candidate,path))
    node=active_image_node(mat)
    tree=mat.node_tree
    tree.links.new(node.outputs["Alpha"],principled(mat).inputs["Alpha"])
    assert inspect(candidate)["editable"] is False
    # Different exact bytes so no-op rejection cannot make this test pass.
    otherpath=path.parent/"Second.PNG"
    reject(lambda:leaf.set_base_color_texture(candidate,request(candidate,otherpath)))
    print("PASS native Image Texture shared via additional outgoing Alpha link cannot be replaced")


def assert_unpacked_and_fault(paths):
    first,second,_=paths
    obj,mat,other=fixture("MAT21 Existing Unpacked")
    tree=mat.node_tree
    node=tree.nodes.new("ShaderNodeTexImage")
    removed_source=first.parent/"temporary-external-old-image.png"
    removed_source.write_bytes(first.read_bytes())
    node.image=bpy.data.images.load(str(removed_source),check_existing=False)
    tree.links.new(node.outputs["Color"],principled(mat).inputs["Base Color"])
    assert node.image.packed_file is None and node.image.filepath==str(removed_source)
    read=inspect(obj)
    assert read["texture"]["packed"] is False and read["texture"]["packedPath"] is None
    assert str(removed_source) not in repr(read)
    reject(lambda:leaf.base_color_texture_bytes(obj))
    print("PASS existing unpacked native Image read hides external absolute path and refuses bytes; no file readback exposure")
    old_image=node.image
    removed_source.unlink()
    assert not removed_source.exists()
    assert leaf.set_base_color_texture(obj,request(obj,second))==inspect(obj)
    assert node.image!=old_image and node.image.packed_file.data==second.read_bytes()
    assert old_image.name in bpy.data.images and old_image.filepath==str(removed_source) and old_image.packed_file is None
    print("PASS replace existing unpacked native FILE texture after its original source is deleted; old external Image ID left unchanged")

    obj,mat,other=fixture("MAT21 Muted Native Texture")
    leaf.set_base_color_texture(obj,request(obj,first))
    node=active_image_node(mat)
    node.mute=True
    assert inspect(obj)["editable"] is False
    reject(lambda:leaf.base_color_texture_bytes(obj))
    reject(lambda:leaf.set_base_color_texture(obj,request(obj,second)))
    print("PASS muted native Base Color Image Texture is not treated as effective writable or readable texture")

    obj,mat,other=fixture("MAT21 Generated Texture")
    node=mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image=bpy.data.images.new("Unrelated Generated Texture",width=2,height=2)
    mat.node_tree.links.new(node.outputs["Color"],principled(mat).inputs["Base Color"])
    assert node.image.source=="GENERATED" and inspect(obj)["editable"] is False
    reject(lambda:leaf.set_base_color_texture(obj,request(obj,first)))
    reject(lambda:leaf.base_color_texture_bytes(obj))
    print("PASS generated native Image Texture cannot be silently converted into external packed FILE texture")

    obj,mat,other=fixture("MAT21 Fault Allocate")
    allocate=leaf._new_texture_node
    reached=[False]
    def fail_after_allocation(tree):
        created=allocate(tree)
        assert created in tree.nodes.values() and created.type=="TEX_IMAGE"
        reached[0]=True
        raise RuntimeError("injected MAT21 actual native node allocation failure")
    leaf._new_texture_node=fail_after_allocation
    try:
        reject(lambda:leaf.set_base_color_texture(obj,request(obj,first)))
    finally:
        leaf._new_texture_node=allocate
    assert reached[0]
    print("PASS fault after real native node allocation removes staged node/Image and restores prior focus")

    obj,mat,other=fixture("MAT21 Fault Attach")
    linker=leaf._link_base_color
    reached=[False]
    def fail_after_link(tree,node,base):
        result=linker(tree,node,base)
        assert node.image and node.image.packed_file
        assert len(base.links)==1 and base.links[0].from_node==node
        reached[0]=True
        raise RuntimeError("injected MAT21 actual link failure after creating native link")
    leaf._link_base_color=fail_after_link
    try:
        reject(lambda:leaf.set_base_color_texture(obj,request(obj,first)))
    finally:
        leaf._link_base_color=linker
    assert reached[0]
    print("PASS fault after real native graph link restores untextured target and removes new node/Image IDs")

    leaf.set_base_color_texture(obj,request(obj,first))
    node=active_image_node(mat)
    original_image=node.image
    setter=leaf._set_texture_image
    reached=[False]
    def fail_after_assignment(target,new_image):
        result=setter(target,new_image)
        if target==node and target.image!=original_image:
            reached[0]=True
            assert target.image==new_image
            raise RuntimeError("injected MAT21 actual image replacement failure")
        return result
    leaf._set_texture_image=fail_after_assignment
    try:
        reject(lambda:leaf.set_base_color_texture(obj,request(obj,second)))
    finally:
        leaf._set_texture_image=setter
    assert reached[0] and node.image==original_image
    print("PASS fault after real native image assignment restores previous image and removes only new candidate native ID")


def assert_framed_shader(path):
    obj,mat,other=fixture("MAT21 Framed Principled")
    tree=mat.node_tree
    outer=tree.nodes.new("NodeFrame")
    outer.name="Existing outer frame"
    outer.shrink=False
    outer.width=850
    outer.height=575
    outer.location=(400,-325)
    inner=tree.nodes.new("NodeFrame")
    inner.name="Existing inner frame"
    inner.parent=outer
    inner.shrink=False
    inner.width=510
    inner.height=380
    inner.location=(165,145)
    shader=principled(mat)
    shader.parent=inner
    shader.location=(55,-75)
    for nd in tree.nodes:
        nd.select=False
    shader.select=True
    inner.select=True
    tree.nodes.active=shader
    bpy.context.view_layer.update()
    before=stable_native_graph(mat)
    parents=(shader.parent.name,inner.parent.name,outer.parent)
    frame_dimensions=((outer.width,outer.height,tuple(outer.location)),
                      (inner.width,inner.height,tuple(inner.location)))
    shader_global=(sum(n.location.x for n in (shader,inner,outer)),
                   sum(n.location.y for n in (shader,inner,outer)))
    assert leaf.set_base_color_texture(obj,request(obj,path))==inspect(obj)
    texture=active_image_node(mat)
    assert texture.parent is None, "Image Texture inserted into existing user's frame"
    assert (shader.parent.name,inner.parent.name,outer.parent)==parents
    assert ((outer.width,outer.height,tuple(outer.location)),
            (inner.width,inner.height,tuple(inner.location)))==frame_dimensions
    assert stable_native_graph(mat,omit_image=texture)==before
    assert tree.nodes.active==shader and shader.select and inner.select
    assert texture.location.x < shader_global[0] and abs(texture.location.y-shader_global[1])<1e-6
    print("PASS native nested framed Principled preserves parents, frame sizes and locations, selection and focus; new texture unparented beside shader")


def assert_checkpoint(root,paths):
    png_path,jpg_path=paths[0],paths[2]
    obj,target,other=fixture("MAT21 Native Archive")
    baseline_path=root/"baseline.blend"
    edited_path=root/"edited.blend"
    name=obj.name
    original_mesh=mesh_state(obj)
    original_mat=material_state(target)
    original_other=material_state(other)
    store(baseline_path)
    baseline_hash=file_hash(baseline_path)

    expected=assert_success(obj,target,other,paths)
    # Keep genuine packed PNG and JPEG each assigned to a live native material,
    # so neither is an unused datablock that Blender may drop on reopen.
    png_obj,png_mat,png_other=fixture("MAT21 Packed PNG Archive")
    leaf.set_base_color_texture(png_obj,request(png_obj,png_path))
    captured={}
    for item,path in ((obj,jpg_path),(png_obj,png_path)):
        activate(item)
        tex,node,img=assert_metadata(item,path,expected[path])
        captured[item.name]=(tex,base64.b64encode(path.read_bytes()).decode("ascii"),
                             image_state(img,pixels=True),mesh_state(item),
                             material_state(item.active_material))
    store(edited_path)
    edited_hash=file_hash(edited_path)
    assert edited_hash!=baseline_hash and file_hash(baseline_path)==baseline_hash
    # Delete ONLY the test-created source files to prove no companion image
    # is required. No user source paths are ever touched.
    for path in paths:
        assert path.parent==root/"fixtures"
        path.unlink()
        assert not path.exists()
    print("PASS source PNG/JPEG fixtures removed before actual packaged archive reopen")

    reopen(edited_path)
    assert not any(path.exists() for path in paths)
    for item_name,(tex,base64_data,native_image,mesh,native_mat) in captured.items():
        item=bpy.data.objects[item_name]
        activate(item)
        assert mesh_state(item)==mesh
        assert material_state(item.active_material)==native_mat
        read=inspect(item)["texture"]
        assert read==tex,(read,tex)
        node=active_image_node(item.active_material)
        img=node.image
        assert img.packed_file and base64.b64encode(img.packed_file.data).decode("ascii")==base64_data
        assert image_state(img,pixels=True)==native_image
        assert leaf.base_color_texture_bytes(item)=={"mime":tex["mime"],"imageBase64":base64_data}
    assert file_hash(edited_path)==edited_hash
    print("PASS genuine compressed .blend reopens after PNG/JPEG source deletion: exact packed bytes, pixels, native Base Color links, node settings, UV/slots and graph retained")

    reopen(baseline_path)
    obj=bpy.data.objects[name]
    activate(obj)
    assert mesh_state(obj)==original_mesh
    assert material_state(obj.active_material)==original_mat
    assert material_state(obj.material_slots[1].material)==original_other
    assert inspect(obj)["texture"] is None
    assert file_hash(baseline_path)==baseline_hash and file_hash(edited_path)==edited_hash
    print("PASS unchanged original native checkpoint reopens with initial untextured graph, material slots and mesh; not a claim of HTTP history integration")


if __name__=="__main__":
    print("MAT21 Blender",bpy.app.version_string)
    with tempfile.TemporaryDirectory(prefix="mat21-native-") as folder:
        root=Path(folder)
        paths=generate(root/"fixtures")
        assert_unsupported(paths[0])
        assert_unpacked_and_fault(paths)
        assert_framed_shader(paths[0])
        assert_checkpoint(root,paths)
    print("MAT21_NATIVE_PASS")
