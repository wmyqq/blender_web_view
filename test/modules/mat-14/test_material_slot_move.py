"""Blender 4.3.2 native active material slot move conformance."""
from pathlib import Path
import sys,os,tempfile
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path[:0]=[str(HERE),
              *(str(ROOT/"server"/"modules"/n) for n in ("mat-14","mat-01","mat-03","mat-06","mat-10")),
              *(str(HERE.parent.parent/n/"native") for n in ("mat01-draft","mat03-draft","mat06-draft","mat10-draft"))]
import material_slot_move as msl
from material_slots import material_slot_state
from probe_move import mat,mesh_obj,raw,bind,topo,add_metadata,names_active

LIMIT=30_000

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def block(obj,**kw):
    return msl.material_slot_move_block(obj,LIMIT,material_slot_state=material_slot_state,**kw)

def command(obj, direction, **change):
    return {"index":obj.active_material_index,"fromCount":len(obj.material_slots),"direction":direction,**change}

def move(obj,direction,**change):
    return msl.move_material_slot(obj,command(obj,direction,**change),LIMIT,material_slot_state=material_slot_state)

def native_values(obj):
    return [p.material_index for p in obj.data.polygons]

def occupants(o):
    rows=bind(o)
    # The Mesh and Object pointer roles move with the slot even if OBJECT is
    # empty, so this also verifies Workbench's underlying DATA-mode fallback.
    return tuple(rows[p.material_index][1:] for p in o.data.polygons)

def users():
    return tuple((m.name,m.as_pointer(),m.users,m.use_fake_user) for m in bpy.data.materials)

def signature(o):
    return (topo(o),bind(o),native_values(o),o.active_material_index,o.select_get(),
            bpy.context.view_layer.objects.active,users())

def reject(o,reason,direction="UP",**change):
    before=signature(o)
    old=msl._move_native
    # Guard inputs must never reach Blender's native remap.
    def tripwire(*a):
        raise AssertionError("rejected command tried to move natively")
    msl._move_native=tripwire
    try:
        try:
            move(o,direction,**change)
        except ValueError as ex:
            assert reason in str(ex),(str(ex),reason)
        else:
            raise AssertionError("unsafe move accepted")
    finally:
        msl._move_native=old
    assert signature(o)==before

def mixed():
    reset()
    a,b,c,d=[mat(n) for n in ("MAT14 Orange","MAT14 Grey","MAT14 Teal","MAT14 Object override")]
    o=mesh_obj("Mixed object data slots")
    other=mesh_obj("Original actual active object and selection")
    other.select_set(True)
    bpy.context.view_layer.objects.active=other
    for m in (a,b,b,c):
        o.data.materials.append(m)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=d
    o.material_slots[3].link="OBJECT"
    o.material_slots[3].material=None
    raw(o,[1,2,3])
    add_metadata(o)
    weight=o.data.attributes.new("Unedited FACE float witness","FLOAT","FACE")
    weight.data.foreach_set("value",[.75,.25,.5])
    o.active_material_index=2
    original=o.data
    old=topo(o),bind(o),occupants(o),users(),tuple(x.value for x in weight.data)
    rev0=signature(o)
    assert block(o,state=material_slot_state(o)) is None
    assert move(o,"UP")=={"index":2,"fromCount":4,"direction":"UP","activeIndex":1,"remappedFaces":2}
    assert native_values(o)==[2,1,3] and topo(o)==old[0] and occupants(o)==old[2] and users()==old[3]
    assert original==o.data and tuple(v.value for v in weight.data)==old[4]
    assert bind(o)==((0,"DATA",a.name,a.name),(1,"DATA",b.name,b.name),
                    (2,"OBJECT",b.name,d.name),(3,"OBJECT",c.name,None))
    assert bpy.context.view_layer.objects.active==other and other.select_get() and not o.select_get()
    assert move(o,"DOWN")=={"index":1,"fromCount":4,"direction":"DOWN","activeIndex":2,"remappedFaces":2}
    assert signature(o)==rev0
    o.active_material_index=2
    assert move(o,"DOWN")=={"index":2,"fromCount":4,"direction":"DOWN","activeIndex":3,"remappedFaces":2}
    assert native_values(o)==[1,3,2] and occupants(o)==old[2] and users()==old[3]
    assert bind(o)[2]==(2,"OBJECT",c.name,None)

def implicit():
    reset()
    a,b,c=[mat(n) for n in ("One","Two","Three")]
    for n,active,expected,faces,focus_mode in (
       ("Moving original default slot0",0,[1,1,1],3,"UV"),
       ("Moving two unused slots creates exactly explicit zeros",1,[0,0,0],3,"UV"),
       ("No original faces supports zero-size typed layer",0,[],0,"UV"),
       ("Explicitly no old generic focus",0,[1,1,1],3,"None"),
       ("Existing original active color attribute",0,[1,1,1],3,"Color"),
    ):
        o=mesh_obj(n,faces)
        m=o.data
        for one in (a,b,c): m.materials.append(one)
        add_metadata(o)
        uv=m.uv_layers.new(name="Original secondary generic focus")
        color=m.color_attributes.new(name="Original linear CORNER color",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.active_color=color
        m.color_attributes.render_color_index=m.color_attributes.active_color_index
        if focus_mode=="None":m.attributes.active=None
        elif focus_mode=="Color":m.attributes.active=m.attributes.get(color.name)
        else:m.attributes.active=m.attributes.get(uv.name)
        if faces:
            color.data[0].color=(.2,.1,.3,.5)
        o.active_material_index=active
        before=topo(o)
        old_color=(m.color_attributes.active_color.name,m.color_attributes.active_color_index,
                   m.color_attributes.render_color_index,m.color_attributes.default_color_name,
                   tuple(tuple(elem.color) for elem in color.data))
        old_focus=names_active(o)
        old_occupants=occupants(o)
        assert [p.material_index for p in m.polygons]==[0]*faces
        assert m.attributes.get("material_index") is None
        assert not block(o)
        result=move(o,"DOWN")
        assert result["activeIndex"]==active+1 and result["remappedFaces"]==(faces if active==0 else 0)
        assert native_values(o)==expected and occupants(o)==old_occupants
        assert topo(o)[:-2]==before[:-2]  # exact values of all old UV/pin plus topology and selection
        schema=topo(o)[-2]
        assert schema.count(("material_index","FACE","INT"))==1
        assert tuple(row for row in schema if row[0]!="material_index")==before[-2]
        assert len(m.attributes["material_index"].data)==faces
        assert names_active(o)[0]==old_focus[0]
        if focus_mode=="None":
            assert names_active(o)==(None,-1)
        else:
            # Active name is the contract; a previously lower FACE domain inserted
            # attribute may legitimately move the numeric position of CORNER items.
            assert names_active(o)[1]>=0
        assert old_color==(m.color_attributes.active_color.name,m.color_attributes.active_color_index,
                           m.color_attributes.render_color_index,m.color_attributes.default_color_name,
                           tuple(tuple(elem.color) for elem in color.data))

def boundaries():
    reset()
    a,b=[mat(n) for n in ("One","Two")]
    o=mesh_obj("Boundary slot active")
    o.data.materials.append(a); o.data.materials.append(b)
    assert not block(o)
    reject(o,"边界")
    o.active_material_index=1
    reject(o,"边界","DOWN")
    reject(o,"已变化",index=0)
    reject(o,"已变化",fromCount=3)
    for invalid in (None,True,False,"up","",1):
        reject(o,"UP 或 DOWN",invalid)
    reject(o,"UP 或 DOWN",index=True)
    reject(o,"UP 或 DOWN",fromCount=True)
    for values in ([-1,0,1],[0,2,1],[0,1,2147483647],[0,-65535,1]):
        raw(o,values)
        assert "负数或越界" in block(o)
        reject(o,"负数或越界")
    raw(o,[0,1,0])
    # No slots or one already-existing slot are structurally unavailable.
    no=mesh_obj("No or one slot")
    assert "没有足够" in block(no)
    no.data.materials.append(None)
    assert "没有足够" in block(no)
    # Both raw slots empty and identical are still distinct indices.
    empty=mesh_obj("Both empty and independent")
    empty.data.materials.append(None)
    empty.data.materials.append(None)
    raw(empty,[0,1,0])
    empty.active_material_index=1
    assert move(empty,"UP")=={"index":1,"fromCount":2,"direction":"UP","activeIndex":0,"remappedFaces":3}
    assert native_values(empty)==[1,0,1]
    full=mesh_obj("128 slots with duplicate IDs",0)
    for _ in range(128): full.data.materials.append(a)
    full.active_material_index=127
    assert move(full,"UP")=={"index":127,"fromCount":128,"direction":"UP","activeIndex":126,"remappedFaces":0}
    assert len(full.material_slots)==128

def scope():
    reset()
    a,b,hiding=[mat(n) for n in ("A source","B source","Former OBJECT pointer")]
    o=mesh_obj("Protected identity")
    o.data.materials.append(a); o.data.materials.append(b)
    o.active_material_index=1
    for elem in (o.data.vertices[0],o.data.edges[0],o.data.polygons[0]):
        elem.hide=True
        reject(o,"隐藏元素")
        elem.hide=False
    o.hide_select=True
    reject(o,"隐藏或不可选")
    o.hide_select=False
    o.hide_set(True)
    reject(o,"隐藏或不可选")
    o.hide_set(False)
    a0=bpy.data.objects.new("Native shared data alias",o.data)
    bpy.context.scene.collection.objects.link(a0)
    reject(o,"单用户")
    bpy.data.objects.remove(a0,do_unlink=True)
    o.shape_key_add(name="Basis")
    reject(o,"形态键")
    o.shape_key_clear()
    mod=o.modifiers.new("Protected modifier","SOLIDIFY")
    reject(o,"修改器")
    o.modifiers.remove(mod)
    o.keyframe_insert(data_path="location",frame=1,index=0)
    reject(o,"动画")
    o.animation_data_clear()
    assert "预览" in block(o,preview=True)
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=hiding
    o.material_slots[0].link="DATA"
    assert o.user_of_id(hiding)==1 and o.material_slots[0].material==a
    assert "无法核对" in block(o,state=material_slot_state(o))
    reject(o,"无法核对")
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=None
    o.material_slots[0].link="DATA"
    assert block(o) is None
    with tempfile.TemporaryDirectory(prefix="mat14-linked-") as tmp:
        src=Path(tmp)/"external.blend"
        library=mat("True library Material")
        bpy.data.libraries.write(str(src),{library})
        saved=src.read_bytes()
        bpy.data.materials.remove(library)
        with bpy.data.libraries.load(str(src),link=True) as (f,t):
            t.materials=["True library Material"]
        o.data.materials.append(t.materials[0])
        assert "链接或库覆盖" in block(o)
        reject(o,"链接或库覆盖")
        assert src.read_bytes()==saved

def archive():
    reset()
    a,b,c=[mat(n) for n in ("Archive A","Archive B","Archive C")]
    o=mesh_obj("Archive original Mesh Object")
    for m in (a,b,c):o.data.materials.append(m)
    add_metadata(o)
    u=o.data.uv_layers.new(name="Focus when saved")
    o.data.attributes.active=o.data.attributes.get(u.name)
    o.active_material_index=0
    with tempfile.TemporaryDirectory(prefix="mat14-archive-") as tmp:
        src=Path(tmp)/"source.blend"; dst=Path(tmp)/"target.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(src),copy=True)
        disk=src.read_bytes()
        starting_shape=topo(o)[:-2]
        source_slots=occupants(o)
        source_users=tuple((m.name,m.users) for m in bpy.data.materials)
        assert move(o,"DOWN")["activeIndex"]==1
        assert names_active(o)[0]=="Focus when saved"
        bpy.ops.wm.save_as_mainfile(filepath=str(dst),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(dst))
        reopened=bpy.data.objects["Archive original Mesh Object"]
        assert bind(reopened)==((0,"DATA","Archive B","Archive B"),(1,"DATA","Archive A","Archive A"),
                               (2,"DATA","Archive C","Archive C"))
        assert occupants(reopened)==source_slots and native_values(reopened)==[1,1,1]
        assert names_active(reopened)[0]=="Focus when saved" and topo(reopened)[:-2]==starting_shape
        assert reopened.active_material_index==1
        assert tuple((m.name,m.users) for m in bpy.data.materials)==source_users
        assert src.read_bytes()==disk

if __name__=="__main__":
    case=os.environ["MAT14_CASE"]
    {"mixed":mixed,"implicit":implicit,"boundaries":boundaries,"scope":scope,"archive":archive}[case]()
    print("MAT14_NATIVE_PASS",case)
