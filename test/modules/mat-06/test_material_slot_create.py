"""Blender 4.3.2 original material creation contract (temporary test assets only)."""
from array import array
import os
from pathlib import Path
import struct
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
if MODULES.is_dir():
    sys.path[:0]=[str(MODULES/"mat-01"),str(MODULES/"mat-06")]
else:
    sys.path.insert(0,str(HERE.parents[1]/"mat01-draft"/"native"))
sys.path.insert(0,str(HERE))
from material_slots import material_slot_state
import material_slot_create as native

LIMIT=30_000


def fixture(label, *, count=0, geometry="faces", typed=False):
    mesh=bpy.data.meshes.new(label)
    vs=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,2,0),(1,2,1)]
    if geometry=="faces":
        mesh.from_pydata(vs,[],[(0,1,2,3),(3,2,5,4)])
    elif geometry=="edges":
        mesh.from_pydata(vs,[(0,1),(2,3)],[])
    else:
        mesh.from_pydata(vs[:1] if geometry=="points" else [],[],[])
    mesh.update()
    o=bpy.data.objects.new(label,mesh)
    bpy.context.scene.collection.objects.link(o)
    if count:
        old=bpy.data.materials.new(label+" Existing")
        old.use_nodes=True
        old.diffuse_color=(.75,.5,.25,1)
        next(n for n in old.node_tree.nodes if n.type=="BSDF_PRINCIPLED").inputs["Roughness"].default_value=.125
        for i in range(count):
            mesh.materials.append(None if i==2 else old)
        if count>=4:
            o.material_slots[1].link="OBJECT"
            override=bpy.data.materials.new(label+" Object-only Old Override")
            override.diffuse_color=(.5,.125,.75,1)
            o.material_slots[1].material=override
            o.material_slots[3].link="OBJECT"
            o.material_slots[3].material=None
        o.active_material_index=count-1
    if typed:
        attr=mesh.attributes.new(name="material_index",type="INT",domain="FACE")
        if mesh.polygons and count:
            attr.data[0].value=count-1
    if geometry=="faces":
        for name in ("Primary","Secondary"):
            mesh.uv_layers.new(name=name,do_init=True)
        mesh.uv_layers.active_index=0
        mesh.uv_layers[1].active_render=True
        mesh.uv_layers[1].active_clone=True
        mesh.vertices[0].select=True
        mesh.edges[0].use_seam=True
        mesh.edges[2].use_edge_sharp=True
        mesh.polygons[0].use_smooth=True
        mesh.polygons[1].select=True
        pin=mesh.attributes.new(name=".pn.Primary",type="BOOLEAN",domain="CORNER")
        pin.data[1].value=True
        mesh.color_attributes.new(name="Color A",type="FLOAT_COLOR",domain="CORNER")
        mesh.color_attributes.new(name="Color B",type="FLOAT_COLOR",domain="CORNER")
        mesh.color_attributes.active_color=mesh.color_attributes["Color B"]
        mesh.color_attributes.render_color_index=0
        mesh.attributes.active=mesh.attributes["Primary"]
    return o


def raw(o):
    return tuple(p.material_index for p in o.data.polygons)


def stable(o):
    m=o.data
    active=m.attributes.active
    colors=m.color_attributes
    return (tuple((tuple(v.co),v.select,v.hide) for v in m.vertices),
            tuple((tuple(e.vertices),e.select,e.hide,e.use_edge_sharp,e.use_seam) for e in m.edges),
            tuple((tuple(p.vertices),p.material_index,p.select,p.hide,p.use_smooth) for p in m.polygons),
            tuple((l.vertex_index,l.edge_index) for l in m.loops),
            tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
                  for u in m.uv_layers),
            tuple((a.name,a.domain,a.data_type,tuple(x.value for x in a.data) if a.data_type in {"INT","BOOLEAN"} else ())
                  for a in m.attributes),
            (active.name if active is not None else None,m.attributes.active_index),
            (colors.active_color.name if colors.active_color else None,
             colors.render_color_index,colors.default_color_name))


def mat_fingerprint(mat):
    nodes=() if mat.node_tree is None else tuple(
        (n.name,n.type,tuple((i.identifier,tuple(i.default_value) if i.type in {"RGBA","VECTOR"}
                              else i.default_value if i.type in {"VALUE","INT","BOOLEAN"} else None)
                            for i in n.inputs if hasattr(i,"default_value")))
        for n in mat.node_tree.nodes
    )
    return (mat.name,mat.users,tuple(mat.diffuse_color),mat.use_nodes,nodes)


def run(o,name,color,*,limit=LIMIT,extra=None):
    d={"name":name,"color":color}
    d.update(extra or {})
    return native.create_material_slot(o,d,limit,material_slot_state=material_slot_state)


def expect(o,name,color):
    unchanged=stable(o)
    before=material_slot_state(o)
    before_mats={m:mat_fingerprint(m) for m in bpy.data.materials}
    c=bpy.context
    scene_state=(c.view_layer.objects.active,set(c.selected_objects),c.mode)
    index=len(before["slots"])
    rgba=list(struct.unpack("=4f",struct.pack("=4f",*color,1.0)))
    assert run(o,name,color)=={"name":name,"index":index,"diffuseColor":rgba}
    assert stable(o)==unchanged
    assert (c.view_layer.objects.active,set(c.selected_objects),c.mode)==scene_state
    new=o.data.materials[index]
    assert set(bpy.data.materials)==set(before_mats)|{new}
    assert all(mat_fingerprint(m)==state for m,state in before_mats.items())
    assert new.users==1 and new.name==name and new.library is None
    assert material_slot_state(o)=={
        "slots":[*before["slots"],{"index":index,"link":"DATA","dataMaterialName":name,
                  "material":{"name":name,"diffuseColor":rgba,"origin":"LOCAL","useNodes":True}}],
        "activeIndex":index,"block":None,
    }
    assert o.active_material_index==index and o.active_material==new
    shader=next(n for n in new.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    out=next(n for n in new.node_tree.nodes if n.type=="OUTPUT_MATERIAL")
    assert list(shader.inputs["Base Color"].default_value)==rgba
    assert shader.inputs["Alpha"].default_value==1 and shader.inputs["Roughness"].default_value==.5
    assert shader.inputs["Metallic"].default_value==0 and shader.inputs["IOR"].default_value==1.5
    assert shader.inputs["Specular IOR Level"].default_value==.5 and new.surface_render_method=="DITHERED"
    assert out.inputs["Surface"].links[0].from_node==shader
    return new


def reject(o,name,color,why,**opts):
    data=stable(o)
    before=material_slot_state(o)
    old_ids=set(bpy.data.materials)
    try:
        run(o,name,color,**opts)
    except ValueError as err:
        assert why in str(err),str(err)
    else:
        raise AssertionError("unexpectedly accepted unsafe material creation")
    assert stable(o)==data and material_slot_state(o)==before and set(bpy.data.materials)==old_ids


def native_case():
    o=fixture("Regular Existing",count=4,typed=True)
    assert raw(o)==(3,0)
    active_other=fixture("Unrelated Active Object")
    bpy.context.view_layer.objects.active=active_other
    active_other.select_set(True)
    o.select_set(False)
    expect(o," 抛光 ".strip()+"  淡色",[.2,.4,.6])
    assert raw(o)==(3,0)
    assert o.material_slots[3].link=="OBJECT" and o.material_slots[3].material is None
    for i,geometry in enumerate(("faces","empty","points","edges","faces")):
        o=fixture(f"First {geometry} {i}",geometry=geometry,typed=i==4)
        assert material_slot_state(o)["activeIndex"] is None and not any(raw(o))
        name=("重"*21) if i==0 else f"First material {i}"
        expect(o,name,[0,.5,1])
        assert o.material_slots[0].material==o.data.materials[0] and not any(raw(o))
        assert ("material_index" in o.data.attributes)==(i==4)


def invalid_case():
    o=fixture("Invalid Requests",count=4,typed=True)
    for name in ("","  ","Name "," 名","Name\ufeff","Here\u0085","\ud800","重"*22,False):
        reject(o,name,[.2,.3,.4],"名称")
    for col in ([],[0,1],[0,1,1,1],None,[True,0,0],[float("nan"),0,0],[0,float("inf"),0],[.2,-.3,.4],[".2",.3,.4],[1+1e-10,0,0],[1<<1000,0,0]):
        reject(o,"Not Added",col,"有限线性 RGB")
    reject(o,"Not Added",[0,0,0],"名称",extra={"alpha":1})
    duplicate=bpy.data.materials.new("重"*21)
    reject(o,duplicate.name,[.2,.3,.4],"同名")
    assert len(duplicate.name.encode("utf-8"))==63
    for old in (-1,4,2147483647):
        o.data.attributes["material_index"].data[1].value=old
        reject(o,"Malformed Old Face",[.2,.4,.6],"越界或负数")
    o.data.attributes["material_index"].data[1].value=0
    fresh=fixture("Zero Slots with orphan raw",typed=True)
    fresh.data.attributes["material_index"].data[1].value=1
    reject(fresh,"Malformed first",[.2,.4,.6],"零槽")
    fresh.data.attributes["material_index"].data[1].value=-7
    reject(fresh,"Malformed first",[.2,.4,.6],"零槽")
    fresh.data.attributes["material_index"].data[1].value=0
    weird=fresh.data.attributes.new(name="Unrelated FLOAT",type="FLOAT",domain="POINT")
    fresh.data.attributes.remove(fresh.data.attributes["material_index"])
    # Removing a different layer can invalidate the original RNA wrapper.
    fresh.data.attributes["Unrelated FLOAT"].name="material_index"
    assert fresh.data.attributes["material_index"].data_type=="FLOAT"
    reject(fresh,"Malformed schema",[0,0,0],"属性类型")


def scopes_case():
    o=fixture("Scope Owner")
    o.hide_set(True)
    reject(o,"Unused hidden",[0,0,0],"隐藏或不可选")
    o.hide_set(False)
    o.hide_select=True
    reject(o,"Unused hidden lock",[0,0,0],"隐藏或不可选")
    o.hide_select=False
    o.data.polygons[1].hide=True
    reject(o,"Invisible face",[0,0,0],"隐藏元素")
    o.data.polygons[1].hide=False
    o.data.vertices[0].hide=True
    reject(o,"Invisible vertex",[0,0,0],"隐藏元素")
    o.data.vertices[0].hide=False
    col=bpy.data.collections.new("Denied collection")
    bpy.context.scene.collection.children.link(col)
    col.objects.link(o)
    bpy.context.scene.collection.objects.unlink(o)
    col.hide_select=True
    bpy.context.view_layer.update()
    assert not o.hide_select and o not in bpy.context.selectable_objects
    reject(o,"Denied Collection",[0,0,0],"隐藏或不可选")
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    assert o in bpy.context.selectable_objects
    alias=bpy.data.objects.new("True shared Mesh",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,"Shared rejected",[0,0,0],"单用户")
    for other in bpy.context.selected_objects:
        other.select_set(False)
    alias.select_set(True)
    bpy.context.view_layer.objects.active=alias
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    try:
        assert o.mode=="OBJECT" and o.data.is_editmode
        # Do not write/read renderer properties on the live edit mesh.
        try:
            run(o,"Blocked shared edit",[0,0,0])
        except ValueError as error:
            assert "原生编辑模式" in str(error)
        else:
            raise AssertionError("mutated shared Edit Mesh")
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}
    bpy.data.objects.remove(alias,do_unlink=True)
    mod=o.modifiers.new("Blocked stack","MIRROR")
    reject(o,"Stack rejected",[0,0,0],"无修改器")
    o.modifiers.remove(mod)
    o.shape_key_add(name="Basis")
    reject(o,"Shape rejected",[0,0,0],"形态键")
    o.shape_key_clear()
    o.keyframe_insert(data_path="location",frame=1)
    reject(o,"Animated rejected",[0,0,0],"动画")
    o.animation_data_clear()
    reject(o,"Too large",[0,0,0],"编辑上限",limit=1)
    cap=fixture("Existing 127 slots",count=127,typed=True)
    expect(cap,"Added 128th",[.25,.5,.75])
    reject(cap,"Rejected 129th",[.25,.5,.75],"128")
    expect(o,"Valid alternate collection",[0,0,0])


def transaction_case():
    append=native._append_material
    configure=native._configure_material
    allocate=native._allocate_material
    set_index=native._set_native_index
    def after_append(mesh,material):
        append(mesh,material)
        raise ValueError("injected append failure")
    def config_then_fail(material,rgba):
        configure(material,rgba)
        raise ValueError("injected config failure")
    def after_active(object,index):
        set_index(object,index)
        raise ValueError("injected active failure")
    try:
        for count,typed in ((0,False),(0,True),(4,True)):
            o=fixture(f"Rollback {count}-{typed}",count=count,typed=typed)
            native._append_material=after_append
            reject(o,"Rollback tail",[.25,.5,.75],"injected append")
            native._append_material=append
            native._set_native_index=after_active
            reject(o,"Rollback activation",[.25,.5,.75],"injected active")
            native._set_native_index=set_index
        o=fixture("Detached orphan")
        native._configure_material=config_then_fail
        reject(o,"Unbound local orphan",[.25,.5,.75],"injected config")
        native._configure_material=configure
        native._allocate_material=lambda n: allocate(n+" suffix")
        reject(o,"Unexpected allocator suffix",[.25,.5,.75],"精确名称")
    finally:
        native._append_material=append
        native._configure_material=configure
        native._allocate_material=allocate
        native._set_native_index=set_index
    expect(o,"Clean Source after failures",[.25,.5,.75])


def linked_archive_case():
    with tempfile.TemporaryDirectory(prefix="mat06-archive-") as temp:
        lib=Path(temp)/"material-lib.blend"
        before_blend=Path(temp)/"before.blend"
        after_blend=Path(temp)/"after.blend"
        m=bpy.data.materials.new("Same exact linked material")
        m.diffuse_color=(.125,.25,.5,1)
        bpy.data.libraries.write(str(lib),{m})
        bpy.data.materials.remove(m)
        with bpy.data.libraries.load(str(lib),link=True) as (f,t):
            t.materials=["Same exact linked material"]
        m=t.materials[0]
        o=fixture("Host Local Mesh",count=4,typed=True)
        o.data.materials[0]=m
        assert material_slot_state(o)["slots"][0]["material"]["origin"]=="LINKED"
        reject(o,m.name,[.2,.4,.6],"同名")
        desired="新"*21
        original=stable(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(before_blend),copy=True)
        library_original=lib.read_bytes()
        original_bytes=before_blend.read_bytes()
        expect(o,desired,[.2,.4,.6])
        state=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(after_blend),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(after_blend))
        loaded=bpy.data.objects["Host Local Mesh"]
        assert stable(loaded)==original and material_slot_state(loaded)==state
        assert len(loaded.active_material.name.encode("utf-8"))==63
        bpy.ops.wm.open_mainfile(filepath=str(before_blend))
        loaded=bpy.data.objects["Host Local Mesh"]
        assert stable(loaded)==original and len(loaded.material_slots)==4
        assert library_original==lib.read_bytes() and original_bytes==before_blend.read_bytes()


if __name__=="__main__":
    case=os.environ["MAT_CREATE_TEST"]
    {"native":native_case,"invalid":invalid_case,"scopes":scopes_case,
     "transaction":transaction_case,"linked_archive":linked_archive_case}[case]()
    print("MATERIAL_SLOT_CREATE_NATIVE PASS",case)
