"""Independent MAT-20 original/evaluated native UV/texture snapshot tests.
Real Blender, generated local PNG, MAT-21 producer; no external assets.
"""
import base64
import hashlib
import importlib.util
import os
from pathlib import Path
import struct
import tempfile
import zlib

import bpy

ROOT=Path(__file__).resolve().parents[3]
MODULE=Path(os.environ.get("MAT20_MODULE",ROOT/"server/modules/mat-20/material_textures.py"))
def load(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
leaf=load(MODULE,"mat20_leaf")
producer=load(MODULE.parents[1]/"mat-21/base_color_texture.py","mat21_producer")


def chunk(kind,data):
    return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data))


def png(width,height,pixels):
    rows=[pixels[i*width*4:(i+1)*width*4] for i in range(height)]
    return (b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",width,height,8,6,0,0,0))+
            chunk(b"IDAT",zlib.compress(b"".join(b"\0"+bytes(row) for row in rows)))+chunk(b"IEND",b""))


ASSETS=[
    png(2,2,[64,128,192,255,200,32,96,255,10,220,70,255,100,50,240,128]),
    png(3,2,[10,20,240,255,210,40,30,64,45,200,71,255,200,5,100,128,70,130,10,255,30,60,200,1]),
    png(1,2,[30,160,220,200,90,70,50,255]),
]
def digest(raw):
    return hashlib.sha256(raw).hexdigest()
def encode(raw):
    return base64.b64encode(raw).decode("ascii")


def activate(obj):
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.context.view_layer.update()


def fixture():
    mesh=bpy.data.meshes.new("MAT20 indexed concave fixture")
    mesh.from_pydata([(0,0,0),(2.6,0,0),(2.6,1.7,0),(1.2,.65,0),(0,1.7,0),
                      (4,0,0),(4,1.7,0),(-1,0,0),(-1,1.7,0),(0,-1,0)],
                   [],[(0,1,2,3,4),(1,5,6,2),(0,4,8,7),(0,7,9)])
    obj=bpy.data.objects.new("MAT20 Native",mesh)
    bpy.context.scene.collection.objects.link(obj)
    activate(obj)
    for name,value in [("Active edit wrong",.11),("Render UV",.37),("Explicit Named UV",.73)]:
        layer=mesh.uv_layers.new(name=name)
        for i,corner in enumerate(layer.data):
            # All map/corner values distinct, nonperiodic, including shared
            # native vertices with separate polygon UVs.
            corner.uv=(value+i*.071,-value+i*.043)
    mesh.uv_layers.active_index=0
    mesh.uv_layers["Render UV"].active_render=True
    assert mesh.uv_layers.active.name=="Active edit wrong"
    for i,name in enumerate(["Render RGB","Named linear RGBA","Unsupported Alpha","Plain color"]):
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        mat.diffuse_color=(.17+i*.13,.25,.61-i*.11,1)
        shader=next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value=mat.diffuse_color
        shader.inputs["Roughness"].default_value=.55+i*.07
        shader.inputs["Metallic"].default_value=.1+i*.05
        mesh.materials.append(mat)
        mesh.polygons[i].material_index=i
    for i,raw in enumerate(ASSETS):
        obj.active_material_index=i
        mat=obj.active_material
        producer.set_base_color_texture(obj,{
            "index":i,"fromCount":4,"material":mat.name,"filename":f"fixture-{i}.png",
            "imageBase64":encode(raw),
        })
    for i in range(3):
        mat=mesh.materials[i]
        tree=mat.node_tree
        shader=next(n for n in tree.nodes if n.type=="BSDF_PRINCIPLED")
        node=shader.inputs["Base Color"].links[0].from_node
        if i==0:
            node.interpolation="Closest"
            node.extension="EXTEND"
            shader.inputs["Alpha"].default_value=.75
        elif i==1:
            node.image.colorspace_settings.name="Non-Color"
            node.extension="MIRROR"
            uv_map=tree.nodes.new("ShaderNodeUVMap")
            uv_map.uv_map="Explicit Named UV"
            tree.links.new(uv_map.outputs["UV"],node.inputs["Vector"])
            tree.links.new(node.outputs["Alpha"],shader.inputs["Alpha"])
        else:
            value=tree.nodes.new("ShaderNodeValue")
            tree.links.new(value.outputs[0],shader.inputs["Alpha"])
    obj.active_material_index=2
    mesh.update()
    bpy.context.view_layer.update()
    return obj


def state(obj):
    mesh=obj.data
    return (
        tuple((v.index,tuple(v.co)) for v in mesh.vertices),
        tuple((e.index,tuple(e.vertices)) for e in mesh.edges),
        tuple((p.index,tuple(p.vertices),tuple(p.loop_indices),p.material_index) for p in mesh.polygons),
        tuple((u.name,u.active,u.active_render,tuple(tuple(c.uv) for c in u.data)) for u in mesh.uv_layers),
        tuple((m.name,m.users,tuple(m.diffuse_color),
               tuple((n.name,n.type,n.image.name if n.type=="TEX_IMAGE" and n.image else None,
                      bool(n.mute)) for n in m.node_tree.nodes),
               tuple((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier) for l in m.node_tree.links))
              for m in mesh.materials),
        tuple((img.name,img.users,img.filepath,img.colorspace_settings.name,
               digest(img.packed_file.data) if img.packed_file else None)
              for img in bpy.data.images if img.source=="FILE"),
        obj.active_material_index,tuple(sorted(o.name for o in bpy.context.selected_objects)),
        tuple(sorted(bpy.data.images.keys())),tuple(sorted(bpy.data.materials.keys())),
    )


def expect_reject(call):
    try: call()
    except (ValueError,TypeError,RuntimeError) as error: assert str(error)
    else: raise AssertionError("Expected bounded asset rejection")


def compare_topology(meta,mesh):
    mesh.calc_loop_triangles()
    assert meta["faceCount"]==len(mesh.polygons)
    assert meta["vertexCount"]==len(mesh.vertices)
    assert len(meta["triangles"])==len(mesh.loop_triangles)
    for row,tri in zip(meta["triangles"],mesh.loop_triangles):
        assert tuple(row["vertices"])==tuple(tri.vertices)
        assert row["face"]==tri.polygon_index
        material=meta["materials"][row["material"]]
        if material["kind"]=="texture":
            uv_map=mesh.uv_layers[material["texture"]["uvMap"]]
            expected=tuple(tuple(uv_map.data[j].uv) for j in tri.loops)
            assert tuple(tuple(p) for p in row["uv"])==expected
        else:
            assert row["uv"] is None


def check(obj):
    before=state(obj)
    meta=leaf.material_texture_snapshot(obj)
    assert meta["block"] is None,meta
    compare_topology(meta,obj.data)
    slots={m["name"]:m for m in meta["materials"]}
    rgb=slots["Render RGB"]
    rgba=slots["Named linear RGBA"]
    unsupported=slots["Unsupported Alpha"]
    plain=slots["Plain color"]
    assert rgb["kind"]==rgba["kind"]=="texture"
    assert rgb["texture"]["uvMap"]=="Render UV" and rgba["texture"]["uvMap"]=="Explicit Named UV"
    assert rgb["texture"]["id"]==digest(ASSETS[0]) and rgba["texture"]["id"]==digest(ASSETS[1])
    assert rgb["texture"]["mime"]==rgba["texture"]["mime"]=="image/png"
    assert rgb["texture"]["dimensions"]==[2,2] and rgba["texture"]["dimensions"]==[3,2]
    assert rgb["texture"]["colorSpace"]=="SRGB" and rgba["texture"]["colorSpace"]=="LINEAR"
    assert rgb["texture"]["interpolation"]=="Closest" and rgba["texture"]["extension"]=="MIRROR"
    assert rgb["alphaMode"]=="CONSTANT" and abs(rgb["opacity"]-.75)<1e-6
    assert rgba["alphaMode"]=="IMAGE"
    assert unsupported["kind"]=="solid" and unsupported["texture"] is None and unsupported["reason"]
    assert plain["kind"]=="solid" and plain["texture"] is None
    assert state(obj)==before
    print("PASS real native concave triangulation and per-loop UV order incl seams, render-active versus wrong active edit UV and explicit named map, exact material groups")
    print("PASS native sRGB/Non-Color, Closest/Mirror, constant vs direct Image Alpha and unsupported procedural Alpha fallback")
    for raw in ASSETS[:2]:
        assert leaf.material_texture_bytes(obj,digest(raw))=={"mime":"image/png","imageBase64":encode(raw)}
    assert state(obj)==before
    for bad in ("x"*64,digest(ASSETS[2]),"/tmp/private.png",True,None):
        expect_reject(lambda:leaf.material_texture_bytes(obj,bad))
    assert state(obj)==before
    print("PASS exact referenced packed native assets only; unsupported material ID, malformed digest/path and missing assets rejected read-only")
    assert leaf.material_texture_snapshot(obj,preview=True)["block"] is not None
    assert leaf.material_texture_snapshot(obj,loop_limit=2)["block"] is not None
    assert state(obj)==before
    print("PASS preview and geometry budget block rather than guessing material/UV correspondence")

    modifier=obj.modifiers.new("Native verified Mirror","MIRROR")
    modifier.use_axis[0]=True
    bpy.context.view_layer.update()
    depsgraph=bpy.context.evaluated_depsgraph_get()
    evaluated=obj.evaluated_get(depsgraph)
    mesh=evaluated.data
    assert len(mesh.polygons)>len(obj.data.polygons)
    meta_e=leaf.material_texture_snapshot(obj,evaluated=evaluated,displayed=mesh)
    assert meta_e["block"] is None,meta_e
    compare_topology(meta_e,mesh)
    assert leaf.material_texture_bytes(obj,digest(ASSETS[0]),evaluated=evaluated,displayed=mesh)=={"mime":"image/png","imageBase64":encode(ASSETS[0])}
    assert leaf.material_texture_snapshot(obj,evaluated=evaluated,displayed=obj.data)["block"] is not None
    print("PASS actual certified native evaluated Mirror uses its own loop triangles/material/UV; mismatched original displayed mesh blocked")


def check_unsupported_texture_semantics(obj):
    for mod in list(obj.modifiers):
        obj.modifiers.remove(mod)
    bpy.context.view_layer.update()
    material=obj.data.materials[1]
    tree=material.node_tree
    shader=next(n for n in tree.nodes if n.type=="BSDF_PRINCIPLED")
    image_node=shader.inputs["Base Color"].links[0].from_node
    uv_node=image_node.inputs["Vector"].links[0].from_node
    for description,mutate,restore in [
        ("nonidentity node transform",lambda:setattr(image_node.texture_mapping,"translation",(1.0,0,0)),lambda:setattr(image_node.texture_mapping,"translation",(0,0,0))),
        ("instance-provided named UV",lambda:setattr(uv_node,"from_instancer",True),lambda:setattr(uv_node,"from_instancer",False)),
        ("unsupported premultiplied image alpha",lambda:setattr(image_node.image,"alpha_mode","PREMUL"),lambda:setattr(image_node.image,"alpha_mode","STRAIGHT")),
    ]:
        mutate()
        try:
            meta=leaf.material_texture_snapshot(obj)
            assert meta["block"] is None,meta
            entry=next(m for m in meta["materials"] if m["name"]==material.name)
            assert entry["kind"]=="solid" and entry["texture"] is None and entry["reason"], (description,entry)
            expect_reject(lambda:leaf.material_texture_bytes(obj,digest(ASSETS[1])))
            print("PASS explicit untextured fallback for",description)
        finally:
            restore()
    assert leaf.material_texture_snapshot(obj)["block"] is None


def check_slot_identity(obj):
    mesh=obj.data
    source_material=mesh.materials[0]
    other=mesh.materials[1]
    slot=obj.material_slots[0]
    assert slot.link=="DATA" and slot.material==source_material
    slot.link="OBJECT"
    slot.material=other
    bpy.context.view_layer.update()
    before=state(obj)
    populated=leaf.material_texture_snapshot(obj)
    assert populated["block"] is None
    first_faces=[t for t in populated["triangles"] if t["face"]==0]
    assert first_faces and all(populated["materials"][t["material"]]["name"]==other.name for t in first_faces)
    assert all(populated["materials"][t["material"]]["texture"]["uvMap"]=="Explicit Named UV" for t in first_faces)
    assert state(obj)==before
    print("PASS real populated native OBJECT override resolves exact override texture and named UV")

    slot.material=None
    assert slot.link=="OBJECT" and slot.material is None and mesh.materials[0]==source_material
    bpy.context.view_layer.update()
    before=state(obj)
    empty=leaf.material_texture_snapshot(obj)
    assert empty["block"] is None
    first_faces=[t for t in empty["triangles"] if t["face"]==0]
    assert first_faces and all(empty["materials"][t["material"]]["kind"]=="solid" and
                               empty["materials"][t["material"]]["texture"] is None and t["uv"] is None for t in first_faces)
    expect_reject(lambda:leaf.material_texture_bytes(obj,digest(ASSETS[0])))
    assert state(obj)==before
    print("PASS empty native OBJECT override cannot inherit unrelated DATA packed texture or UV")
    slot.link="DATA"
    assert obj.material_slots[0].material==source_material
    raw=mesh.attributes["material_index"].data
    initial=raw[0].value
    for bad in (-1,99):
        raw[0].value=bad
        assert raw[0].value==bad,"Blender fixture did not retain raw invalid material_index"
        before=state(obj)
        invalid=leaf.material_texture_snapshot(obj)
        assert invalid["block"] is not None
        expect_reject(lambda:leaf.material_texture_bytes(obj,digest(ASSETS[0])))
        assert state(obj)==before
    raw[0].value=initial
    bpy.context.view_layer.update()
    assert leaf.material_texture_snapshot(obj)["block"] is None
    print("PASS real negative/out-of-range raw native face material index blocks snapshot and asset read rather than texture guess")


def check_reopen(obj):
    for mod in list(obj.modifiers):
        obj.modifiers.remove(mod)
    bpy.context.view_layer.update()
    name=obj.name
    expected=leaf.material_texture_snapshot(obj)
    assert expected["block"] is None
    with tempfile.TemporaryDirectory(prefix="mat20-native-") as folder:
        save=Path(folder)/"material-visual-fixture.blend"
        bpy.context.preferences.filepaths.save_version=0
        assert bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)=={"FINISHED"}
        before=digest(save.read_bytes())
        assert bpy.ops.wm.open_mainfile(filepath=str(save),use_scripts=False)=={"FINISHED"}
        actual=bpy.data.objects[name]
        observed=leaf.material_texture_snapshot(actual)
        assert observed==expected
        compare_topology(observed,actual.data)
        assert leaf.material_texture_bytes(actual,digest(ASSETS[0]))=={"mime":"image/png","imageBase64":encode(ASSETS[0])}
        assert leaf.material_texture_bytes(actual,digest(ASSETS[1]))=={"mime":"image/png","imageBase64":encode(ASSETS[1])}
        assert digest(save.read_bytes())==before
    print("PASS native .blend archive reopen exposes exact same triangle UV/material/asset metadata and packed bytes without modifying file")


if __name__=="__main__":
    print("MAT20 Blender",bpy.app.version_string)
    obj=fixture()
    check(obj)
    check_unsupported_texture_semantics(obj)
    check_slot_identity(obj)
    check_reopen(obj)
    print("MAT20_NATIVE_PASS")
