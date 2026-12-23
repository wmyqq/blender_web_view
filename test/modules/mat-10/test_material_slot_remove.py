"""Real Blender 4.3.2 MAT-10: strictly unused slot, no orphan or face rebinding."""
from collections import Counter
from pathlib import Path
import os,sys,tempfile,time,statistics

import bpy
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path[:0]=[
    str(HERE),*(str(ROOT/"server"/"modules"/n) for n in ("mat-10","mat-06","mat-01")),
    *(str(HERE.parent.parent/n/"native") for n in ("mat06-draft","mat01-draft"))]
import material_slot_remove as msl
from material_slots import material_slot_state
from probe_remove import mat,mesh_obj,raw,bind,topo,add_metadata

LIMIT=30000

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def block(o,full=False):
    return msl.material_slot_remove_block(o,LIMIT,material_slot_state=material_slot_state,full=full)

def remove(o,**data):
    args={"index":o.active_material_index,"fromCount":len(o.material_slots),**data}
    return msl.remove_material_slot(o,args,LIMIT,material_slot_state=material_slot_state)

def signature(o):
    return (topo(o), bind(o), tuple(p.material_index for p in o.data.polygons),
            o.active_material_index,o.select_get(),bpy.context.view_layer.objects.active,
            tuple((m.name,m.users,m.use_fake_user) for m in bpy.data.materials))

def reject(o,reason,**data):
    before=signature(o)
    try:
        remove(o,**data)
    except ValueError as error:
        assert reason in str(error),(reason,str(error))
    else:
        raise AssertionError(("Unexpected valid deletion", data))
    assert before==signature(o)

def occupant(o):
    return tuple(o.material_slots[p.material_index].material for p in o.data.polygons)

def add_complex(m):
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    t=m.node_tree.nodes.new("ShaderNodeTexChecker")
    m.node_tree.links.new(t.outputs["Color"],p.inputs["Base Color"])
    m["Witness"]="原生原材质"

def success():
    reset()
    a,b,c,d,u,x=[mat(n) for n in ("Red Fixture","Blue Shared","Underlying C","Underlying D","Object Painted","Complex reused")]
    add_complex(x)
    o=mesh_obj("Target Native Middle")
    other=mesh_obj("Other actual active and selected")
    other.data.materials.append(x)
    other.select_set(True)
    bpy.context.view_layer.objects.active=other
    for m in (a,b,b,c,d,x):o.data.materials.append(m)
    o.material_slots[3].link="OBJECT"
    o.material_slots[3].material=u
    o.material_slots[4].link="OBJECT"
    o.material_slots[4].material=None
    raw(o,[0,2,4])
    add_metadata(o)
    o.active_material_index=1
    topo0=topo(o)
    mats0=occupant(o)
    assert not block(o) and not block(o,True)
    with tempfile.TemporaryDirectory(prefix="mat10-save-") as tmp:
        src=Path(tmp)/"source.blend"
        dest=Path(tmp)/"out.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(src),copy=True)
        saved=src.read_bytes()
        witnesses=signature(other)
        count_before=b.users
        assert remove(o)=={"index":1,"remainingCount":5,"activeIndex":1,"remappedFaces":2}
        assert [p.material_index for p in o.data.polygons]==[0,1,3]
        assert occupant(o)==mats0 and topo(o)==topo0
        assert bpy.context.view_layer.objects.active==other and other.select_get()
        # The other object's structure unchanged. The only users delta is b.
        assert tuple(x for x in signature(other)[:-1])==witnesses[:-1] and b.users==count_before-1
        assert bind(o)==((0,"DATA",a.name,a.name),(1,"DATA",b.name,b.name),(2,"OBJECT",c.name,u.name),
                         (3,"OBJECT",d.name,None),(4,"DATA",x.name,x.name))
        assert x["Witness"]=="原生原材质" and x.use_nodes and len(x.node_tree.nodes)==3
        bpy.ops.wm.save_as_mainfile(filepath=str(dest),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(dest))
        o=bpy.data.objects["Target Native Middle"]
        assert [m.name if m else None for m in occupant(o)]==["Red Fixture","Blue Shared",None]
        assert topo(o)==topo0 and [p.material_index for p in o.data.polygons]==[0,1,3]
        assert bpy.data.materials["Blue Shared"].users==count_before-1
        assert bpy.data.materials["Complex reused"]["Witness"]=="原生原材质"
        assert src.read_bytes()==saved

def first_last_zero():
    reset()
    a,b,c,d=[mat(n) for n in ("A","B","C","D")]
    handles=[
        ("First DATA empty",[None,b,c],0,None,[1,2,1],[0,1,0],0,3),
        ("Last DATA empty",[a,b,None],2,None,[0,1,0],[0,1,0],1,0),
        ("First OBJECT empty",[a,b,c],0,False,[1,2,1],[0,1,0],0,3),
        ("First OBJECT with same ID as backing",[a,b,c],0,a,[1,2,1],[0,1,0],0,3),
        ("Middle OBJECT with different ID",[a,b,c],1,d,[0,2,2],[0,1,1],1,2),
    ]
    for name,chosen,index,over,prior,after,active,shift in handles:
        o=mesh_obj(name)
        for m in chosen:o.data.materials.append(m)
        if over is not None:
            o.material_slots[index].link="OBJECT"
            o.material_slots[index].material=over if over is not False else None
        raw(o,prior)
        o.active_material_index=index
        add_metadata(o)
        identity=occupant(o)
        before=topo(o)
        uses={m:m.users for m in (a,b,c,d)}
        drops=Counter(m for m in (chosen[index],over) if m is not None and m is not False)
        assert remove(o)=={"index":index,"remainingCount":2,"activeIndex":active,"remappedFaces":shift}
        assert [p.material_index for p in o.data.polygons]==after
        assert topo(o)==before and identity==occupant(o)
        assert all(m.users==v-drops[m] for m,v in uses.items())
    for name,kind,explicit in (("empty no layer","EMPTY",False),("empty explicit bool","EMPTY",True),
                               ("point only","POINT",True),("line only","LINE",False)):
        o=mesh_obj(name,0)
        if kind!="EMPTY":
            o.data.clear_geometry()
            v=[(0,0,0),(1,0,0)] if kind=="LINE" else [(0,0,0)]
            o.data.from_pydata(v,[(0,1)] if kind=="LINE" else [],[])
            o.data.update()
        o.data.materials.append(None)
        if explicit:
            raw(o,[])
        add_metadata(o)
        before=topo(o)
        assert remove(o)=={"index":0,"remainingCount":0,"activeIndex":None,"remappedFaces":0}
        assert topo(o)==before and o.active_material_index==0
        assert material_slot_state(o)=={"slots":[],"activeIndex":None,"block":None}
    implicit=mesh_obj("Implicit three faces, remove tail")
    implicit.data.materials.append(a)
    implicit.data.materials.append(b)
    implicit.active_material_index=1
    assert remove(implicit)=={"index":1,"remainingCount":1,"activeIndex":0,"remappedFaces":0}
    assert not implicit.data.attributes.get("material_index")
    full=mesh_obj("128 existing native slots",0)
    for _ in range(128):full.data.materials.append(None)
    full.active_material_index=127
    assert remove(full)=={"index":127,"remainingCount":127,"activeIndex":126,"remappedFaces":0}

def rejects():
    reset()
    a,b=mat("A protected"),mat("B protected")
    o=mesh_obj("Raw index and role rejection")
    o.data.materials.append(None)
    o.data.materials.append(a)
    assert "仍被" in block(o)
    reject(o,"仍被") # implicit index 0 same as a used empty slot
    raw(o,[0,1,0])
    o.active_material_index=1
    reject(o,"仍被")
    for bad in ([1,0,-2],[2,0,0],[0,0,2147483647]):
        raw(o,bad)
        reject(o,"负数或越界")
    raw(o,[0,0,0])
    for inp in ({"index":True},{"index":"1"},{"fromCount":True},{"fromCount":4.0},{"index":-4}):
        reject(o,"有效",**inp)
    reject(o,"已变化",index=0)
    reject(o,"已变化",fromCount=3)
    for entity in (o.data.vertices[0],o.data.edges[0],o.data.polygons[0]):
        entity.hide=True
        reject(o,"隐藏元素")
        entity.hide=False
    o.hide_select=True
    reject(o,"隐藏或不可选")
    o.hide_select=False
    o.hide_set(True)
    reject(o,"隐藏或不可选")
    o.hide_set(False)
    alias=bpy.data.objects.new("Alias same Mesh",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,"单用户")
    bpy.data.objects.remove(alias,do_unlink=True)
    o.shape_key_add(name="Basis")
    reject(o,"形态键")
    o.shape_key_clear()
    mod=o.modifiers.new("Unused but protected modifier","MIRROR")
    reject(o,"修改器")
    o.modifiers.remove(mod)
    o.keyframe_insert(data_path="location",index=0,frame=1)
    reject(o,"动画")
    o.animation_data_clear()
    assert "预览" in msl.material_slot_remove_block(o,LIMIT,material_slot_state=material_slot_state,preview=True)
    target=mesh_obj("No slots")
    assert "没有已有" in block(target)
    assert not block(o) and not block(o,True)

def references():
    reset()
    a=mat("Still live")
    b=mat("Would become an orphan",False)
    ob=mesh_obj("Before new orphan")
    ob.data.materials.append(a)
    ob.data.materials.append(b)
    ob.active_material_index=1
    reject(ob,"最后一个使用者")
    assert b.users==1 and not b.use_fake_user
    alias_o=mesh_obj("Other object preserves reference")
    alias_o.data.materials.append(b)
    assert remove(ob)=={"index":1,"remainingCount":1,"activeIndex":0,"remappedFaces":0}
    assert alias_o.data.materials[0]==b and b.users==1
    ghost=mat("Former override which RNA hides")
    hidden=mesh_obj("DATA concealed previous Object Pointer")
    hidden.data.materials.append(a)
    hidden.data.materials.append(b)
    hidden.material_slots[1].link="OBJECT"
    hidden.material_slots[1].material=ghost
    hidden.material_slots[1].link="DATA"
    hidden.active_material_index=1
    assert hidden.material_slots[1].material==b and hidden.user_of_id(ghost)==1
    assert block(hidden) is None  # optional shallow hint alone would miss this
    state=material_slot_state(hidden)
    before=signature(hidden)
    assert "无法核对" in msl.material_slot_remove_block(
        hidden,LIMIT,material_slot_state=material_slot_state,state=state,preview=False,full=True)
    assert "无法核对" in msl.material_slot_remove_block(
        hidden,LIMIT,material_slot_state=material_slot_state,state=state,preview=False)
    assert before==signature(hidden)
    reject(hidden,"无法核对")
    hidden.material_slots[1].link="OBJECT"
    hidden.material_slots[1].material=None
    hidden.material_slots[1].link="DATA"
    assert hidden.user_of_id(ghost)==0
    assert not block(hidden,True)
    assert remove(hidden)["remainingCount"]==1
    with tempfile.TemporaryDirectory(prefix="mat10-source-") as tmp:
        src=Path(tmp)/"source.blend"
        link_mat=mat("Actual linked material provider")
        obj=mesh_obj("Linked original Mesh provider")
        obj.data.materials.append(mat("Linked attached Data"))
        bpy.data.libraries.write(str(src),{link_mat,obj})
        b0=src.read_bytes()
        bpy.data.materials.remove(link_mat)
        datablock=obj.data
        bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.meshes.remove(datablock)
        with bpy.data.libraries.load(str(src),link=True) as (orig,names):
            names.materials=["Actual linked material provider"]
            names.objects=["Linked original Mesh provider"]
        linked=names.materials[0]
        linked_obj=names.objects[0]
        bpy.context.scene.collection.objects.link(linked_obj)
        assert "本地网格" in block(linked_obj)
        o=mesh_obj("Original local object referencing linked Material")
        o.data.materials.append(a)
        o.data.materials.append(linked)
        o.data.materials.append(None)
        o.active_material_index=1
        reject(o,"链接或覆盖")
        o.active_material_index=2
        assert remove(o)["remainingCount"]==2 and o.data.materials[1]==linked
        assert src.read_bytes()==b0

def budget():
    for size,slots,faces in ((1,2,1000),(128,16,1000)):
        reset()
        materials=[mat(f"Typical local material {i:04}") for i in range(size)]
        o=mesh_obj("Typical native material snapshot witness",faces)
        for i in range(slots):
            o.data.materials.append(materials[i % size])
        o.active_material_index=slots-1
        raw(o,[0]*faces)
        state=material_slot_state(o)
        ts=[]
        for _ in range(12):
            t=time.perf_counter()
            r=msl.material_slot_remove_block(o,LIMIT,material_slot_state=material_slot_state,state=state,full=True)
            ts.append((time.perf_counter()-t)*1000)
            assert r is None,r
        print("MAT10_NATIVE_BUDGET",dict(catalog=size,slots=slots,faces=faces,full=True,
              first=ts[0],median=statistics.median(ts),max=max(ts)))
    reset()
    names=[mat(f"Registry Material {i:04}",False) for i in range(4096)]
    o=mesh_obj("30k original polys with 128 live slot rows",0)
    o.data.clear_geometry()
    o.data.from_pydata([(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)]*30000)
    o.data.update()
    for i in range(128):
        o.data.materials.append(names[i])
    o.material_slots[127].link="OBJECT"
    o.material_slots[127].material=names[4095]
    names[127].use_fake_user=True
    names[4095].use_fake_user=True
    o.active_material_index=127
    raw(o,[0]*30000)
    state=material_slot_state(o)
    for full in (False,True):
        ts=[]
        for _ in range(12):
            t=time.perf_counter()
            r=msl.material_slot_remove_block(o,LIMIT,material_slot_state=material_slot_state,state=state,full=full)
            ts.append((time.perf_counter()-t)*1000)
            assert r is None,r
        print("MAT10_NATIVE_BUDGET",dict(catalog=4096,slots=128,faces=30000,full=full,
              first=ts[0],median=statistics.median(ts),max=max(ts)))
    assert remove(o)["remainingCount"]==127
    o0=mesh_obj("Catalog beyond cap",0)
    o0.data.materials.append(None)
    mat("One too many")
    assert "4096" in block(o0)
    reject(o0,"4096")

if __name__=="__main__":
    test=os.environ["MAT10_CASE"]
    {"success":success,"edges":first_last_zero,"rejects":rejects,"refs":references,"budget":budget}[test]()
    print("MAT10_NATIVE_PASS",test)
