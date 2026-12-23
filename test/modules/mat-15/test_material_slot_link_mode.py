"""Blender 4.3.2 MAT-15 native parity and preservation tests."""
from array import array
import math
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
if not MODULES.is_dir():
    MODULES=HERE.parent/"mat11-draft"/"integration-web"/"server"/"modules"
sys.path[:0]=[str(HERE),str(MODULES/"mat-01"),str(MODULES/"mat-15")]
from material_slots import material_slot_state
import material_slot_link_mode as native

LIMIT=30_000


def material(n,c):
    m=bpy.data.materials.new(n)
    m.diffuse_color=c
    return m


def fixture(label,*,empty=False):
    m=bpy.data.meshes.new(label)
    if not empty:
        m.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,2,1),(1,2,1)],[],
                      [(0,1,2,3),(3,2,5,4)])
        m.update()
    o=bpy.data.objects.new(label,m)
    bpy.context.scene.collection.objects.link(o)
    for mat in (material(label+" Red backing",(.65,.02,.03,1)), None,
                material(label+" Blue backing",(.02,.1,.7,1))):
        m.materials.append(mat)
    o.active_material_index=0
    if not empty:
        m.polygons[0].material_index=0
        m.polygons[1].material_index=2
        m.polygons[0].select=True
        m.polygons[1].use_smooth=True
        m.vertices[0].select=True
        m.edges[0].use_edge_sharp=True
        m.edges[1].use_seam=True
        for n in ("Active UV","Render UV"):
            m.uv_layers.new(name=n,do_init=True)
        m.uv_layers.active_index=0
        m.uv_layers[1].active_render=True
        m.uv_layers[1].active_clone=True
        m.attributes.new(name=".pn.Active UV",type="BOOLEAN",domain="CORNER").data[1].value=True
        m.attributes.new(name=".vs.Render UV",type="BOOLEAN",domain="CORNER")
        m.color_attributes.new(name="Color A",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.new(name="Color B",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.active_color=m.color_attributes["Color B"]
        m.color_attributes.render_color_index=0
        m.attributes.active=m.attributes["Active UV"]
    return o


def stable(o):
    m=o.data
    colors=m.color_attributes
    return (
        tuple((tuple(v.co),v.select,v.hide) for v in m.vertices),
        tuple((tuple(e.vertices),e.select,e.hide,e.use_edge_sharp,e.use_seam) for e in m.edges),
        tuple((tuple(f.vertices),f.select,f.hide,f.use_smooth,f.material_index) for f in m.polygons),
        tuple((c.vertex_index,c.edge_index) for c in m.loops),
        tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
              for u in m.uv_layers),
        tuple((a.name,a.data_type,a.domain,tuple(x.value for x in a.data) if a.data_type in {"BOOLEAN","INT"} else ())
              for a in m.attributes),
        (m.attributes.active.name if m.attributes.active else None,m.attributes.active_index),
        (colors.active_color.name if colors.active_color else None,colors.render_color_index,colors.default_color_name),
        tuple(mat.name if mat else None for mat in m.materials),
        o.active_material_index,
    )


def mat_state():
    return {m:(m.name,m.users,m.use_fake_user,array("f",m.diffuse_color).tobytes()) for m in bpy.data.materials}


def run(o,i,old,new,*,limit=LIMIT,extra=None):
    body={"index":i,"fromLink":old,"link":new}
    body.update(extra or {})
    return native.set_material_slot_link_mode(o,body,limit,material_slot_state=material_slot_state)


def expect(o,new):
    i=o.active_material_index
    before=material_slot_state(o)
    old=before["slots"][i]["link"]
    backing=o.data.materials[i]
    ctx=bpy.context
    selection=(ctx.view_layer.objects.active,set(ctx.selected_objects),ctx.mode)
    baseline=stable(o),mat_state()
    owner_refs={m:o.user_of_id(m) for m in bpy.data.materials}
    ids=(set(bpy.data.objects),set(bpy.data.meshes),set(bpy.data.materials))
    assert not any(owner_refs.values())
    assert run(o,i,old,new)=={"index":i,"fromLink":old,"link":new}
    assert (stable(o),mat_state())==baseline
    assert (ctx.view_layer.objects.active,set(ctx.selected_objects),ctx.mode)==selection
    assert {m:o.user_of_id(m) for m in bpy.data.materials}==owner_refs
    assert ids==(set(bpy.data.objects),set(bpy.data.meshes),set(bpy.data.materials))
    assert o.material_slots[i].link==new and o.material_slots[i].material==(backing if new=="DATA" else None)
    ctx.view_layer.update()
    ev=o.evaluated_get(ctx.evaluated_depsgraph_get())
    v=ev.material_slots[i].material
    assert (v.original if v else None)==backing
    expected=list(before["slots"])
    descriptor=None
    if new=="DATA" and backing is not None:
        color=list(backing.diffuse_color)
        if not all(math.isfinite(c) for c in color):
            color=None
        descriptor={"name":backing.name,"diffuseColor":color,"useNodes":bool(backing.use_nodes),
                    "origin":"OVERRIDE" if backing.override_library else "LINKED" if backing.library else "LOCAL"}
    expected[i]={**expected[i],"link":new,"material":descriptor}
    assert material_slot_state(o)=={**before,"slots":expected}


def reject(o,i,old,new,msg,**kwargs):
    before=stable(o),material_slot_state(o),mat_state()
    refs={m:o.user_of_id(m) for m in bpy.data.materials}
    try:
        run(o,i,old,new,**kwargs)
    except ValueError as err:
        assert msg in str(err),str(err)
    else:
        raise AssertionError("accepted unsupported slot-model change")
    assert before==(stable(o),material_slot_state(o),mat_state())
    assert refs=={m:o.user_of_id(m) for m in bpy.data.materials}


def full_block(o):
    return native.material_slot_link_mode_block(o,LIMIT,material_slot_state=material_slot_state,
        state=material_slot_state(o),full=True)


def native_case():
    o=fixture("Reversible Link")
    other=fixture("Native Active Not Target")
    bpy.context.view_layer.objects.active=other
    other.select_set(True)
    o.select_set(False)
    assert native.material_slot_link_mode_block(o,LIMIT,material_slot_state=material_slot_state,
        state=material_slot_state(o)) is None
    assert full_block(o) is None
    expect(o,"OBJECT")  # no copy: original effective empty despite red backing
    expect(o,"DATA")
    o.active_material_index=1
    expect(o,"OBJECT")  # both underlying and effective empty
    expect(o,"DATA")
    o.active_material_index=2
    o.data.materials[2].diffuse_color=(float("nan"),.25,.5,1)
    assert material_slot_state(o)["slots"][2]["material"]["diffuseColor"] is None
    expect(o,"OBJECT")
    expect(o,"DATA")
    empty=fixture("Unshaped setup",empty=True)
    expect(empty,"OBJECT")
    expect(empty,"DATA")


def reject_case():
    o=fixture("Negative Cases")
    reject(o,True,"DATA","OBJECT","参数")
    reject(o,1,"DATA","OBJECT","活动材质槽")
    reject(o,0,"OBJECT","DATA","槽或链接模式")
    reject(o,0,"DATA","MESH","参数")
    reject(o,0,"DATA","DATA","已经是")
    reject(o,0,"DATA","OBJECT","参数",extra={"extra":True})
    o.data.attributes["material_index"].data[0].value=-7
    assert "越界或负数" in full_block(o)
    reject(o,0,"DATA","OBJECT","越界或负数")
    o.data.attributes["material_index"].data[0].value=0
    o.data.polygons[0].hide=True
    reject(o,0,"DATA","OBJECT","隐藏元素")
    o.data.polygons[0].hide=False
    o.hide_set(True)
    reject(o,0,"DATA","OBJECT","隐藏或不可选")
    o.hide_set(False)
    mod=o.modifiers.new("Unapproved stack","MIRROR")
    reject(o,0,"DATA","OBJECT","无修改器")
    o.modifiers.remove(mod)
    o.keyframe_insert(data_path="location",index=0,frame=1)
    reject(o,0,"DATA","OBJECT","动画")
    o.animation_data_clear()
    cap=native.MAX_PROJECT_MATERIALS
    try:
        native.MAX_PROJECT_MATERIALS=1
        reject(o,0,"DATA","OBJECT","超过 4096")
    finally:
        native.MAX_PROJECT_MATERIALS=cap
    reject(o,0,"DATA","OBJECT","编辑上限",limit=1)
    budget=native.MAX_PROJECT_COLLECTION_ITEMS
    try:
        native.MAX_PROJECT_COLLECTION_ITEMS=1
        assert "工程数据项超过" in full_block(o)
        reject(o,0,"DATA","OBJECT","工程数据项超过")
    finally:
        native.MAX_PROJECT_COLLECTION_ITEMS=budget
    broken=fixture("Bad face material attribute")
    broken.data.attributes.remove(broken.data.attributes["material_index"])
    broken.data.attributes.new(name="Wrong FLOAT",type="FLOAT",domain="POINT")
    broken.data.attributes["Wrong FLOAT"].name="material_index"
    assert "索引属性无效" in full_block(broken)


def ownership_case():
    o=fixture("Native Ownership")
    same=o.data.materials[0]
    another=material("Foreign Object override",(.1,.8,.06,1))
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=same
    reject(o,0,"OBJECT","DATA","非空 OBJECT")
    o.material_slots[0].link="DATA"
    assert o.user_of_id(same)==1 and effective(o,0)==same
    assert native.material_slot_link_mode_block(o,LIMIT,material_slot_state=material_slot_state) is None
    assert "未显示的 OBJECT" in full_block(o)
    reject(o,0,"DATA","OBJECT","未显示的 OBJECT")
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=None
    o.material_slots[0].link="DATA"
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=another
    reject(o,0,"DATA","OBJECT","非空 OBJECT")
    o.material_slots[2].link="DATA"
    assert o.user_of_id(another)==1
    assert "未显示的 OBJECT" in full_block(o)
    reject(o,0,"DATA","OBJECT","未显示的 OBJECT") # other slot's hidden pointer
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=None
    o.material_slots[2].link="DATA"
    alias=bpy.data.objects.new("Shared data",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,0,"DATA","OBJECT","单用户")
    bpy.data.objects.remove(alias,do_unlink=True)
    child=bpy.data.objects.new("Actual downstream dependent",None)
    bpy.context.scene.collection.objects.link(child)
    child.parent=o
    assert "其他数据直接引用" in full_block(o)
    reject(o,0,"DATA","OBJECT","其他数据直接引用")
    bpy.data.objects.remove(child,do_unlink=True)
    observer=bpy.data.objects.new("Uncounted Mesh dependency",None)
    bpy.context.scene.collection.objects.link(observer)
    fc=observer.driver_add("location",0)
    var=fc.driver.variables.new()
    var.type="SINGLE_PROP"
    var.targets[0].id_type="MESH"
    var.targets[0].id=o.data
    var.targets[0].data_path='["observer"]'
    o.data["observer"]=0.0
    assert o.data.users==1 and observer in bpy.data.user_map(subset={o.data})[o.data]
    assert "其他数据直接引用" in full_block(o)
    reject(o,0,"DATA","OBJECT","其他数据直接引用")
    bpy.data.objects.remove(observer,do_unlink=True)
    del o.data["observer"]
    assert full_block(o) is None
    expect(o,"OBJECT")


def effective(o,i):
    return o.material_slots[i].material


def rollback_case():
    o=fixture("Known Rollback")
    original=native._set_link
    try:
        def after(obj,index,mode):
            original(obj,index,mode)
            raise ValueError("injected bit write error")
        native._set_link=after
        reject(o,0,"DATA","OBJECT","injected bit write")
    finally:
        native._set_link=original
    expect(o,"OBJECT")
    try:
        native._set_link=after
        reject(o,0,"OBJECT","DATA","injected bit write")
    finally:
        native._set_link=original
    expect(o,"DATA")


def archives_case():
    with tempfile.TemporaryDirectory(prefix="mat15-archives-") as t:
        folder=Path(t)
        lib=folder/"outside.blend"
        local_data=folder/"old-data.blend"
        local_object=folder/"new-object.blend"
        linked=material("Linked backing stays linked",(.24,.6,.1,1))
        bpy.data.libraries.write(str(lib),{linked})
        bpy.data.materials.remove(linked)
        with bpy.data.libraries.load(str(lib),link=True) as (f,d):
            d.materials=["Linked backing stays linked"]
        linked=d.materials[0]
        o=fixture("Linked Backing Plain Object")
        o.data.materials[0]=linked
        assert o.user_of_id(linked)==0 and o.data.user_of_id(linked)==1 and linked.library is not None
        bpy.ops.wm.save_as_mainfile(filepath=str(local_data),copy=True)
        originals={x:x.read_bytes() for x in (lib,local_data)}
        expected=stable(o)
        expect(o,"OBJECT")
        ob_state=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(local_object),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(local_object),load_ui=False,use_scripts=False)
        o=bpy.data.objects["Linked Backing Plain Object"]
        assert stable(o)==expected and material_slot_state(o)==ob_state
        assert o.material_slots[0].link=="OBJECT" and o.material_slots[0].material is None
        assert o.data.materials[0].library is not None
        expect(o,"DATA")
        bpy.ops.wm.open_mainfile(filepath=str(local_data),load_ui=False,use_scripts=False)
        o=bpy.data.objects["Linked Backing Plain Object"]
        assert stable(o)==expected and o.material_slots[0].link=="DATA" and o.material_slots[0].material.library is not None
        assert {x:x.read_bytes() for x in (lib,local_data)}==originals


if __name__=="__main__":
    case=os.environ["MAT_LINK_TEST"]
    {"native":native_case,"reject":reject_case,"ownership":ownership_case,
     "rollback":rollback_case,"archives":archives_case}[case]()
    print("MAT15_MATERIAL_SLOT_LINK_MODE_PASS",case)
