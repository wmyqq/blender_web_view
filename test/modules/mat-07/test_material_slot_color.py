"""Blender 4.3.2 MAT-07 native color, exclusivity, and rollback regression tests."""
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
    sys.path[:0]=[str(MODULES/"mat-01"),str(MODULES/"mat-07")]
else:
    sys.path.insert(0,str(HERE.parents[1]/"mat01-draft"/"native"))
sys.path.insert(0,str(HERE))
from material_slots import material_slot_state
import material_slot_color as native

LIMIT=30_000
OLD=[.125,.25,.5]
CANDIDATE=[.2,.4,.6]


def plain(name, rgb=OLD):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    node=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    m.diffuse_color=(*rgb,1.)
    node.inputs["Base Color"].default_value=(*rgb,1.)
    node.inputs["Roughness"].default_value=.3125
    node.inputs["Metallic"].default_value=.625
    node.inputs["IOR"].default_value=1.75
    return m,node


def fixture(label, *, active_name=None, empty=False):
    mesh=bpy.data.meshes.new(label)
    if not empty:
        mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,2,0),(1,2,1)],[],
                         [(0,1,2,3),(3,2,5,4)])
        mesh.update()
    o=bpy.data.objects.new(label,mesh)
    bpy.context.scene.collection.objects.link(o)
    other,_=plain(label+" Existing Other",[.625,.5,.25])
    mat,node=plain(active_name or label+" Unique")
    mesh.materials.append(other)
    mesh.materials.append(mat)
    o.active_material_index=1
    if not empty:
        mesh.polygons[0].material_index=1
        mesh.polygons[1].select=True
        mesh.polygons[1].use_smooth=True
        mesh.edges[1].use_edge_sharp=True
        mesh.edges[0].use_seam=True
        mesh.vertices[1].select=True
        for n in ("Primary","Render"):
            mesh.uv_layers.new(name=n,do_init=True)
        mesh.uv_layers.active_index=0
        mesh.uv_layers[1].active_render=True
        mesh.uv_layers[1].active_clone=True
        mesh.attributes.new(name=".vs.Primary",type="BOOLEAN",domain="CORNER")
        mesh.attributes.new(name=".pn.Primary",type="BOOLEAN",domain="CORNER").data[1].value=True
        mesh.attributes.active=mesh.attributes["Primary"]
    return o,mat,node


def exact_bytes(vals):
    return array("f",vals).tobytes()


def state(o):
    mesh=o.data
    return (tuple((tuple(v.co),v.select,v.hide) for v in mesh.vertices),
            tuple((tuple(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp) for e in mesh.edges),
            tuple((tuple(p.vertices),p.material_index,p.select,p.hide,p.use_smooth) for p in mesh.polygons),
            tuple((c.vertex_index,c.edge_index) for c in mesh.loops),
            tuple((u.name,u.active,u.active_render,u.active_clone,tuple(tuple(i.vector) for i in u.uv))
                  for u in mesh.uv_layers),
            tuple((a.name,a.domain,a.data_type,
                   tuple(x.value for x in a.data) if a.data_type in {"BOOLEAN","INT"} else ())
                  for a in mesh.attributes),
            None if mesh.attributes.active is None else mesh.attributes.active.name,
            tuple((s.link,s.material.name if s.material else None) for s in o.material_slots),
            o.active_material_index)


def material_noncolor(material,node):
    sockets=[]
    for socket in node.inputs:
        if not hasattr(socket,"default_value") or socket.identifier == "Base Color":
            continue
        value=socket.default_value
        if not isinstance(value,(float,int,bool,str,type(None))):
            value=tuple(value)
        sockets.append((socket.identifier,value))
    return (material.name,material.users,material.surface_render_method,material.use_nodes,
            material.metallic,material.roughness,material.specular_intensity,
            tuple((n.name,n.type,n.mute) for n in material.node_tree.nodes),
            tuple((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)
                  for l in material.node_tree.links),tuple(sockets))


def run(o,index=1,old=OLD,new=CANDIDATE,*,limit=LIMIT,extra=None):
    body={"index":index,"fromColor":old,"color":new}
    body.update(extra or {})
    return native.color_material_slot(o,body,limit,material_slot_state=material_slot_state)


def expect(o,material,node,old=OLD,new=CANDIDATE):
    colors=material_slot_state(o)
    unfocused=state(o)
    graph=material.node_tree
    untouched=material_noncolor(material,node)
    ids=set(bpy.data.materials),set(bpy.data.objects),set(bpy.data.meshes)
    others={m:exact_bytes(m.diffuse_color) for m in bpy.data.materials if m!=material}
    context=(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    expected=list(struct.unpack("=4f",struct.pack("=4f",*new,1.0)))
    index=o.active_material_index
    assert run(o,index=index,old=old,new=new)=={"index":index,"diffuseColor":expected}
    assert o.active_material==material and material.node_tree==graph
    assert node==next(n for n in graph.nodes if n.type=="BSDF_PRINCIPLED")
    assert list(node.inputs["Base Color"].default_value)==list(material.diffuse_color)==expected
    assert state(o)==unfocused and material_noncolor(material,node)==untouched
    assert ids==(set(bpy.data.materials),set(bpy.data.objects),set(bpy.data.meshes))
    assert context==(bpy.context.view_layer.objects.active,set(bpy.context.selected_objects),bpy.context.mode)
    assert all(exact_bytes(m.diffuse_color)==value for m,value in others.items())
    allowed=[{**r,"material":{**r["material"],"diffuseColor":expected}} if r["index"]==index else r
             for r in colors["slots"]]
    assert material_slot_state(o)=={**colors,"slots":allowed}


def reject(o,word,index=1,old=OLD,new=CANDIDATE,**kwargs):
    ids=set(bpy.data.materials)
    before=state(o),material_slot_state(o)
    floats={m:exact_bytes(m.diffuse_color) for m in ids}
    try:
        run(o,index,old,new,**kwargs)
    except ValueError as err:
        assert word in str(err),str(err)
    else:
        raise AssertionError("accepted unsupported color change")
    assert ids==set(bpy.data.materials) and before==(state(o),material_slot_state(o))
    assert all(exact_bytes(m.diffuse_color)==value for m,value in floats.items())


def native_case():
    o,mat,node=fixture("Change Existing In Place")
    other,_,_=fixture("Unrelated native active")
    bpy.context.view_layer.objects.active=other
    other.select_set(True)
    o.select_set(False)
    assert native.material_slot_color_block(o,LIMIT,material_slot_state=material_slot_state,
        state=material_slot_state(o)) is None
    expect(o,mat,node)
    reject(o,"没有变化",old=[.2,.4,.6],new=[.200000001,.400000001,.600000001])
    reject(o,"已变化")
    expect(o,mat,node,old=[.2,.4,.6],new=[.75,.125,.875])
    o,mat,node=fixture("Empty Mesh Eligible",empty=True)
    expect(o,mat,node)


def invalid_case():
    o,mat,node=fixture("Bad Requests")
    for i,ext in ((True,None),(1.0,None),("1",None),(1,{"extra":True})):
        reject(o,"整数",index=i,extra=ext)
    reject(o,"活动材质槽",index=0)
    reject(o,"活动材质槽",index=-1)
    reject(o,"活动材质槽",index=1<<100)
    for bad in ([0,0],(0,0,0),[True,0,0],[float("nan"),0,0],[float("inf"),1,0],[1+1e-7,0,0],[-1,0,0]):
        reject(o,"有限线性 RGB",old=bad)
        reject(o,"有限线性 RGB",new=bad)
    reject(o,"没有变化",new=OLD)
    mat.diffuse_color=(.125,.25,.5,.5)
    reject(o,"视口色与 Base Color")
    mat.diffuse_color=(1.125,.25,.5,1)
    node.inputs["Base Color"].default_value=(1.125,.25,.5,1)
    reject(o,"视口色与 Base Color")
    mat.diffuse_color=(*OLD,1.)
    node.inputs["Base Color"].default_value=(float("nan"),.25,.5,1.)
    reject(o,"视口色与 Base Color")
    node.inputs["Base Color"].default_value=(*OLD,1.)
    node.inputs["Alpha"].default_value=.5
    reject(o,"Alpha")
    node.inputs["Alpha"].default_value=1.
    color=mat.node_tree.nodes.new("ShaderNodeRGB")
    mat.node_tree.links.new(color.outputs[0],node.inputs["Base Color"])
    reject(o,"简单 Principled")
    mat.node_tree.nodes.remove(color)
    f=node.inputs["Roughness"].driver_add("default_value")
    f.driver.expression=".5"
    reject(o,"无动画")
    mat.node_tree.animation_data_clear()
    mat.keyframe_insert(data_path="diffuse_color",index=0,frame=1)
    reject(o,"动画")
    mat.animation_data_clear()
    attr=o.data.attributes["material_index"]
    attr.data[1].value=2147483647
    reject(o,"越界或负数")
    attr.data[1].value=-7
    reject(o,"越界或负数")
    attr.data[1].value=0
    reject(o,"编辑上限",limit=1)


def ownership_case():
    o,mat,node=fixture("Ownership")
    mat.use_fake_user=True
    reject(o,"仅由一个 DATA")
    mat.use_fake_user=False
    o.data.materials.append(mat)
    reject(o,"仅由一个 DATA")
    o.data.materials.pop(index=2)
    alias=bpy.data.objects.new("Actual Shared Mesh",o.data)
    bpy.context.scene.collection.objects.link(alias)
    reject(o,"单用户")
    bpy.data.objects.remove(alias,do_unlink=True)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=mat
    reject(o,"OBJECT 槽")
    o.material_slots[1].link="DATA"
    reject(o,"仅由一个 DATA") # dormant OBJECT pointer is a real user
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=None
    o.material_slots[1].link="DATA"
    consumer=bpy.data.objects.new("Uncounted Driver Reference",None)
    bpy.context.scene.collection.objects.link(consumer)
    fc=consumer.driver_add("location",0)
    var=fc.driver.variables.new()
    var.type="SINGLE_PROP"
    var.targets[0].id_type="MATERIAL"
    var.targets[0].id=mat
    var.targets[0].data_path="diffuse_color[0]"
    assert mat.users==1
    assert native.material_slot_color_block(o,LIMIT,material_slot_state=material_slot_state) is None
    reject(o,"项目其他数据引用")
    bpy.data.objects.remove(consumer,do_unlink=True)
    o.data.polygons[1].hide=True
    reject(o,"隐藏元素")
    o.data.polygons[1].hide=False
    o.hide_set(True)
    reject(o,"隐藏或不可选")
    o.hide_set(False)
    c=bpy.data.collections.new("Denied collection")
    bpy.context.scene.collection.children.link(c)
    c.objects.link(o)
    bpy.context.scene.collection.objects.unlink(o)
    c.hide_select=True
    bpy.context.view_layer.update()
    reject(o,"隐藏或不可选")
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    assert o in bpy.context.selectable_objects
    expect(o,mat,node)


def transaction_case():
    o,mat,node=fixture("Transactional Color")
    viewport=native._set_viewport_color
    shader=native._set_shader_color
    original_shader=tuple(node.inputs["Base Color"].default_value)
    original=state(o),material_noncolor(mat,node)
    def interrupted_diffuse(m,value):
        viewport(m,value)
        raise ValueError("injected viewport setter failure")
    def interrupted_shader(base,value):
        shader(base,value)
        raise ValueError("injected shader setter failure")
    try:
        native._set_viewport_color=interrupted_diffuse
        reject(o,"injected viewport setter")
        assert tuple(node.inputs["Base Color"].default_value)==tuple(mat.diffuse_color)==original_shader
        native._set_viewport_color=viewport
        native._set_shader_color=interrupted_shader
        reject(o,"injected shader setter")
        assert tuple(node.inputs["Base Color"].default_value)==tuple(mat.diffuse_color)==original_shader
        assert (state(o),material_noncolor(mat,node))==original
    finally:
        native._set_viewport_color=viewport
        native._set_shader_color=shader
    expect(o,mat,node)


def linked_archive_case():
    with tempfile.TemporaryDirectory(prefix="mat07-color-") as temp:
        library=Path(temp)/"source-material.blend"
        before_path=Path(temp)/"before.blend"
        after_path=Path(temp)/"after.blend"
        name="Shared spelling, distinct material IDs"
        m,_=plain(name,[.75,.125,.375])
        bpy.data.libraries.write(str(library),{m})
        bpy.data.materials.remove(m)
        with bpy.data.libraries.load(str(library),link=True) as (f,t):
            t.materials=[name]
        linked=t.materials[0]
        o,mat,node=fixture("Host Color Archives",active_name=name)
        assert mat.name==linked.name and mat!=linked and linked.library is not None
        o.data.materials[0]=linked
        o.active_material_index=0
        reject(o,"链接或动画材质",index=0)
        o.active_material_index=1
        raw_library=library.read_bytes()
        unchanged=state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(before_path),copy=True)
        raw_before=before_path.read_bytes()
        expect(o,mat,node)
        after=material_slot_state(o)
        bpy.ops.wm.save_as_mainfile(filepath=str(after_path),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(after_path))
        reopened=bpy.data.objects["Host Color Archives"]
        assert material_slot_state(reopened)==after and state(reopened)==unchanged
        assert reopened.data.materials[0].library is not None and reopened.data.materials[1].library is None
        assert tuple(reopened.data.materials[0].diffuse_color)==(.75,.125,.375,1)
        assert tuple(next(n for n in reopened.data.materials[1].node_tree.nodes
                          if n.type=="BSDF_PRINCIPLED").inputs["Base Color"].default_value)                == tuple(reopened.data.materials[1].diffuse_color)
        active_m=reopened.data.materials[1]
        active_node=next(n for n in active_m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
        assert active_m.users==1 and active_m.node_tree.is_embedded_data
        print("NATIVE ARCHIVE readback embedded tree.users",active_m.node_tree.users)
        assert native.material_slot_color_block(reopened,LIMIT,material_slot_state=material_slot_state) is None
        expect(reopened,active_m,active_node,old=CANDIDATE,new=[.75,.625,.375])
        bpy.ops.wm.open_mainfile(filepath=str(before_path))
        reopened=bpy.data.objects["Host Color Archives"]
        assert state(reopened)==unchanged and tuple(reopened.data.materials[1].diffuse_color)==(*OLD,1.)
        assert library.read_bytes()==raw_library and before_path.read_bytes()==raw_before


if __name__=="__main__":
    case=os.environ["MAT_COLOR_TEST"]
    {"native":native_case,"invalid":invalid_case,"ownership":ownership_case,
     "transaction":transaction_case,"linked_archive":linked_archive_case}[case]()
    print("MATERIAL_SLOT_COLOR_NATIVE PASS",case)
