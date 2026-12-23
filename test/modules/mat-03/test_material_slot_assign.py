"""Standalone Blender 4.3.2 native contract for the MAT-03 assign leaf."""
from array import array
import os
from pathlib import Path
import sys
import tempfile
import time

import bmesh
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
if MODULES.is_dir():
    sys.path[:0]=[str(MODULES/"mat-01"),str(MODULES/"mat-03")]
else:
    sys.path.insert(0,str(HERE.parents[1]/"mat01-draft"/"native"))
sys.path.insert(0,str(HERE))
from material_slots import material_slot_state
import material_slot_assign as native

LIMIT=30_000
KEY="material_index"


def fixture(label, count=6, *, with_flags=True, with_mats=True):
    m=bpy.data.meshes.new(label)
    vs=[(3*i+x,y,0) for i in range(count) for x,y in ((0,0),(1,0),(0,1))]
    m.from_pydata(vs,[],[(3*i,3*i+1,3*i+2) for i in range(count)])
    m.update()
    o=bpy.data.objects.new(label,m)
    bpy.context.scene.collection.objects.link(o)
    if with_mats:
        base=bpy.data.materials.new(label+" shared slot color")
        base.diffuse_color=(.125,.25,.75,1)
        second=bpy.data.materials.new(label+" under empty override")
        second.diffuse_color=(.375,.5,.25,1)
        for mat in (base,base,None,second):
            m.materials.append(mat)
        o.material_slots[3].link="OBJECT"
        o.material_slots[3].material=None
    if with_flags:
        for name in ("Primary UV","Render and Clone UV"):
            m.uv_layers.new(name=name,do_init=True)
        m.uv_layers.active_index=0
        m.uv_layers[1].active_render=True
        m.uv_layers[1].active_clone=True
        for name,indices in ((".pn.Primary UV",[4]),(".vs.Primary UV",[]),(".es.Render and Clone UV",[6])):
            a=m.attributes.new(name=name,type="BOOLEAN",domain="CORNER")
            for i in indices:
                a.data[i].value=True
        m.color_attributes.new(name="My Color A",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.new(name="My Color B",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.active_color=m.color_attributes["My Color B"]
        m.color_attributes.render_color_index=0
        m.attributes.new(name="Face Focus",type="BOOLEAN",domain="FACE")
        m.attributes.active=m.attributes["Face Focus"]
        m.vertices[0].select=True
        m.edges[0].use_seam=True
        m.edges[1].use_edge_sharp=True
        m.polygons[0].use_smooth=True
        m.polygons[-1].select=True
    return o


def indices(o):
    return tuple(p.material_index for p in o.data.polygons)


def raw_set(o, data):
    m=o.data
    a=m.attributes.get(KEY)
    if a is None:
        a=m.attributes.new(name=KEY,type="INT",domain="FACE")
    for i,value in enumerate(data):
        a.data[i].value=value


def stable(o):
    m=o.data
    colors=m.color_attributes
    generic=m.attributes.active
    return (
        tuple((tuple(v.co),v.select,v.hide) for v in m.vertices),
        tuple((tuple(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp) for e in m.edges),
        tuple((tuple(f.vertices),f.select,f.hide,f.use_smooth) for f in m.polygons),
        tuple((l.vertex_index,l.edge_index) for l in m.loops),
        tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
              for u in m.uv_layers),
        tuple((a.name,a.data_type,a.domain,tuple(x.value for x in a.data) if a.data_type=="BOOLEAN" else ())
              for a in m.attributes if a.name!=KEY),
        None if generic is None else generic.name,
        (colors.active_color.name if colors.active_color else None,
         colors.render_color_index,colors.default_color_name),
        tuple((s.slot_index,s.link,s.material.name if s.material else None) for s in o.material_slots),
        tuple((a.name,array("f",a.diffuse_color).tobytes(),a.users) if a else None for a in m.materials),
        o.active_material_index if o.material_slots else None,
    )


def run(o, ids, index, *, mode="f", extra=None, limit=LIMIT):
    p={"mode":mode,"ids":ids,"index":index}
    p.update(extra or {})
    return native.assign_material_slot(o,p,limit,material_slot_state=material_slot_state)


def expect(o, ids, index, expected):
    before=indices(o)
    schema=stable(o)
    groups=(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    files=(set(bpy.data.scenes),set(bpy.data.meshes),set(bpy.data.objects),set(bpy.data.materials))
    count=sum(a!=b for a,b in zip(before,expected))
    assert count and run(o,ids,index)=={"index":index,"selectedFaces":len(ids),"changedFaces":count}
    assert indices(o)==expected and stable(o)==schema
    assert groups==(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    assert files==(set(bpy.data.scenes),set(bpy.data.meshes),set(bpy.data.objects),set(bpy.data.materials))


def rejected(o, ids, index, message, **opts):
    before,stored=stable(o),indices(o)
    schema=tuple((a.name,a.data_type,a.domain) for a in o.data.attributes)
    try:
        run(o,ids,index,**opts)
    except ValueError as err:
        assert message in str(err),str(err)
    else:
        raise AssertionError("unexpectedly accepted unsafe assign")
    assert indices(o)==stored and stable(o)==before
    assert tuple((a.name,a.data_type,a.domain) for a in o.data.attributes)==schema


def oracle_assign(o,index,ids):
    c=bpy.context
    c.scene.tool_settings.mesh_select_mode=(False,False,True)
    for item in c.selected_objects:
        item.select_set(False)
    o.select_set(True)
    c.view_layer.objects.active=o
    o.active_material_index=index
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    try:
        bm=bmesh.from_edit_mesh(o.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            for elem in seq:
                elem.select=False
        bm.faces.ensure_lookup_table()
        for i in ids:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert {i for i,f in enumerate(bm.faces) if f.select}==set(ids)
        bmesh.update_edit_mesh(o.data,loop_triangles=False,destructive=False)
        assert bpy.ops.object.material_slot_assign.poll()
        assert bpy.ops.object.material_slot_assign()=={"FINISHED"}
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}


def native_case():
    for target in (1,2,3):
        o=fixture(f"Slot {target} Subject")
        witness=fixture(f"Slot {target} Independent Blender Oracle")
        current=(0,target,2,32767,2147483647,-7)
        raw_set(o,current)
        raw_set(witness,current)
        oracle_assign(witness,target,[0,1])
        assert indices(witness)[:2]==(target,target)
        assert indices(witness)[4]!=2147483647
        assert witness.data.attributes.get(".vs.Primary UV") is None
        o.active_material_index=target
        expected=(target,target,*current[2:])
        alias_m=o.data.copy()
        alias=bpy.data.objects.new(f"Distinct ID alias {target}",alias_m)
        bpy.context.scene.collection.objects.link(alias)
        bpy.context.view_layer.objects.active=alias
        alias.select_set(True)
        o.select_set(False)
        alias_before=stable(alias),indices(alias)
        expect(o,[1,0],target,expected)
        assert (stable(alias),indices(alias))==alias_before
        assert o.data.attributes.get(".vs.Primary UV") is not None
        rejected(o,[0,1],target,"没有变化")
    fresh=fixture("No material_index")
    assert KEY not in fresh.data.attributes
    rejected(fresh,[0,1],0,"没有变化")
    assert KEY not in fresh.data.attributes
    m=fresh.data
    m.attributes.active=m.color_attributes["My Color B"]
    fresh.active_material_index=1
    expect(fresh,[1],1,(0,1,0,0,0,0))
    assert KEY in m.attributes and m.attributes.active.name=="My Color B"
    fresh.active_material_index=0
    expect(fresh,[1],0,(0,)*6)
    assert KEY in m.attributes   # No proactive cleanup of the existing builtin array.
    missing=fixture("No generic attribute focus")
    hidden_attr=missing.data.attributes.get(".select_vert")
    assert hidden_attr is not None
    missing.data.attributes.active=hidden_attr
    assert missing.data.attributes.active is None
    missing.active_material_index=1
    expect(missing,[1],1,(0,1,0,0,0,0))
    assert missing.data.attributes.active is None


def invalid_case():
    o=fixture("Scope Negatives")
    o.active_material_index=2
    for data in ([],[0,0],[1,True],[1.0],["1"],[-1],[6],tuple([1]),list(range(2001))):
        rejected(o,data,2,"不同的有效原始面")
    rejected(o,[1],2,"参数无效",mode="v")
    rejected(o,[1],True,"参数无效")
    rejected(o,[1],2,"参数无效",extra={"fromIndex":0})
    rejected(o,[1],4,"超出")
    rejected(o,[1],1,"活动材质槽")
    rejected(o,[1],2,"上限",limit=1)
    empty=fixture("No Slots",with_mats=False)
    rejected(empty,[1],0,"没有已有")
    o.data.polygons[1].hide=True
    rejected(o,[0,1],2,"隐藏面")
    o.data.polygons[1].hide=False
    p=o.data.polygons[1]
    edge=o.data.loops[p.loop_start].edge_index
    v=p.vertices[0]
    o.data.edges[edge].hide=True
    rejected(o,[0,1],2,"关联隐藏")
    o.data.edges[edge].hide=False
    o.data.vertices[v].hide=True
    rejected(o,[0,1],2,"关联隐藏")
    o.data.vertices[v].hide=False
    o.data.polygons[5].hide=True
    o.data.edges[o.data.loops[o.data.polygons[5].loop_start].edge_index].hide=True
    o.data.vertices[o.data.polygons[5].vertices[0]].hide=True
    expect(o,[0,1],2,(2,2,0,0,0,0))  # unrelated hidden data intact
    blocked=fixture("Native Material Attribute collision")
    bogus=blocked.data.attributes.new(name="Unexpected float",type="FLOAT",domain="POINT")
    bogus.name=KEY
    assert blocked.data.attributes[KEY].data_type=="FLOAT"
    # Don't ask the malformed builtin's polygon getter for a baseline.
    before=stable(blocked)
    try:
        run(blocked,[0],0)
    except ValueError as error:
        assert "属性类型" in str(error)
    else:
        raise AssertionError("accepted malformed native builtin")
    assert stable(blocked)==before and blocked.data.attributes[KEY].name==KEY


def scopes_case():
    o=fixture("Scope Owner")
    o.active_material_index=1
    sibling=bpy.data.objects.new("True shared Mesh",o.data)
    bpy.context.scene.collection.objects.link(sibling)
    rejected(o,[0],1,"单用户")
    for selected in bpy.context.selected_objects:
        selected.select_set(False)
    sibling.select_set(True)
    o.select_set(False)
    bpy.context.view_layer.objects.active=sibling
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    try:
        assert o.mode=="OBJECT" and o.data.is_editmode
        bm=bmesh.from_edit_mesh(o.data)
        before=tuple((f.material_index,f.select) for f in bm.faces)
        rejected(o,[0],1,"原生编辑模式")
        assert tuple((f.material_index,f.select) for f in bm.faces)==before
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}
    bpy.data.objects.remove(sibling,do_unlink=True)
    mod=o.modifiers.new("Mirror","MIRROR")
    rejected(o,[0],1,"无修改器")
    o.modifiers.remove(mod)
    o.shape_key_add(name="Basis")
    rejected(o,[0],1,"形态键")
    o.shape_key_clear()
    o.keyframe_insert(data_path="location",frame=1)
    rejected(o,[0],1,"动画")
    o.animation_data_clear()
    o.hide_set(True)
    rejected(o,[0],1,"隐藏或不可选")
    o.hide_set(False)
    col=bpy.data.collections.new("Locked")
    bpy.context.scene.collection.children.link(col)
    col.objects.link(o)
    bpy.context.scene.collection.objects.unlink(o)
    col.hide_select=True
    bpy.context.view_layer.update()
    assert not o.hide_select and o not in bpy.context.selectable_objects
    rejected(o,[0],1,"隐藏或不可选")
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    assert o in bpy.context.selectable_objects
    expect(o,[0],1,(1,0,0,0,0,0))


def transaction_case():
    original=native._set_face_slot
    for data in (None,(-7,2147483647,65536,0,1,2)):
        o=fixture("Rolled back")
        if data is not None:
            raw_set(o,data)
        o.active_material_index=3
        def fail(mesh,i,index):
            original(mesh,i,index)
            if i==1:
                raise ValueError("injected postsetter")
        try:
            native._set_face_slot=fail
            rejected(o,[0,1],3,"injected postsetter")
        finally:
            native._set_face_slot=original
    with tempfile.TemporaryDirectory(prefix="mate-assign-") as temp:
        original_path=Path(temp)/"provider.blend"
        out=Path(temp)/"host.blend"
        provider=fixture("Linked Mesh and Slots")
        bpy.data.libraries.write(str(original_path),{provider})
        mesh=provider.data
        bpy.data.objects.remove(provider,do_unlink=True)
        bpy.data.meshes.remove(mesh)
        with bpy.data.libraries.load(str(original_path),link=True) as (f,t):
            t.objects=["Linked Mesh and Slots"]
        linked=t.objects[0]
        bpy.context.scene.collection.objects.link(linked)
        rejected(linked,[0],0,"可编辑本地")
        local=bpy.data.objects.new("Local Object on Linked Mesh",linked.data)
        bpy.context.scene.collection.objects.link(local)
        rejected(local,[0],0,"可编辑本地")
        other=fixture("Local Mesh on Linked Material")
        other.data.materials[1]=linked.data.materials[0]
        other.active_material_index=1
        assert material_slot_state(other)["slots"][1]["material"]["origin"]=="LINKED"
        before=original_path.read_bytes()
        expect(other,[1],1,(0,1,0,0,0,0))
        bpy.ops.wm.save_as_mainfile(filepath=str(out),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(out))
        other=bpy.data.objects["Local Mesh on Linked Material"]
        assert indices(other)==(0,1,0,0,0,0) and other.active_material_index==1
        assert material_slot_state(other)["slots"][1]["material"]["origin"]=="LINKED"
        assert original_path.read_bytes()==before


def limits_case():
    o=fixture("2001 faces",count=2001,with_flags=False)
    o.active_material_index=1
    rejected(o,list(range(2001)),1,"2000")
    t=time.perf_counter()
    assert run(o,list(range(2000)),1)=={"index":1,"selectedFaces":2000,"changedFaces":2000}
    assert indices(o)==(1,)*2000+(0,)
    print(f"2000 explicit original RNA face writes: {time.perf_counter()-t:.4f} s")


if __name__=="__main__":
    case=os.environ["MAT_ASSIGN_TEST"]
    {"native":native_case,"invalid":invalid_case,"scopes":scopes_case,
     "transaction":transaction_case,"limits":limits_case}[case]()
    print("MATERIAL_SLOT_ASSIGN_NATIVE PASS",case)
