"""Native Blender 4.3.2 acceptance for MAT-18; all test files are disposable."""
import math
import os
from pathlib import Path
import struct
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
MODULES=HERE.parents[2]/"server"/"modules"
sys.path[:0]=[str(MODULES/module) for module in ("mat-01","mat-06","mat-17","mat-18")]
from material_slots import material_slot_state
import material_slot_create_bind as native

LIMIT=30_000
RGB=[.208715,.67125,.092811]
COLOR=tuple(struct.unpack("=4f",struct.pack("=4f",*RGB,1)))


def scene(name,count=3,*,empty=False,implicit=False):
    m=bpy.data.meshes.new(name)
    if not empty:
        m.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(1,2,1),(0,2,2)],[],
                      [(0,1,2,3),(3,2,4,5)])
        m.update()
    o=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(o)
    i=0 if implicit or count<2 else 1
    older=bpy.data.materials.new(name+" prior")
    older.diffuse_color=(.25,.375,.625,1.)
    older.use_nodes=True
    bsdf=next(p for p in older.node_tree.nodes if p.type=="BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value=(.3,.4,.5,1.)
    bsdf.inputs["Metallic"].default_value=.5
    for j in range(count):
        m.materials.append(None if i==j else older)
    if count:
        o.active_material_index=i
    if not empty:
        if not implicit and count>=2:
            m.polygons[0].material_index=i
        m.polygons[1].select=True
        m.polygons[1].use_smooth=True
        m.vertices[0].select=True
        m.edges[1].use_edge_sharp=True
        m.edges[2].use_seam=True
        for name in ("Edit UV","Render UV"):
            m.uv_layers.new(name=name,do_init=False)
            m.uv_layers[-1].uv[0].vector=(.125,.75)
        m.uv_layers.active_index=0
        m.uv_layers[1].active_render=True
        m.uv_layers[1].active_clone=True
        m.attributes.new(name=".pn.Edit UV",type="BOOLEAN",domain="CORNER").data[1].value=True
        m.attributes.new(name=".es.Render UV",type="BOOLEAN",domain="CORNER")
        m.color_attributes.new(name="Native Color A",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.new(name="Native Color B",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.active_color=m.color_attributes["Native Color B"]
        m.color_attributes.render_color_index=0
        m.attributes.active=m.attributes["Edit UV"]
    return o


def frozen_mesh(o):
    m=o.data
    colors=m.color_attributes
    return (
        tuple((tuple(v.co),v.hide,v.select) for v in m.vertices),
        tuple((tuple(e.vertices),e.hide,e.select,e.use_seam,e.use_edge_sharp) for e in m.edges),
        tuple((tuple(p.vertices),p.material_index,p.hide,p.select,p.use_smooth) for p in m.polygons),
        tuple((l.vertex_index,l.edge_index) for l in m.loops),
        tuple((uv.name,bool(uv.active),bool(uv.active_render),bool(uv.active_clone),tuple(tuple(u.vector) for u in uv.uv))
              for uv in m.uv_layers),
        tuple((a.name,a.domain,a.data_type,tuple(x.value for x in a.data) if a.data_type in {"INT","BOOLEAN"} else ())
              for a in m.attributes),
        (m.attributes.active.name if m.attributes.active is not None else None,m.attributes.active_index),
        (colors.active_color.name if colors.active_color else None,colors.render_color_index,colors.default_color_name),
        o.active_material_index if o.material_slots else None,
        tuple((slot.slot_index,slot.link) for slot in o.material_slots),
    )


def registry():
    return {
        m.name_full:(m.users,m.use_fake_user,m.use_extra_user,m.use_nodes,tuple(m.diffuse_color),
           None if m.node_tree is None else tuple((n.name,n.type,n.label,tuple(n.inputs["Base Color"].default_value)
            if n.type=="BSDF_PRINCIPLED" else None) for n in m.node_tree.nodes))
        for m in bpy.data.materials
    }


def payload(o,name="Ordinary Color",color=RGB):
    return {"index":o.active_material_index,"fromCount":len(o.material_slots),"name":name,"color":color}


def run(o,d):
    return native.create_bind_material_slot(o,d,LIMIT,material_slot_state=material_slot_state)


def block(o,*,preview=False):
    return native.material_slot_create_bind_block(o,LIMIT,material_slot_state=material_slot_state,preview=preview,full=True)


def expect_reject(o,d,text,*,error=ValueError):
    seed=frozen_mesh(o),material_slot_state(o),registry()
    try:
        run(o,d)
    except error as exc:
        assert text in str(exc),str(exc)
    else:
        raise AssertionError("unexpected create+bind success")
    assert seed==(frozen_mesh(o),material_slot_state(o),registry())


def shader_proof(m,color):
    assert m.library is None and not m.use_fake_user and not m.use_extra_user
    assert not m.is_grease_pencil and m.use_nodes and m.node_tree.is_embedded_data
    assert len(m.node_tree.nodes)==2 and len(m.node_tree.links)==1
    bsdf=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    out=next(n for n in m.node_tree.nodes if n.type=="OUTPUT_MATERIAL")
    assert out.inputs["Surface"].links[0].from_node==bsdf
    assert tuple(m.diffuse_color)==tuple(bsdf.inputs["Base Color"].default_value)==color
    assert bsdf.inputs["Alpha"].default_value==1 and not bsdf.inputs["Base Color"].is_linked
    assert bsdf.inputs["Roughness"].default_value==.5
    assert bsdf.inputs["Metallic"].default_value==0
    assert bsdf.inputs["IOR"].default_value==1.5
    assert bsdf.inputs["Specular IOR Level"].default_value==.5


def native_expect(o,name):
    index=o.active_material_index
    context=(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    me=frozen_mesh(o)
    ids=registry()
    old=material_slot_state(o)
    slots=list(o.data.materials)
    native_id=set(bpy.data.materials)
    assert block(o) is None and "预览" in block(o,preview=True)
    ret=run(o,payload(o,name))
    assert ret=={"index":index,"name":name,"diffuseColor":list(COLOR)}
    new=o.active_material
    shader_proof(new,COLOR)
    assert new.name==name and new.users==1 and o.user_of_id(new)==0 and o.data.user_of_id(new)==1
    assert bpy.data.user_map(subset={new})[new]=={o.data}
    assert set(bpy.data.materials)==native_id|{new}
    old_reg=registry()
    assert old_reg.pop(name)[0]==1 and old_reg==ids
    slots[index]=new
    assert list(o.data.materials)==slots and len(o.material_slots)==len(slots)
    row={"index":index,"link":"DATA","dataMaterialName":name,
         "material":{"name":name,"diffuseColor":list(COLOR),"useNodes":True,"origin":"LOCAL"}}
    old["slots"][index]=row
    assert material_slot_state(o)==old and frozen_mesh(o)==me
    assert context==(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    assert "空槽" in block(o)
    return new


def native_case():
    outside=scene("Unchanged object",count=1,empty=True)
    bpy.context.view_layer.objects.active=outside
    outside.select_set(True)
    old=scene("Sealed original editing cage")
    o_state=frozen_mesh(outside)
    occupied=old.data.materials[0]
    prefix="精"*21
    native_expect(old,prefix)
    assert frozen_mesh(outside)==o_state and old.data.materials[0]==old.data.materials[2]==occupied
    largest=scene("128 registered slots",count=128)
    native_expect(largest,"Full slot table with  一个空槽")
    assert len(largest.material_slots)==128
    implicit=scene("Implicit zero material labels",count=1,implicit=True)
    assert implicit.data.attributes.get("material_index") is None
    native_expect(implicit,"Empty slot for existing default faces")
    assert implicit.data.attributes.get("material_index") is None
    no_faces=scene("Future mesh",count=1,empty=True)
    native_expect(no_faces,"Color before geometry")
    safe_object_role=scene("Other allowed empty OBJECT row")
    safe_object_role.material_slots[2].link="OBJECT"
    assert safe_object_role.material_slots[2].material is None and safe_object_role.data.materials[2] is not None
    native_expect(safe_object_role,"Object-empty elsewhere remains empty")


def guard_case():
    o=scene("Read-only or malformed project targets")
    d=payload(o)
    for patch in (
        {"index":True},{"fromCount":False},{"index":0},{"fromCount":127},{"fromCount":129},
        {"index":-1},{"index":.25},{"fromCount":0},{"name":None},{"name":" "},{"name":"E "},
        {"name":"\ufeffE"},{"name":"E\u0082"},{"name":"E\x00a"},{"name":"\ud800"},{"name":"色"*21+"y"},
        {"color":[.2,.3,True]},{"color":[.2,.3,math.nan]},{"color":[.2,.3,-.00001]},
        {"color":[.2,.3,math.inf]},{"color":[.2,.3,1.00001]},{"color":RGB+[1]},{"color":tuple(RGB)},{"force":True},
    ):
        expect_reject(o,{**d,**patch},"")
    with tempfile.TemporaryDirectory(prefix="mat18-collision-") as temp:
        external=Path(temp)/"old-linked.blend"
        m=bpy.data.materials.new("Linked exact collision")
        bpy.data.libraries.write(str(external),{m})
        bpy.data.materials.remove(m,do_unlink=False)
        with bpy.data.libraries.load(str(external),link=True) as (_src,to):
            to.materials=["Linked exact collision"]
        assert to.materials[0].library
        expect_reject(o,{**d,"name":to.materials[0].name},"同名")
        o.data.materials[2]=to.materials[0]
        assert "链接" in block(o)
        expect_reject(o,d,"链接")
        o.data.materials[2]=o.data.materials[0]
    previous=o.data.materials[0]
    expect_reject(o,{**d,"name":previous.name},"同名")
    o.data.materials[1]=previous
    expect_reject(o,d,"空槽")
    o.data.materials[1]=None
    o.material_slots[1].link="OBJECT"
    expect_reject(o,d,"OBJECT")
    o.material_slots[1].link="DATA"
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=previous
    expect_reject(o,d,"覆盖")
    o.material_slots[2].link="DATA"
    assert o.user_of_id(previous)==1 and "未显示" in block(o)
    expect_reject(o,d,"未显示")
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=None
    o.material_slots[2].link="DATA"
    assert block(o) is None
    o.data.attributes["material_index"].data[0].value=-1
    expect_reject(o,d,"负数")
    o.data.attributes["material_index"].data[0].value=1
    o.data.polygons[0].hide=True
    expect_reject(o,d,"隐藏")
    o.data.polygons[0].hide=False
    child=bpy.data.objects.new("Direct owner",None)
    bpy.context.scene.collection.objects.link(child)
    child.parent=o
    expect_reject(o,d,"数据直接引用")
    child.parent=None
    alias=bpy.data.objects.new("Shares target data",o.data)
    bpy.context.scene.collection.objects.link(alias)
    expect_reject(o,d,"单用户")
    bpy.data.objects.remove(alias,do_unlink=True)
    o.hide_select=True
    expect_reject(o,d,"不可选")
    o.hide_select=False
    mod=o.modifiers.new("Changes topology","BEVEL")
    expect_reject(o,d,"修改器")
    o.modifiers.remove(mod)
    for target in (scene("No existing slot",count=0,empty=True),scene("129 slots",count=129,empty=True)):
        assert block(target)
        expect_reject(target,payload(target),"")


def rollback_case():
    o=scene("Rollback before and after native assignments")
    old=set(bpy.data.materials)
    d=payload(o,"Only new Material can be removed")
    allocator,configure,set_slot=native._allocate,native._configure,native._set_slot
    def allocated_then_raises(name):
        allocator(name)
        raise RuntimeError("allocator injected after native allocation")
    def configured_then_raises(m,color):
        configure(m,color)
        raise RuntimeError("configuration injected after native nodes")
    def assigned_then_raises(ob,i,m):
        set_slot(ob,i,m)
        raise RuntimeError("setter injected after native binding")
    def wrong_name(name):
        return allocator("Newly allocated unexpected name")
    for attr, fn, msg, kind in (
        ("_allocate",allocated_then_raises,"after native allocation",RuntimeError),
        ("_allocate",wrong_name,"精确名称",ValueError),
        ("_allocate",lambda _:o.data.materials[0],"精确名称",ValueError),
        ("_configure",configured_then_raises,"after native nodes",RuntimeError),
        ("_set_slot",assigned_then_raises,"after native binding",RuntimeError),
        ("_set_slot",lambda *_:None,"未只在",ValueError),
    ):
        original=getattr(native,attr)
        setattr(native,attr,fn)
        try:
            expect_reject(o,d,msg,error=kind)
        finally:
            setattr(native,attr,original)
        assert set(bpy.data.materials)==old and block(o) is None
    assert bpy.data.materials.get(d["name"]) is None
    native_expect(o,d["name"])


def archive_case():
    o=scene("Original native archive")
    with tempfile.TemporaryDirectory(prefix="mat18-archive-") as temp:
        src,out=(Path(temp)/x for x in ("source.blend","result.blend"))
        bpy.ops.wm.save_as_mainfile(filepath=str(src),copy=True)
        seed=src.read_bytes()
        bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
        o=bpy.data.objects["Original native archive"]
        initial=frozen_mesh(o)
        next_name="复"*21
        native_expect(o,next_name)
        expected=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(out),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(out),load_ui=False,use_scripts=False)
        o=bpy.data.objects["Original native archive"]
        assert frozen_mesh(o)==initial and material_slot_state(o)==expected and o.active_material.name==next_name
        shader_proof(o.active_material,COLOR)
        assert o.active_material.users==1
        assert src.read_bytes()==seed
        bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
        restored=bpy.data.objects["Original native archive"]
        assert frozen_mesh(restored)==initial and restored.active_material is None
        assert bpy.data.materials.get(next_name) is None


def material_cap_case():
    o=scene("Bounded original material registry",count=1,empty=True)
    for i in range(4095-len(bpy.data.materials)):
        bpy.data.materials.new(f"MAT18 capacity material {i}")
    assert len(bpy.data.materials)==4095
    native_expect(o,"4096th legal project material")
    fresh=scene("Fresh target at next registry size",count=1,empty=True)
    # scene() allocates a deliberately unrelated material even for this one-slot target.
    bpy.data.materials.remove(bpy.data.materials[fresh.name+" prior"],do_unlink=False)
    assert len(bpy.data.materials)==4096
    assert "4096" in block(fresh)
    expect_reject(fresh,payload(fresh,"Do not create the 4097th ID"),"4096")


def data_cap_case():
    o=scene("Bounded incoming project data items",count=2,empty=True)
    keep=scene("Independent second empty target",count=1,empty=True)
    def item_count():
        return sum(len(getattr(bpy.data,p.identifier)) for p in bpy.data.bl_rna.properties if p.type=="COLLECTION")
    for i in range(8191-item_count()):
        bpy.data.collections.new(f"MAT18 capacity collection {i}")
    assert item_count()==8191
    native_expect(o,"8192nd legal project ID")
    assert item_count()==8192 and "8192" in block(keep)
    expect_reject(keep,payload(keep,"No over-budget project ID"),"8192")


def shared_guard_case():
    o=scene("Share only the synchronous full snapshot proof")
    binder=native.bind_guard
    calls=[]
    ownercheck=binder._direct_owners
    try:
        def observed(obj,materials):
            calls.append(obj.name)
            return ownercheck(obj,materials)
        binder._direct_owners=observed
        def checked(preview=False):
            state=material_slot_state(o)
            prior=binder.material_slot_bind_block(o,LIMIT,material_slot_state=material_slot_state,state=state,
                                                preview=preview,full=True)
            return native.material_slot_create_bind_block(o,LIMIT,material_slot_state=material_slot_state,state=state,
                       preview=preview,full=True,verified_bind_block=prior)
        assert checked() is None and len(calls)==1
        assert block(o) is None and len(calls)==2 # standalone preflight remains complete
        assert "预览" in checked(True) and len(calls)==2
        o.data.attributes["material_index"].data[0].value=-1
        assert "负数" in checked() and len(calls)==2
        o.data.attributes["material_index"].data[0].value=1
        parent=bpy.data.objects.new("External owner after old snapshot",None)
        bpy.context.scene.collection.objects.link(parent)
        parent.parent=o
        assert "引用" in checked() and len(calls)==3
        expect_reject(o,payload(o),"引用")
        assert len(calls)==4 # actual POST repeats ownership verification
        parent.parent=None
        assert checked() is None and len(calls)==5
        # An already verified MAT-17 can still be blocked by creation-specific
        # project-ID reservation; this check must not be shared or omitted.
        cap=binder.MAX_PROJECT_MATERIALS
        try:
            binder.MAX_PROJECT_MATERIALS=len(bpy.data.materials)
            assert "4096" in checked() and len(calls)==6
            expect_reject(o,payload(o),"4096")
            assert len(calls)==6
        finally:
            binder.MAX_PROJECT_MATERIALS=cap
    finally:
        binder._direct_owners=ownercheck


if __name__=="__main__":
    c=os.environ["MAT18_CASE"]
    {"native":native_case,"guard":guard_case,"rollback":rollback_case,"archive":archive_case,
     "material_cap":material_cap_case,"data_cap":data_cap_case,"shared_guard":shared_guard_case}[c]()
    print("MAT18_CREATE_BIND_PASS",c)
