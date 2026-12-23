"""Standalone Linux Blender 4.3.2 MAT-17 existing slot binding contract."""
from array import array
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
sys.path[:0]=[str(MODULES/name) for name in ("mat-01","mat-09","mat-06","mat-17")]
from material_slots import material_slot_state
import material_slot_bind as native

LIMIT=30_000


def material(name,rgb=(.125,.625,.25),nodes=False):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1.)
    if nodes:
        m.use_nodes=True
        p=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
        p.inputs["Base Color"].default_value=(*rgb,1.)
        p.inputs["Roughness"].default_value=.125
        p.inputs["Metallic"].default_value=.625
        m.node_tree.nodes.new("ShaderNodeRGB").label="Intentionally existing third node"
    return m


def fixture(name,*,count=3,empty=False):
    m=bpy.data.meshes.new(name)
    if not empty:
        m.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,2,1),(1,2,1)],[],
                      [(0,1,2,3),(3,2,5,4)])
        m.update()
    o=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(o)
    if count:
        fixed=material(name+" unchanged")
        for j in range(count):
            m.materials.append(None if j==1 or count==1 else fixed)
        o.active_material_index=min(1,count-1)
    if not empty:
        m.polygons[0].material_index=min(1,max(0,count-1))
        m.polygons[1].select=True
        m.polygons[1].use_smooth=True
        m.vertices[0].select=True
        m.edges[1].use_edge_sharp=True
        m.edges[2].use_seam=True
        for uv in ("Native edit UV","Render and clone UV"):
            m.uv_layers.new(name=uv,do_init=True)
        m.uv_layers.active_index=0
        m.uv_layers[1].active_render=True
        m.uv_layers[1].active_clone=True
        m.attributes.new(name=".pn.Native edit UV",type="BOOLEAN",domain="CORNER").data[1].value=True
        m.attributes.new(name=".vs.Render and clone UV",type="BOOLEAN",domain="CORNER")
        m.color_attributes.new(name="Native Color A",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.new(name="Native Color B",type="FLOAT_COLOR",domain="CORNER")
        m.color_attributes.active_color=m.color_attributes["Native Color B"]
        m.color_attributes.render_color_index=0
        m.attributes.active=m.attributes["Native edit UV"]
    return o


def frozen_mesh(o):
    m=o.data
    colors=m.color_attributes
    return (
        tuple((tuple(v.co),v.hide,v.select) for v in m.vertices),
        tuple((tuple(e.vertices),e.hide,e.select,e.use_seam,e.use_edge_sharp) for e in m.edges),
        tuple((tuple(p.vertices),p.material_index,p.hide,p.select,p.use_smooth) for p in m.polygons),
        tuple((l.vertex_index,l.edge_index) for l in m.loops),
        tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
              for u in m.uv_layers),
        tuple((a.name,a.domain,a.data_type,tuple(x.value for x in a.data) if a.data_type in {"INT","BOOLEAN"} else ())
              for a in m.attributes),
        (m.attributes.active.name if m.attributes.active is not None else None,m.attributes.active_index),
        (colors.active_color.name if colors.active_color else None,colors.render_color_index,colors.default_color_name),
        o.active_material_index if o.material_slots else None,
    )


def material_registry():
    return {
        m:(m.name,m.users,m.use_fake_user,m.use_extra_user,m.use_nodes,m.library,
           array("f",m.diffuse_color).tobytes(),
           None if m.node_tree is None else tuple((n.name,n.type,n.label) for n in m.node_tree.nodes))
        for m in bpy.data.materials
    }


def expected_row(m,i):
    return {"index":i,"link":"DATA","dataMaterialName":m.name,
            "material":{"name":m.name,"diffuseColor":list(m.diffuse_color),
                        "useNodes":bool(m.use_nodes),"origin":"LOCAL"}}


def run(o,name,*,index=None,from_count=None,limit=LIMIT,extra=None):
    payload={"name":name,"index":o.active_material_index if index is None else index,
             "fromCount":len(o.material_slots) if from_count is None else from_count}
    payload.update(extra or {})
    return native.bind_material_slot(o,payload,limit,material_slot_state=material_slot_state)


def catalog(o,q="",*,preview=False):
    return native.bind_material_library_entries(o,q,LIMIT,material_slot_state=material_slot_state,preview=preview)


def full(o):
    return native.material_slot_bind_block(o,LIMIT,material_slot_state=material_slot_state,full=True)


def expect(o,m):
    i=o.active_material_index
    initial=frozen_mesh(o)
    before=material_slot_state(o)
    ids=material_registry()
    scene=(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    before_backing=list(o.data.materials)
    assert before_backing[i] is None and o.material_slots[i].material is None
    assert run(o,m.name)=={"index":i,"name":m.name}
    before_backing[i]=m
    assert list(o.data.materials)==before_backing
    assert len(o.material_slots)==len(before_backing) and o.active_material_index==i
    assert o.material_slots[i].material==o.active_material==m and o.material_slots[i].link=="DATA"
    assert o.user_of_id(m)==0 and frozen_mesh(o)==initial
    assert scene==(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    expected=ids[m]
    assert material_registry()=={**ids,m:(expected[0],expected[1]+1,*expected[2:])}
    rows=list(before["slots"])
    rows[i]=expected_row(m,i)
    assert material_slot_state(o)=={**before,"slots":rows}
    assert full(o) and "空槽" in full(o)


def reject(o,name,text,**options):
    before=frozen_mesh(o),material_slot_state(o),material_registry()
    try:
        run(o,name,**options)
    except ValueError as err:
        assert text in str(err),str(err)
    else:
        raise AssertionError("unexpected bind into an unsupported target")
    assert before==(frozen_mesh(o),material_slot_state(o),material_registry())


def native_case():
    o=fixture("Original target")
    outside=fixture("Other independent mesh")
    bpy.context.view_layer.objects.active=outside
    outside.select_set(True)
    o.select_set(False)
    mat=material(" 原始名字   Exact ",nodes=True)
    mat.use_fake_user=True
    outside.data.materials[1]=mat
    assert mat.users==2  # one native ref and one fake; scope is target Mesh, not Material exclusivity.
    assert catalog(o,"名字")["materials"]==[{"name":mat.name}]
    assert full(o) is None
    expect(o,mat)
    assert outside.data.materials[1]==mat and mat.use_fake_user and mat.users==3
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert ev.material_slots[1].material.original==mat and ev.data.polygons[0].material_index==1
    other=fixture("Duplicate actual DATA")
    same=other.data.materials[0]
    before=same.users
    expect(other,same)
    assert same.users==before+1 and other.data.user_of_id(same)==3
    first=fixture("Empty mesh may bind slot zero",count=1,empty=True)
    m=material("Unused source ID before adding a face",nodes=True)
    assert m.users==0
    expect(first,m)
    assert m.users==1 and not first.data.polygons


def catalog_case():
    o=fixture("Full slot table",count=128,empty=True)
    m=material("Exact by Unicode  净")
    assert o.material_slots[1].material is None
    assert full(o) is None
    assert catalog(o,"Unicode  ")["materials"]==[{"name":m.name}]
    assert catalog(o,"unicode")["materials"]==[]  # exact substring, no case folding
    assert catalog(o,"",preview=True)["block"] is not None
    gp=material("GP native Material filtered")
    bpy.data.materials.create_gpencil_data(gp)
    assert gp.is_grease_pencil
    assert catalog(o,"GP native")["materials"]==[]
    reject(o,gp.name,"现有本地网格材质")
    extra=material("Extra Native Material filtered")
    extra.use_extra_user=True
    assert extra.use_extra_user and catalog(o,"Extra Native")["materials"]==[]
    reject(o,extra.name,"现有本地网格材质")
    for i in range(129):
        material(f"Scoped catalog item {i:03d}")
    listing=catalog(o,"Scoped catalog")
    assert not listing["block"] and listing["truncated"] and len(listing["materials"])==128
    assert listing["materials"][0]=={"name":"Scoped catalog item 000"}
    assert listing["materials"][-1]=={"name":"Scoped catalog item 127"}
    assert catalog(o,"item 128")["materials"]==[{"name":"Scoped catalog item 128"}]
    expect(o,m)
    assert len(o.material_slots)==128
    assert catalog(o)["block"]
    reject(o,m.name,"空槽")


def guards_case():
    o=fixture("Guard target")
    m=material("Normal binding candidate")
    for idx,num in ((True,3),(-1,3),(3,3),(1,True),(1,0),(1,129),(1,1)):
        reject(o,m.name,"参数无效",index=idx,from_count=num)
    reject(o,m.name,"数量或活动索引已变化",from_count=4)
    reject(o,m.name,"数量或活动索引已变化",index=0)
    reject(o,m.name+" ","找不到")
    reject(o,"","参数无效")
    reject(o,"\ud800","参数无效")
    reject(o,m.name,"参数无效",extra={"unexpected":1})
    o.material_slots[1].link="OBJECT"
    reject(o,m.name,"OBJECT 槽")
    assert catalog(o)["block"] is not None
    o.material_slots[1].link="DATA"
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=m
    reject(o,m.name,"非空 OBJECT")
    o.material_slots[2].link="DATA"
    assert o.user_of_id(m)==1
    reject(o,m.name,"未显示的 OBJECT")
    assert "未显示的 OBJECT" in full(o) and "未显示的 OBJECT" in catalog(o)["block"]
    o.material_slots[2].link="OBJECT"
    o.material_slots[2].material=None
    # An empty OBJECT mode on a different slot retains its DATA backing.
    assert o.data.materials[2] is not None
    o.data.attributes["material_index"].data[1].value=99
    reject(o,m.name,"越界或负数")
    o.data.attributes["material_index"].data[1].value=0
    alias=bpy.data.objects.new("Actual shared Mesh",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,m.name,"单用户")
    bpy.data.objects.remove(alias,do_unlink=True)
    child=bpy.data.objects.new("Actual other native owner",None)
    bpy.context.scene.collection.objects.link(child)
    child.parent=o
    reject(o,m.name,"其他数据直接引用")
    bpy.data.objects.remove(child,do_unlink=True)
    o.data.polygons[0].hide=True
    reject(o,m.name,"隐藏元素")
    o.data.polygons[0].hide=False
    o.hide_select=True
    reject(o,m.name,"隐藏或不可选")
    o.hide_select=False
    mod=o.modifiers.new("Unsupported scope","MIRROR")
    reject(o,m.name,"无修改器")
    o.modifiers.remove(mod)
    expect(o,m)
    assert o.material_slots[2].link=="OBJECT" and o.material_slots[2].material is None


def rollback_case():
    o=fixture("Native rollback")
    m=material("Initially unused ID")
    prior=native._set_slot
    try:
        def fail_after(object,index,used):
            prior(object,index,used)
            raise ValueError("injected after original slot assignment")
        native._set_slot=fail_after
        reject(o,m.name,"injected after")
        assert m.users==0 and bpy.data.materials.get(m.name)==m
    finally:
        native._set_slot=prior
    expect(o,m)


def archives_case():
    with tempfile.TemporaryDirectory(prefix="mat17-bind-existing-") as t:
        folder=Path(t)
        library=folder/"linked-source.blend"
        before_path=folder/"before.blend"
        after_path=folder/"after.blend"
        linked_name="Imported exact collision"
        m=material(linked_name)
        bpy.data.libraries.write(str(library),{m})
        bpy.data.materials.remove(m)
        with bpy.data.libraries.load(str(library),link=True) as (src,target):
            target.materials=[linked_name]
        linked=target.materials[0]
        duplicate=material(linked_name)
        assert linked.name==duplicate.name and linked!=duplicate
        o=fixture("Archives original target")
        reject(o,linked_name,"同名")
        assert catalog(o,"exact collision")["materials"]==[]
        other=o.data.materials[2]
        o.data.materials[2]=linked
        fresh=material("Local archive-backed real candidate",nodes=True)
        reject(o,fresh.name,"已有链接")
        assert catalog(o)["block"]
        override=linked.override_create(remap_local_usages=False)
        assert override is not None and override.override_library is not None
        o.data.materials[2]=override
        reject(o,fresh.name,"库覆盖材质")
        o.data.materials[2]=other
        fresh.use_fake_user=True
        name=o.name
        view=frozen_mesh(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(before_path),copy=True)
        original_bytes={p:p.read_bytes() for p in (before_path,library)}
        expect(o,fresh)
        state=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(after_path),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(after_path),load_ui=False,use_scripts=False)
        reopened=bpy.data.objects[name]
        assert frozen_mesh(reopened)==view and material_slot_state(reopened)==state
        assert reopened.data.materials[1].name=="Local archive-backed real candidate"
        assert reopened.data.materials[1].users==2 and reopened.data.materials[1].use_fake_user
        bpy.ops.wm.open_mainfile(filepath=str(before_path),load_ui=False,use_scripts=False)
        restored=bpy.data.objects[name]
        assert frozen_mesh(restored)==view and restored.data.materials[1] is None
        assert all(p.read_bytes()==b for p,b in original_bytes.items())


if __name__=="__main__":
    case=os.environ["MAT_BIND_TEST"]
    {"native":native_case,"catalog":catalog_case,"guards":guards_case,
     "rollback":rollback_case,"archives":archives_case}[case]()
    print("MAT17_MATERIAL_SLOT_BIND_PASS",case)
