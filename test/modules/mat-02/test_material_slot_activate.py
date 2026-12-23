"""Standalone Blender 4.3.2 MAT-02 behavior, isolation, and archive checks."""
from array import array
import os
from pathlib import Path
import sys
import tempfile

import bmesh
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
if not MODULES.is_dir():
    MODULES=HERE.parents[1]/"mat01-draft"/"native"
    sys.path.insert(0,str(MODULES))
else:
    sys.path[:0]=[str(MODULES/"mat-01"),str(MODULES/"mat-02")]
sys.path.insert(0,str(HERE))
from material_slots import material_slot_state
import material_slot_activate as native


def fixture(label, *, count=4):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,2,1),(1,2,1)],[],
                     [(0,1,2,3),(3,2,5,4)])
    mesh.update()
    obj=bpy.data.objects.new(label,mesh)
    bpy.context.scene.collection.objects.link(obj)
    for i in range(count):
        if i==2:
            mesh.materials.append(None)
        else:
            m=bpy.data.materials.new(f"{label} Mat {i}")
            m.diffuse_color=(i*.0625,.25,.5,1)
            mesh.materials.append(m)
    if count>=4:
        obj.material_slots[1].link="OBJECT"
        obj.material_slots[1].material=mesh.materials[0]
        obj.material_slots[3].link="OBJECT"
        obj.material_slots[3].material=None
        mesh.polygons[0].material_index=2
        mesh.polygons[1].material_index=3
    mesh.polygons[1].select=True
    mesh.edges[1].use_seam=True
    mesh.vertices[1].select=True
    mesh.uv_layers.new(name="Native Edit UV",do_init=True)
    mesh.uv_layers.new(name="Render and Clone UV",do_init=True)
    mesh.uv_layers.active_index=0
    mesh.uv_layers[1].active_render=True
    mesh.uv_layers[1].active_clone=True
    pin=mesh.attributes.new(name=".pn.Native Edit UV",type="BOOLEAN",domain="CORNER")
    pin.data[1].value=True
    mesh.attributes.active=mesh.attributes["Native Edit UV"]
    obj.active_material_index=0
    return obj


def frozen(obj):
    mesh=obj.data
    return (
        tuple((s.slot_index,s.link,s.material.name if s.material else None) for s in obj.material_slots),
        tuple((m.name,array("f",m.diffuse_color).tobytes(),m.users) if m else None for m in mesh.materials),
        tuple((tuple(v.co),v.select,v.hide) for v in mesh.vertices),
        tuple((tuple(e.vertices),e.use_seam,e.select,e.hide) for e in mesh.edges),
        tuple((tuple(p.vertices),p.use_smooth,p.material_index,p.select,p.hide) for p in mesh.polygons),
        tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
              for u in mesh.uv_layers),
        tuple((a.name,a.data_type,a.domain,tuple(x.value for x in a.data) if a.data_type=="BOOLEAN" else ())
              for a in mesh.attributes),
        mesh.attributes.active.name if mesh.attributes.active is not None else None,
        tuple((m.name,m.type) for m in obj.modifiers),
    )


def change(o,index,old,extra=None):
    data={"index":index,"fromIndex":old}
    data.update(extra or {})
    return native.activate_material_slot(o,data,material_slot_state=material_slot_state)


def expect(o,index,old):
    old_data=frozen(o)
    state=material_slot_state(o)
    c=bpy.context
    native_state=(c.view_layer.objects.active,set(c.selected_objects),c.mode)
    before_ids=set(bpy.data.objects),set(bpy.data.meshes),set(bpy.data.materials)
    assert state["activeIndex"]==old
    assert change(o,index,old)=={"index":index,"fromIndex":old}
    assert material_slot_state(o)=={**state,"activeIndex":index}
    assert frozen(o)==old_data
    assert native_state==(c.view_layer.objects.active,set(c.selected_objects),c.mode)
    assert before_ids==(set(bpy.data.objects),set(bpy.data.meshes),set(bpy.data.materials))


def reject(o,index,old,msg,extra=None):
    state,content=material_slot_state(o),frozen(o)
    try:
        change(o,index,old,extra=extra)
    except ValueError as error:
        assert msg in str(error),str(error)
    else:
        raise AssertionError("unexpected accepted slot switch")
    assert material_slot_state(o)==state and frozen(o)==content


def native_case():
    o=fixture("Material Slot Case")
    alias=bpy.data.objects.new("Separate object on same mesh",o.data)
    bpy.context.scene.collection.objects.link(alias)
    alias.active_material_index=1
    alias.select_set(True)
    bpy.context.view_layer.objects.active=alias
    o.select_set(False)
    a=frozen(alias)
    o.lock_location=(True,True,True)   # Transform locks do not lock material focus.
    mod=o.modifiers.new("Mirror", "MIRROR")
    assert o.keyframe_insert(data_path="location",index=0,frame=1)
    base_action=o.animation_data.action
    original_curves=tuple((f.data_path,f.array_index) for f in base_action.fcurves)
    assert native.material_slot_activate_block(o,material_slot_state=material_slot_state,
        state=material_slot_state(o)) is None
    expect(o,3,0)  # Empty OBJECT override; no fallback to the mesh's slot 3.
    assert o.active_material is None and o.material_slots[3].link=="OBJECT" and o.data.materials[3] is not None
    expect(o,2,3)  # Empty DATA slot is also a real slot.
    assert o.active_material is None and o.material_slots[2].link=="DATA" and o.data.materials[2] is None
    expect(o,1,2)
    assert o.active_material==o.data.materials[0] and o.material_slots[1].link=="OBJECT"
    assert alias.active_material_index==1 and frozen(alias)==a
    assert o.animation_data.action==base_action
    assert tuple((f.data_path,f.array_index) for f in base_action.fcurves)==original_curves
    assert mod in o.modifiers.values()


def invalid_case():
    o=fixture("Invalid Slot Cases")
    for next_index,old,extra in ((True,0,None),(1,False,None),(1.0,0,None),("1",0,None),(1,None,None),
                                 (1,0,{"unexpected":1})):
        reject(o,next_index,old,"整数",extra)
    for next_index,old in ((-1,0),(4,0),(1,4),(1,-1),(1<<100,0)):
        reject(o,next_index,old,"超出")
    reject(o,1,2,"已变化")
    reject(o,0,0,"已经是")
    nobody=fixture("No Slots",count=0)
    assert material_slot_state(nobody)["activeIndex"] is None
    reject(nobody,0,0,"没有已有")
    slots=fixture("128 original slots",count=128)
    expect(slots,127,0)
    slots.data.materials.append(slots.data.materials[0])
    reject(slots,1,127,"超过 128")
    o.hide_set(True)
    reject(o,1,0,"隐藏")
    o.hide_set(False)
    o.hide_select=True
    reject(o,1,0,"不可选")
    o.hide_select=False
    c=bpy.data.collections.new("Locked Collection")
    bpy.context.scene.collection.children.link(c)
    c.objects.link(o)
    bpy.context.scene.collection.objects.unlink(o)
    c.hide_select=True
    bpy.context.view_layer.update()
    assert o.visible_get() and not o.hide_select and o not in bpy.context.selectable_objects
    reject(o,1,0,"不可选")
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    assert o in bpy.context.selectable_objects
    expect(o,1,0)
    def faulty_set(object,index):
        object.active_material_index=index
        raise ValueError("injected failure after native setter")
    original=native._set_native_index
    try:
        native._set_native_index=faulty_set
        reject(o,2,1,"injected failure")
    finally:
        native._set_native_index=original


def edit_case():
    a=fixture("Shared Specific Edit Owner")
    b=bpy.data.objects.new("In object mode sharing edited data",a.data)
    bpy.context.scene.collection.objects.link(b)
    for item in bpy.context.selected_objects:
        item.select_set(False)
    a.select_set(True)
    b.select_set(False)
    c=bpy.context
    c.view_layer.objects.active=a
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    try:
        assert a.mode=="EDIT" and b.mode=="OBJECT" and b.data.is_editmode
        bm=bmesh.from_edit_mesh(a.data)
        baseline=tuple((f.material_index,f.select) for f in bm.faces)
        for target in (a,b):
            assert "原生编辑模式" in native.material_slot_activate_block(target,material_slot_state=material_slot_state)
            reject(target,1,0,"原生编辑模式")
        assert tuple((f.material_index,f.select) for f in bm.faces)==baseline
        assert a.mode=="EDIT" and b.mode=="OBJECT"
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}
    expect(b,1,0)


def linked_case():
    with tempfile.TemporaryDirectory(prefix="mat02-linked-") as temp:
        library=Path(temp)/"source.blend"
        host=Path(temp)/"host.blend"
        src=fixture("Real Linked Provider")
        bpy.data.libraries.write(str(library),{src})
        data=src.data
        bpy.data.objects.remove(src,do_unlink=True)
        bpy.data.meshes.remove(data)
        with bpy.data.libraries.load(str(library),link=True) as (f,t):
            t.objects=["Real Linked Provider"]
        provider=t.objects[0]
        bpy.context.scene.collection.objects.link(provider)
        assert not provider.is_editable
        reject(provider,1,0,"可编辑的本地")
        local=bpy.data.objects.new("Local on Linked Mesh",provider.data)
        bpy.context.scene.collection.objects.link(local)
        assert local.is_editable and local.data.library is not None and not local.data.is_editable
        assert all(s["material"] is None or s["material"]["origin"]=="LINKED"
                   for s in material_slot_state(local)["slots"])
        expect(local,2,0)
        assert provider.active_material_index==0
        override=provider.override_create(remap_local_usages=False)
        assert override is not None and override.override_library is not None
        bpy.context.scene.collection.objects.link(override)
        reject(override,2,0,"可编辑的本地")
        before_lib=library.read_bytes()
        bpy.ops.wm.save_as_mainfile(filepath=str(host),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(host))
        reopened=bpy.data.objects["Local on Linked Mesh"]
        linked=bpy.data.objects.get(("Real Linked Provider",str(library)))
        if linked is None:
            linked=next(o for o in bpy.data.objects if o.name=="Real Linked Provider" and o.library is not None)
        assert reopened.active_material_index==2 and linked.active_material_index==0
        assert library.read_bytes()==before_lib


if __name__=="__main__":
    case=os.environ["MAT_ACTIVATE_TEST"]
    {"native":native_case,"invalid":invalid_case,"edit":edit_case,"linked":linked_case}[case]()
    print("MAT_SLOT_ACTIVATE_NATIVE PASS",case)
