"""Blender 4.3.2 MAT-16: native + without Material creation or assignment."""
from pathlib import Path
import sys,os,tempfile
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path[:0]=[str(HERE),
              *(str(ROOT/"server"/"modules"/n) for n in ("mat-16","mat-01","mat-05","mat-06","mat-10")),
              *(str(HERE.parent.parent/n/"native") for n in ("mat01-draft","mat05-draft","mat06-draft","mat10-draft"))]
import material_slot_empty_add as add_native
from material_slots import material_slot_state
from material_display import original_material_colors
from probe_empty import mat,mesh_obj,raw,bind,topo,add_metadata,direct_users

LIMIT=30_000

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def data(o,**patch):
    t=material_slot_state(o)
    return {"fromCount":len(t["slots"]),"fromIndex":t["activeIndex"],**patch}

def add(o,**patch):
    return add_native.add_empty_material_slot(o,data(o,**patch),LIMIT,material_slot_state=material_slot_state)

def block(o,**kw):
    return add_native.material_slot_empty_add_block(o,LIMIT,material_slot_state=material_slot_state,**kw)

def native_sig(o):
    return (topo(o),bind(o),tuple(p.material_index for p in o.data.polygons),o.active_material_index,
            direct_users(o),bpy.context.view_layer.objects.active,o.select_get(),bpy.context.preferences.edit.material_link)

def reject(o,reason,**kw):
    before=native_sig(o)
    saved_func=add_native._add_native
    def tripwire(*aw):
        raise AssertionError("guard failure should never invoke native add")
    add_native._add_native=tripwire
    try:
        try:
            add(o,**kw)
        except ValueError as error:
            assert reason in str(error),(str(error),reason)
        else:
            raise AssertionError("unexpected valid add")
    finally:
        add_native._add_native=saved_func
    assert native_sig(o)==before

def first_slots():
    reset()
    prefs=bpy.context.preferences.edit
    old_pref=prefs.material_link
    try:
        for choice,role in (("OBDATA","DATA"),("OBJECT","OBJECT")):
            prefs.material_link=choice
            for title,faces,authored in (("implicit0-F3",3,False),("explicit0-F3",3,True),
                                         ("no faces implicit",0,False),("no faces authored",0,True)):
                o=mesh_obj(choice+" "+title,faces)
                if authored:raw(o,[0]*faces)
                add_metadata(o)
                color_before=original_material_colors(o)
                t=topo(o),direct_users(o)
                assert block(o,state=material_slot_state(o)) is None
                assert add(o)=={"index":0,"count":1,"link":role}
                assert bind(o)==((0,role,None,None),)
                assert topo(o)==t[0] and direct_users(o)==t[1]
                assert tuple(p.material_index for p in o.data.polygons)==(0,)*faces
                assert (o.data.attributes.get("material_index") is not None)==authored
                assert original_material_colors(o)==color_before
                assert o.active_material_index==0 and prefs.material_link==choice
        for kind in ("POINT","LINE","EMPTY"):
            o=mesh_obj("mesh of kind "+kind,0)
            if kind!="EMPTY":
                o.data.clear_geometry()
                points=[(0,0,0),(1,0,0)] if kind=="LINE" else [(0,0,0)]
                o.data.from_pydata(points,[(0,1)] if kind=="LINE" else [],[])
                o.data.update()
            prefs.material_link="OBDATA"
            topology=topo(o)
            assert add(o)=={"index":0,"count":1,"link":"DATA"}
            assert topo(o)==topology and len(o.data.polygons)==0
    finally:
        prefs.material_link=old_pref

def inherited_and_archive():
    reset()
    prefs=bpy.context.preferences.edit
    old_pref=prefs.material_link
    m,b,c=[mat(n) for n in ("Slot DATA Azul","Original OBJECT Pink","Backing of original OBJECT empty")]
    o=mesh_obj("MAT16 preserved mixed slots")
    for material in (m,m,c):o.data.materials.append(material)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=b
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=None
    raw(o,[0,1,2])
    add_metadata(o)
    outsider=mesh_obj("Truly active unrelated mesh")
    outsider.select_set(True)
    outsider.data.materials.append(m)
    bpy.context.view_layer.objects.active=outsider
    try:
        with tempfile.TemporaryDirectory(prefix="mat16-native-") as tmp:
            src=Path(tmp)/"source.blend"
            dst=Path(tmp)/"append.blend"
            bpy.ops.wm.save_as_mainfile(filepath=str(src),copy=True)
            before=src.read_bytes()
            native_before=topo(o)
            colors=original_material_colors(o)
            old=bind(o)
            old_users=direct_users(o)
            prefs.material_link="OBDATA"
            o.active_material_index=1
            assert add(o)=={"index":3,"count":4,"link":"OBJECT"}
            assert bind(o)==old+((3,"OBJECT",None,None),)
            # Extra slots can contribute a palette entry unreferenced by faces.
            resolved=lambda p:[p["palette"][i] for i in p["faceColor"]]
            assert resolved(original_material_colors(o))==resolved(colors)
            o.active_material_index=2
            assert add(o)=={"index":4,"count":5,"link":"OBJECT"}
            assert bind(o)[4]==(4,"OBJECT",None,None)
            prefs.material_link="OBJECT"
            o.active_material_index=0
            assert add(o)=={"index":5,"count":6,"link":"DATA"}
            expected=old+((3,"OBJECT",None,None),(4,"OBJECT",None,None),(5,"DATA",None,None))
            assert bind(o)==expected
            assert o.active_material_index==5 and direct_users(o)==old_users and topo(o)==native_before
            assert outsider.select_get() and bpy.context.view_layer.objects.active==outsider and not o.select_get()
            bpy.ops.wm.save_as_mainfile(filepath=str(dst),copy=True)
            bpy.ops.wm.open_mainfile(filepath=str(dst))
            reopened=bpy.data.objects["MAT16 preserved mixed slots"]
            assert bind(reopened)==expected and reopened.active_material_index==5
            assert direct_users(reopened)==old_users and topo(reopened)==native_before
            assert [p.material_index for p in reopened.data.polygons]==[0,1,2]
            assert src.read_bytes()==before
    finally:
        prefs.material_link=old_pref

def invalid():
    reset()
    a,b=mat("First Material"),mat("Second Material")
    o=mesh_obj("Native old indices")
    raw(o,[0,1,0])
    assert "负数或越界" in block(o)
    reject(o,"负数或越界")
    o.data.materials.append(a)
    o.data.materials.append(b)
    for bad in ([0,0,-1],[0,2,0],[0,32767,0]):
        raw(o,bad)
        assert "负数或越界" in block(o)
        reject(o,"负数或越界")
    raw(o,[0,0,1])
    assert block(o) is None
    for patch in ({"fromCount":True},{"fromIndex":False},{"fromCount":0,"fromIndex":0},{"fromCount":"2"},{"fromIndex":"0"}):
        reject(o,"有效的原生",**patch)
    reject(o,"已变化",fromIndex=1)
    reject(o,"已变化",fromCount=1)
    limit=mesh_obj("127 old to 128",0)
    for _ in range(127):
        limit.data.materials.append(None)
    assert add(limit)=={"index":127,"count":128,"link":"DATA"}
    assert "128" in block(limit)
    # Max-capped payload itself is not valid; a stale valid request also gets
    # the authoritative 128 block from actual native slot counts.
    reject(limit,"128",fromCount=127,fromIndex=126)

def scope():
    reset()
    a,old_over=mat("Existing local A"),mat("Previous Object-only material")
    o=mesh_obj("Protected source")
    o.data.materials.append(a)
    for element in (o.data.vertices[0],o.data.edges[0],o.data.polygons[0]):
        element.hide=True
        reject(o,"隐藏元素")
        element.hide=False
    o.hide_select=True
    reject(o,"隐藏或不可选")
    o.hide_select=False
    o.hide_set(True)
    reject(o,"隐藏或不可选")
    o.hide_set(False)
    alias=bpy.data.objects.new("Original shared data alias",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,"单用户")
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert "原生编辑" in block(o) and "原生编辑" in block(alias)
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.data.objects.remove(alias,do_unlink=True)
    o.shape_key_add(name="Basis")
    reject(o,"形态键")
    o.shape_key_clear()
    mod=o.modifiers.new("Protected shape generator","MIRROR")
    reject(o,"修改器")
    o.modifiers.remove(mod)
    o.keyframe_insert(data_path="location", index=0,frame=1)
    reject(o,"动画")
    o.animation_data_clear()
    assert "预览" in block(o,preview=True)
    empty=bpy.data.objects.new("Native actual Blender EMPTY object",None)
    bpy.context.scene.collection.objects.link(empty)
    assert "原始网格" in block(empty)
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=old_over
    o.material_slots[0].link="DATA"
    assert o.user_of_id(old_over)==1 and o.material_slots[0].material==a
    assert "无法核对" in block(o,state=material_slot_state(o))
    reject(o,"无法核对")
    o.material_slots[0].link="OBJECT"
    o.material_slots[0].material=None
    o.material_slots[0].link="DATA"
    assert block(o) is None
    with tempfile.TemporaryDirectory(prefix="mat16-library-") as t:
        path=Path(t)/"native_external.blend"
        external=mat("Material source library")
        bpy.data.libraries.write(str(path),{external})
        before=path.read_bytes()
        bpy.data.materials.remove(external)
        with bpy.data.libraries.load(str(path),link=True) as (f,out):
            out.materials=["Material source library"]
        o.data.materials.append(out.materials[0])
        assert "链接或库覆盖" in block(o)
        reject(o,"链接或库覆盖")
        assert path.read_bytes()==before

if __name__=="__main__":
    case=os.environ["MAT16_CASE"]
    {"first":first_slots,"archive":inherited_and_archive,"invalid":invalid,"scope":scope}[case]()
    print("MAT16_NATIVE_PASS",case)
