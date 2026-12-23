"""Blender 4.3.2 native identity, name-ref guards, rollback and archive tests."""
from array import array
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODULES=ROOT/"server"/"modules"
if not MODULES.is_dir():
    MODULES=HERE.parents[1]/"mat09-draft"/"integration-web"/"server"/"modules"
sys.path[:0]=[str(HERE),str(MODULES/"mat-01"),str(MODULES/"mat-11")]
from material_slots import material_slot_state
import material_slot_rename as native

LIMIT=30_000


def material(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    node=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    rgba=(.125,.625,.375,1.)
    m.diffuse_color=rgba
    node.inputs["Base Color"].default_value=rgba
    node.inputs["Roughness"].default_value=.3125
    node.inputs["Metallic"].default_value=.625
    return m


def fixture(label,name=None):
    m=bpy.data.meshes.new(label)
    m.from_pydata([(0,0,0),(1,0,0),(1,1,.5),(0,1,0),(0,2,0),(1,2,0)],[],
                  [(0,1,2,3),(3,2,5,4)])
    m.update()
    o=bpy.data.objects.new(label,m)
    bpy.context.scene.collection.objects.link(o)
    m.materials.append(material(label+" Another unaffected"))
    selected=material(name or (label+" Active Material"))
    m.materials.append(selected)
    m.polygons[0].material_index=1
    o.active_material_index=1
    for n in ("Unrelated UV","Clone UV"):
        m.uv_layers.new(name=n,do_init=True)
    m.uv_layers.active_index=0
    m.uv_layers[1].active_render=True
    m.uv_layers[1].active_clone=True
    m.attributes.active=m.attributes["Unrelated UV"]
    flag=m.attributes.new(name=".pn.Unrelated UV",type="BOOLEAN",domain="CORNER")
    flag.data[3].value=True
    m.attributes.new(name=".vs.Unrelated UV",type="BOOLEAN",domain="CORNER")
    m.vertices[1].select=True
    m.edges[0].use_seam=True
    m.polygons[0].use_smooth=True
    m.polygons[1].select=True
    return o,selected


def mesh_state(o):
    m=o.data
    return (tuple((tuple(v.co),v.select,v.hide) for v in m.vertices),
            tuple((tuple(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp) for e in m.edges),
            tuple((tuple(p.vertices),p.select,p.hide,p.use_smooth,p.material_index) for p in m.polygons),
            tuple((loop.vertex_index,loop.edge_index) for loop in m.loops),
            tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(x.vector) for x in u.uv))
                  for u in m.uv_layers),
            tuple((a.name,a.domain,a.data_type,tuple(x.value for x in a.data) if a.data_type in {"INT","BOOLEAN"} else ())
                  for a in m.attributes),
            None if m.attributes.active is None else m.attributes.active.name,
            o.active_material_index)


def shader_state(mat):
    tree=mat.node_tree
    output=tuple((n.name,n.type,n.label,n.mute) for n in tree.nodes)
    links=tuple((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)
                for l in tree.links)
    bs=next(n for n in tree.nodes if n.type=="BSDF_PRINCIPLED")
    return (tree.name,output,links,mat.users,
            array("f",mat.diffuse_color).tobytes(),
            array("f",bs.inputs["Base Color"].default_value).tobytes(),
            bs.inputs["Roughness"].default_value,bs.inputs["Metallic"].default_value)


def run(o,i,old,new,*,limit=LIMIT,extra=None):
    data={"index":i,"fromName":old,"newName":new}
    data.update(extra or {})
    return native.rename_material_slot(o,data,limit,material_slot_state=material_slot_state)


def expect(o,m,new):
    old=m.name
    i=o.active_material_index
    meshes,materials,objects=(set(bpy.data.meshes),{p:p.name for p in bpy.data.materials},set(bpy.data.objects))
    state=material_slot_state(o)
    scene=(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    native_codes=tuple(o.data.materials),tuple((a.link,a.material) for a in o.material_slots),m.node_tree
    mesh,shader=mesh_state(o),shader_state(m)
    assert run(o,i,old,new)=={"index":i,"fromName":old,"newName":new}
    assert m.name==new and o.active_material==m
    assert {p:p.name for p in bpy.data.materials}=={**materials,m:new}
    assert native_codes==(tuple(o.data.materials),tuple((a.link,a.material) for a in o.material_slots),m.node_tree)
    assert (mesh,shader)==(mesh_state(o),shader_state(m))
    assert (meshes,objects)==(set(bpy.data.meshes),set(bpy.data.objects))
    assert scene==(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    rows=list(state["slots"])
    rows[i]={**rows[i],"material":{**rows[i]["material"],"name":new},"dataMaterialName":new}
    assert material_slot_state(o)=={**state,"slots":rows}


def reject(o,i,old,new,text,**args):
    info,rig=material_slot_state(o),mesh_state(o)
    names={m:m.name for m in bpy.data.materials}
    try:
        run(o,i,old,new,**args)
    except ValueError as err:
        assert text in str(err),str(err)
    else:
        raise AssertionError("unsafe native rename was accepted")
    assert material_slot_state(o)==info and mesh_state(o)==rig
    assert {m:m.name for m in bpy.data.materials}==names


def native_case():
    o,m=fixture("Renamed target","  原名保留精确空白  ")
    alias=bpy.data.objects.new("Unrelated scene active",None)
    bpy.context.scene.collection.objects.link(alias)
    bpy.context.view_layer.objects.active=alias
    alias.select_set(True)
    o.select_set(False)
    # Raw historic out-of-range values are preserved because slot indexing is
    # not touched, not reinterpreted by any material or BMesh rewrite.
    attr=o.data.attributes["material_index"]
    attr.data[0].value=2147483647
    attr.data[1].value=-7
    assert native.material_slot_rename_block(o,LIMIT,material_slot_state=material_slot_state) is None
    material("NativeCase")
    material("Café")
    for name in ("nativecase","NATIVECASE","Cafe\u0301","露"*21,"Interior  spaces"):
        expect(o,m,name)
    assert tuple(p.material_index for p in o.data.polygons)==(2147483647,-7)


def invalid_case():
    o,m=fixture("Bad requests")
    old=m.name
    for i,name,extra in ((True,"New",None),(1.0,"New",None),(1,"New",{"extra":True}),
                         (1," New",None),(1,"New ",None),(1,"\ufeffStart",None),
                         (1,"New\u009f",None),(1,".hidden",None),(1,"\ud800",None),(1,"净"*22,None)):
        reject(o,i,old,name,"参数无效",extra=extra)
    reject(o,0,old,"New","槽或原名称已变化")
    reject(o,1,"Unstaged Name","New","槽或原名称已变化")
    reject(o,1,old,old,"名称相同")
    duplicate=material("昊"*21)
    reject(o,1,old,duplicate.name,"同名")
    m.name=".Hidden original"
    reject(o,1,m.name,"Public formerly hidden","点前缀隐藏")
    m.name=old
    m.asset_mark()
    reject(o,1,old,"Marked asset","已标记资产")
    m.asset_clear()
    m.use_fake_user=False
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=m
    reject(o,1,old,"Wrong slot","OBJECT 槽")
    o.material_slots[1].material=None
    o.material_slots[1].link="DATA"
    o.data.materials.append(m)
    reject(o,1,old,"Shared material","仅由一个 DATA")
    o.data.materials.pop(index=2)
    bogus=m.node_tree.nodes.new("ShaderNodeRGB")
    reject(o,1,old,"Graph too complex","简单 Principled")
    m.node_tree.nodes.remove(bogus)
    m.diffuse_color=(.5,.25,.125,1)
    reject(o,1,old,"Graph color mismatch","视口色与 Base Color")
    shader=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    m.diffuse_color=shader.inputs["Base Color"].default_value
    m.use_fake_user=True
    reject(o,1,old,"Fake user usage","仅由一个 DATA")
    m.use_fake_user=False
    o.hide_set(True)
    reject(o,1,old,"Hidden target","隐藏或不可选")
    o.hide_set(False)
    reject(o,1,old,"Target over limit","编辑上限",limit=1)
    expect(o,m,"Good after refused actions")


def project_case():
    o,m=fixture("Scene safety")
    old=m.name
    text=bpy.data.texts.new("An uninspected text block")
    reject(o,1,old,"Rejected text","工程含文本")
    bpy.data.texts.remove(text)
    action=bpy.data.actions.new("Unbound unrelated Action")
    reject(o,1,old,"Rejected action","工程含文本或动画")
    bpy.data.actions.remove(action)
    outside=bpy.data.objects.new("Name path driver only",None)
    bpy.context.scene.collection.objects.link(outside)
    f=outside.driver_add("location",0)
    var=f.driver.variables.new()
    var.type="SINGLE_PROP"
    var.targets[0].id_type="OBJECT"
    var.targets[0].id=o
    var.targets[0].data_path=f'data.materials["{old}"].diffuse_color[0]'
    assert bpy.data.user_map(subset={m})[m]=={o.data}
    reject(o,1,old,"Rejected name-path driver","工程含驱动")
    bpy.data.objects.remove(outside,do_unlink=True)
    groups=bpy.data.node_groups.new("Script node only","ShaderNodeTree")
    groups.nodes.new("ShaderNodeScript")
    reject(o,1,old,"Rejected node script","工程含脚本节点")
    bpy.data.node_groups.remove(groups)
    original_id_cap=native.MAX_PROJECT_IDS
    original_node_cap=native.MAX_PROJECT_NODES
    try:
        native.MAX_PROJECT_IDS=2
        reject(o,1,old,"Reject bounded ID scan","超过 4096")
        native.MAX_PROJECT_IDS=original_id_cap
        native.MAX_PROJECT_NODES=1
        reject(o,1,old,"Reject bounded node scan","工程节点超过")
    finally:
        native.MAX_PROJECT_IDS=original_id_cap
        native.MAX_PROJECT_NODES=original_node_cap
    expect(o,m,"Validated plain project")


def transaction_case():
    o,m=fixture("Rollback")
    old=m.name
    setter=native._set_name
    try:
        def after_write(material,new):
            setter(material,new)
            raise ValueError("injected postrename")
        native._set_name=after_write
        reject(o,1,old,"Attempted exact native rename","injected postrename")
        def adjusted(material,new):
            setter(material,new+" native suffix")
        native._set_name=adjusted
        reject(o,1,old,"Attempted adjusted native rename","精确名称")
    finally:
        native._set_name=setter
    expect(o,m,"Good after rollback")


def linked_archive_case():
    with tempfile.TemporaryDirectory(prefix="mat11-linked-") as temp:
        library=Path(temp)/"external.blend"
        old_path=Path(temp)/"old.blend"
        new_path=Path(temp)/"new.blend"
        name="Same text linked material"
        exported=material(name)
        weak_source=material("Weak-linked appended material")
        bpy.data.libraries.write(str(library),{exported,weak_source})
        bpy.data.materials.remove(exported)
        bpy.data.materials.remove(weak_source)
        with bpy.data.libraries.load(str(library),link=True) as (f,t):
            t.materials=[name]
        linked=t.materials[0]
        assert linked.library is not None
        o,m=fixture("Local with Link")
        o.data.materials[0]=linked
        reject(o,1,m.name,name,"同名")
        o.active_material_index=0
        reject(o,0,linked.name,"Cannot change linked target","本地原始材质")
        o.active_material_index=1
        # The native UI Append operator records reusable weak library origins.
        weak_name="Weak-linked appended material"
        directory=str(library)+"/Material/"
        assert bpy.ops.wm.append(filepath=directory+weak_name,filename=weak_name,directory=directory,
                                  do_reuse_local_id=True)=={"FINISHED"}
        weak=bpy.data.materials.get(weak_name)
        assert weak is not None and weak.library is None and weak.library_weak_reference is not None
        o.data.materials.append(weak)
        o.active_material_index=2
        reject(o,2,weak.name,"Cannot change appended asset provenance","外部来源")
        o.active_material_index=1
        outside=library.read_bytes()
        before=mesh_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(old_path),copy=True)
        original=old_path.read_bytes()
        expect(o,m,"新"*21)
        end_slots=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(new_path),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(new_path),load_ui=False,use_scripts=False)
        found=bpy.data.objects["Local with Link"]
        assert mesh_state(found)==before and material_slot_state(found)==end_slots
        active=found.data.materials[1]
        print("ARCHIVE original Mesh DATA material, embedded tree.users",active.node_tree.users)
        expect(found,active,"Another exact name after real reopen")
        bpy.ops.wm.open_mainfile(filepath=str(old_path),load_ui=False,use_scripts=False)
        assert mesh_state(bpy.data.objects["Local with Link"])==before
        assert outside==library.read_bytes() and original==old_path.read_bytes()


if __name__=="__main__":
    s=os.environ["MAT_RENAME_TEST"]
    {"native":native_case,"invalid":invalid_case,"project":project_case,
     "transaction":transaction_case,"linked_archive":linked_archive_case}[s]()
    print("MAT11_MATERIAL_SLOT_RENAME_PASS",s)
