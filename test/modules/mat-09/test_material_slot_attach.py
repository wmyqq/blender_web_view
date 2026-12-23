"""Native Blender 4.3.2 MAT-09 existing Material reference append and read tests."""
from pathlib import Path
import os,sys,tempfile,time
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path[:0]=[str(HERE),str(ROOT/"server"/"modules"/"mat-09"),str(ROOT/"server"/"modules"/"mat-06"),
              str(ROOT/"server"/"modules"/"mat-01"),str(HERE.parent.parent/"mat06-draft"/"native"),
              str(HERE.parent.parent/"mat01-draft"/"native")]
import material_slot_attach as native
from material_slots import material_slot_state

LIMIT=30000
EXACT=" 砂黄 e\u0301 🌿 "

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def ob(name="MAT09 target", kind="FACE"):
    m=bpy.data.meshes.new(name+" Mesh")
    xyz=[(0,0,0),(1,0,0),(1,1,0),(0,1,0), (2,0,0),(3,0,0),(3,1,0),(2,1,0)]
    v,e,f={"FACE":(xyz,[],[(0,1,2,3),(4,5,6,7)]),"POINT":(xyz[:1],[],[]),
           "LINE":(xyz[:2],[(0,1)],[]),"EMPTY":([],[],[])}[kind]
    m.from_pydata(v,e,f)
    m.update()
    a=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(a)
    return a

def material(name,complex=False):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(1.75,.31,.17,.625)
    if complex:
        m.use_nodes=True
        m.use_fake_user=True
        m["This property is untouched"] = "原始 ID 自定义属性"
        tree=m.node_tree
        p=tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value=(.11,.81,.2,1)
        c=tree.nodes.new("ShaderNodeTexChecker")
        c.inputs["Scale"].default_value=19.75
        tree.links.new(c.outputs["Color"],p.inputs["Base Color"])
        assert m.keyframe_insert(data_path="diffuse_color",index=0,frame=14)
    return m

def material_signature(m):
    tree=m.node_tree
    nodes=(tuple((n.name,n.type,tuple(n.location),len(n.inputs),len(n.outputs),
                  n.inputs["Scale"].default_value if n.type=="TEX_CHECKER" else
                  tuple(n.inputs["Base Color"].default_value) if n.type=="BSDF_PRINCIPLED" else None)
                 for n in tree.nodes) if tree else ())
    links=(tuple((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)
                 for l in tree.links) if tree else ())
    action=m.animation_data.action if m.animation_data else None
    return (m.name,m.use_nodes,tuple(m.diffuse_color),m.roughness,m.metallic,
            m.use_fake_user,tuple(m.items()),nodes,links,
            action.name if action else None,
            tuple((fc.data_path,fc.array_index,tuple(tuple(k.co) for k in fc.keyframe_points))
                  for fc in (action.fcurves if action else ())))

def mesh_signature(o):
    m=o.data
    a=m.attributes.active
    return (tuple(tuple(v.co) for v in m.vertices),
            tuple((p.material_index,tuple(p.vertices),p.select,p.hide) for p in m.polygons),
            tuple((e.use_edge_sharp,e.use_seam,e.select,e.hide) for e in m.edges),
            tuple((r.name,r.domain,r.data_type) for r in m.attributes),
            (None if a is None else a.name,m.attributes.active_index),
            tuple((u.name,u.active,u.active_render,u.active_clone,tuple(x.value for x in u.pin),
                   tuple(tuple(x.vector) for x in u.uv)) for u in m.uv_layers))

def bindings(o):
    return tuple((r.slot_index,r.link,o.data.materials[r.slot_index],r.material) for r in o.material_slots)

def set_raw(o,values):
    mesh=o.data
    a=mesh.attributes.get("material_index") or mesh.attributes.new("material_index","INT","FACE")
    a.data.foreach_set("value",values)

def body(o,name):
    s=material_slot_state(o)
    return {"name":name,"fromCount":len(s["slots"]),"fromIndex":s["activeIndex"]}

def attach(o,name):
    return native.attach_material_slot(o,body(o,name),LIMIT,material_slot_state=material_slot_state)

def entries(o,q=""):
    return native.material_library_entries(o,q,LIMIT,material_slot_state=material_slot_state)

def rejection(o,data,fragment):
    before=mesh_signature(o),bindings(o),material_slot_state(o),tuple((m.name,m.users) for m in bpy.data.materials)
    try:
        native.attach_material_slot(o,data,LIMIT,material_slot_state=material_slot_state)
    except ValueError as error:
        assert fragment in str(error),(fragment,str(error))
    else:
        raise AssertionError((data,"unexpected attach"))
    assert before==(mesh_signature(o),bindings(o),material_slot_state(o),
                    tuple((m.name,m.users) for m in bpy.data.materials))

def success():
    reset()
    o=ob()
    donor=ob("Unchanged donor")
    m=material(EXACT,True)
    assert m.name==EXACT
    donor.data.materials.append(m)
    uv=o.data.uv_layers.new(name=" UV 主 ") 
    uv.uv[1].vector=(.37,.12)
    uv.pin[1].value=True
    c=o.data.color_attributes.new(name="Active CORNER Color",type="FLOAT_COLOR",domain="CORNER")
    o.data.color_attributes.active_color=c
    o.data.polygons[0].select=True
    with tempfile.TemporaryDirectory(prefix="mat09-success-") as tmp:
        source=Path(tmp)/"source.blend"
        output=Path(tmp)/"output.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(source),copy=True)
        disk=source.read_bytes()
        geometry=mesh_signature(o)
        donor_geometry=mesh_signature(donor)
        initial_material=material_signature(m)
        source_identity=m.as_pointer()
        prior_users=m.users
        original_names=tuple(r.name for r in bpy.data.materials)
        assert entries(o,EXACT)=={"materials":[{"name":EXACT}],"truncated":False,"block":None}
        assert attach(o,EXACT)=={"name":EXACT,"index":0}
        assert geometry==mesh_signature(o) and o.data.attributes.get("material_index") is None
        assert [p.material_index for p in o.data.polygons]==[0,0]
        assert bindings(o)==((0,"DATA",m,m),)
        assert o.active_material_index==0 and m.users==prior_users+1
        assert initial_material==material_signature(m)
        assert donor_geometry==mesh_signature(donor) and donor.active_material_index==0
        assert attach(o,EXACT)=={"name":EXACT,"index":1}
        assert geometry==mesh_signature(o)
        assert bindings(o)==((0,"DATA",m,m),(1,"DATA",m,m))
        assert o.active_material_index==1 and m.users==prior_users+2 and m.as_pointer()==source_identity
        assert original_names==tuple(r.name for r in bpy.data.materials)
        assert initial_material==material_signature(m)
        bpy.ops.wm.save_as_mainfile(filepath=str(output),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(output))
        native_target=bpy.data.objects["MAT09 target"]
        native_donor=bpy.data.objects["Unchanged donor"]
        resident=native_target.data.materials[0]
        assert resident==native_target.data.materials[1]==native_donor.data.materials[0]
        assert material_signature(resident)==initial_material and resident.users==prior_users+2
        assert native_target.active_material_index==1
        assert native_target.data.attributes.get("material_index") is None
        assert [p.material_index for p in native_target.data.polygons]==[0,0]
        assert disk==source.read_bytes()

def candidates():
    reset()
    o=ob()
    for name in (" Same e\u0301 "," Same é ","ONLYExact","onlyexact",EXACT):
        assert material(name).name==name
    assert [x["name"] for x in entries(o)["materials"]]==sorted([" Same e\u0301 "," Same é ","ONLYExact","onlyexact",EXACT])
    assert entries(o,"Same e\u0301")["materials"]==[{"name":" Same e\u0301 "}]
    assert entries(o,"Same é")["materials"]==[{"name":" Same é "}]
    assert entries(o,"only")["materials"]==[{"name":"onlyexact"}]
    assert entries(o," Same")["materials"] and not entries(o,"  Same")["materials"]
    assert entries(o,"")["block"] is None
    for q in (None,True,1,"\0","é"*32,"\ud800"):
        try:
            entries(o,q)
        except ValueError as error:
            assert "63 UTF-8" in str(error)
        else:
            raise AssertionError("invalid q accepted")
    with tempfile.TemporaryDirectory(prefix="mat09-library-") as tmp:
        src=Path(tmp)/"unrelated-asset.blend"
        collide=material("Same Exact Collision")
        linked_only=material("Only External Asset")
        override_from=material("External to override")
        bpy.data.libraries.write(str(src),{collide,linked_only,override_from})
        initial=src.read_bytes()
        for m in (collide,linked_only,override_from): bpy.data.materials.remove(m)
        local=material("Same Exact Collision")
        with bpy.data.libraries.load(str(src),link=True) as (a,b):
            b.materials=["Same Exact Collision","Only External Asset","External to override"]
        cl,lo,ex=b.materials
        assert cl.name==local.name and cl.library is not None
        ov=ex.override_create(remap_local_usages=False)
        assert ov is not None and ov.override_library is not None
        for name in (cl.name,lo.name,ov.name):
            assert name not in [row["name"] for row in entries(o)["materials"]]
        rejection(o,body(o,cl.name),"同名")
        rejection(o,body(o,lo.name),"现有本地")
        rejection(o,body(o,ov.name),"未追加")
        assert local.users==0 and src.read_bytes()==initial
    for i in range(150):
        material(f"Swatch {i:03}")
    p=entries(o,"Swatch")
    assert p["truncated"] and len(p["materials"])==128
    assert p["materials"][0]=={"name":"Swatch 000"} and p["materials"][-1]=={"name":"Swatch 127"}
    assert entries(o,"Swatch 14")["materials"]==[{"name":f"Swatch {i}"} for i in range(140,150)]
    assert attach(o,"Swatch 127")=={"name":"Swatch 127","index":0}
    while len(bpy.data.materials)<4096:
        material(f"Large catalog {len(bpy.data.materials):04}")
    stamp=time.perf_counter()
    q=entries(o,"ONLYExact")
    print("MAT09 4096-ID exact scoped catalog scan ms",(time.perf_counter()-stamp)*1000)
    assert q=={"materials":[{"name":"ONLYExact"}],"truncated":False,"block":None}
    material("One past 4096")
    assert "4096" in entries(o,"ONLYExact")["block"]
    rejection(o,body(o,"ONLYExact"),"4096")

def ranges():
    reset()
    m=material(EXACT)
    o=ob()
    other=material("Other")
    underlying=material("Bottom surviving OBJECT")
    o.data.materials.append(other)
    o.data.materials.append(underlying)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=None
    set_raw(o,[0,1])
    o.active_material_index=0
    pre=mesh_signature(o),bindings(o)
    assert attach(o,EXACT)=={"name":EXACT,"index":2}
    assert pre[0]==mesh_signature(o) and bindings(o)==pre[1]+((2,"DATA",m,m),)
    assert m.users==1 and o.active_material_index==2
    for dtype,field in ((True,"fromCount"),(False,"fromIndex"),(3.0,"fromCount"),("2","fromIndex")):
        rejection(o,{**body(o,EXACT),field:dtype},"参数无效")
    for stale in ({"fromCount":2,"fromIndex":0},{"fromCount":3,"fromIndex":0}):
        rejection(o,{**body(o,EXACT),**stale},"已变化")
    for name in (EXACT.strip(),EXACT.replace("e\u0301","é"),"missing","x\0",""):
        rejection(o,body(o,name),"未追加" if name and "\0" not in name else "精确名称")
    for raw in ([0,-1],[0,3],[0,32767]):
        set_raw(o,raw)
        rejection(o,body(o,EXACT),"越界或负数")
    zero=ob("zero native but invalid raw")
    set_raw(zero,[0,1])
    rejection(zero,body(zero,EXACT),"非零材质索引")
    edge_only=ob("edge only","LINE")
    point_only=ob("point only","POINT")
    empty=ob("empty","EMPTY")
    for a in (edge_only,point_only,empty):
        before=mesh_signature(a)
        assert attach(a,EXACT)=={"name":EXACT,"index":0}
        assert a.active_material_index==0 and mesh_signature(a)==before
    for _ in range(127):
        empty.data.materials.append(None)
    rejection(empty,{"name":EXACT,"fromCount":127,"fromIndex":0},"128")
    assert "128" in entries(empty)["block"]

def scope():
    reset()
    mat=material(EXACT)
    o=ob()
    for where in ("vertex","edge","face"):
        p={"vertex":o.data.vertices[0],"edge":o.data.edges[0],"face":o.data.polygons[0]}[where]
        p.hide=True
        rejection(o,body(o,EXACT),"隐藏元素")
        p.hide=False
    alias=bpy.data.objects.new("Shared",o.data)
    bpy.context.scene.collection.objects.link(alias)
    rejection(o,body(o,EXACT),"单用户")
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert alias.data.is_editmode
        # Material/array guards check native mode before reading any
        # original (stale) mesh attr data.
        assert "原生编辑" in native.material_slot_attach_block(o,LIMIT,material_slot_state=material_slot_state)
        assert "原生编辑" in native.material_slot_attach_block(alias,LIMIT,material_slot_state=material_slot_state)
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.data.objects.remove(alias,do_unlink=True)
    o.shape_key_add(name="Basis")
    rejection(o,body(o,EXACT),"形态键")
    o.shape_key_clear()
    mod=o.modifiers.new("Modifier", "MIRROR")
    rejection(o,body(o,EXACT),"修改器")
    o.modifiers.remove(mod)
    o.keyframe_insert(data_path="location",index=0,frame=1)
    rejection(o,body(o,EXACT),"动画")
    o.animation_data_clear()
    o.hide_select=True
    rejection(o,body(o,EXACT),"隐藏或不可选")
    o.hide_select=False
    o.hide_set(True)
    assert "隐藏或不可选" in entries(o)["block"]
    o.hide_set(False)
    assert "预览" in native.material_library_entries(o,"",LIMIT,material_slot_state=material_slot_state,preview=True)["block"]

def rollback():
    reset()
    mat=material(EXACT,True)
    never_remove=mat.as_pointer()
    a=ob()
    b=ob("Already two slots")
    base=material("Leave this Data")
    b.data.materials.append(mat)
    b.data.materials.append(base)
    b.material_slots[1].link="OBJECT"
    b.material_slots[1].material=None
    b.active_material_index=1
    set_raw(a,[0,0]) # pre-existing explicit all-zero layer, do not drop it
    set_raw(b,[0,1])
    def append_then_fail(mesh,m):
        mesh.materials.append(m)
        raise ValueError("Injected append failure")
    def focus_then_fail(o,i):
        o.active_material_index=i
        raise ValueError("Injected focus failure")
    for name,edit,message in (("_append_material",append_then_fail,"Injected append failure"),
                              ("_set_native_index",focus_then_fail,"Injected focus failure")):
        original=getattr(native,name)
        setattr(native,name,edit)
        try:
            for o in (a,b):
                sig=material_signature(mat)
                rejection(o,body(o,EXACT),message)
                assert mat.as_pointer()==never_remove and material_signature(mat)==sig
        finally:
            setattr(native,name,original)
    assert attach(a,EXACT)=={"name":EXACT,"index":0}

if __name__=="__main__":
    c=os.environ["MAT09_CASE"]
    {"success":success,"catalog":candidates,"ranges":ranges,"scope":scope,"rollback":rollback}[c]()
    print("MAT09_NATIVE_PASS",c)
