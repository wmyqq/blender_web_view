"""Independent Blender native pure-color allocation/binding and archive witnesses."""
import json
from pathlib import Path
import sys
import struct
import unicodedata

import bpy

TARGET="MAT18 active empty DATA between occupied rows"
IMPLICIT="MAT18 one empty DATA with implicit zero raw"
UNUSED="MAT18 empty active DATA unused by any raw face"
DUPLICATE="MAT18 new raw slot resolves same existing Material ID"
CAPPED="MAT18 already 128 valid original slots"
DONOR="MAT18 other object using source Material"
EMPTY="MAT18 zero vertices with empty native slot"
POINT="MAT18 one point with empty native slot"
LINE="MAT18 one edge with empty native slot"
NONEMPTY="MAT18 active DATA has a Material"
OBJECT_NULL="MAT18 active OBJECT with empty effective and data"
OBJECT_BACKED="MAT18 active OBJECT null but real DATA backing"
OBJECT_FULL="MAT18 active OBJECT with material"
OTHER_OBJECT="MAT18 nonactive existing visible OBJECT override"
SHARED="MAT18 shared original Mesh"
SHARED_PEER="MAT18 second original Mesh owner"
LATENT="MAT18 existing hidden Object override pointer"
LATENT_ID="MAT18 latent material still referenced"
CUSTOM_REF="MAT18 existing direct Object Material property"
MESH_DEP="MAT18 native Mesh with external weak driver consumer"
MESH_WATCH="MAT18 external native driver"
NO_SLOT="MAT18 target with no material slots"
LINKED="MAT18 real linked Object"
LINKED_MESH="MAT18 local Object with linked Mesh"
LIB_OVERRIDE="MAT18 real Object library override"
LINKED_OLD="MAT18 has existing linked backing"
OVERRIDE_OLD="MAT18 has existing overridden backing"
SIGNED_BAD="MAT18 original invalid negative raw"
HIGH_BAD="MAT18 original invalid high raw"
HIDDEN="MAT18 hidden object"
HIDDEN_FACE="MAT18 hidden face"
HIDDEN_POINT="MAT18 hidden incident point"
DIRECT_LOCK="MAT18 direct selection lock"
COLLECTION_LOCK="MAT18 visible locked collection"
MODIFIED="MAT18 original modifier stack"
KEYED="MAT18 existing native shape keys"
ANIMATED="MAT18 existing object animation"
CONTROL="MAT18 untouched original active object"
UV="MAT18 native original active UV"
UV_OTHER="MAT18 native separate render UV"
EXACT=" 沙黄 e\u0301 🌿 "
EXACT_OTHER=" 沙黄 é 🌿 "
UNICODE="砂"*21
FAKE="MAT18 existing unused fake user material"
AMBIG="MAT18 same exact local and linked name"
ONLY_LINKED="MAT18 linked-only name"
ONLY_OVERRIDE="MAT18 override-only name"
GP_ONLY="MAT18 native Grease Pencil-only material"
NEW_EXACT="新建 e\u0301 砂岩"
NEW_OTHER="新建 é 砂岩"
NEW_CAP="铜"*21
CAP_TARGET="MAT18 budget first existing empty slot"
CAP_PEER="MAT18 budget remaining empty slot"
OLD_UNIQUE="MAT18 unrelated existing Material at old slot"

def model(name,n=4,x=0,*,points=False):
    me=bpy.data.meshes.new(name+' mesh')
    if n:
        vs=[(i,y,0.) for i in range(n+1) for y in (0,1)]
        es=[]
        fs=[(i,i+2,i+3,i+1) for i in range(0,n*2,2)]
    else:
        vs=[(0,0,0),(1,0,0)] if points else []
        es=[(0,1)] if points else []
        fs=[]
    me.from_pydata(vs,es,fs)
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x=x
    return ob


def raw_rows(me):
    return [p.material_index for p in me.polygons]


def configure(ob,mats,raw=None,*,slot=0,rich=False):
    me=ob.data
    for m in mats:
        me.materials.append(m)
    if mats:
        ob.active_material_index=slot
    if raw is not None:
        a=me.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for d,i in zip(a.data,raw):
            d.value=i
        assert raw_rows(me)==raw
    if rich:
        for seq in (me.polygons,me.edges,me.vertices):
            for e in seq:
                e.select=False
        if len(me.polygons)>3:
            me.polygons[1].select=True
            me.polygons[3].select=True
            me.polygons[3].use_smooth=True
            me.edges[3].use_seam=True
            me.edges[2].use_edge_sharp=True
        for j,name in enumerate((UV,UV_OTHER)):
            assert me.uv_layers.new(name=name,do_init=False).name==name
            for i, d in enumerate(me.attributes[name].data):
                d.vector=(i*.125-1+j*5,.25*i-2)
        me.uv_layers.active_index=0
        me.uv_layers[0].active_clone=True
        me.uv_layers[1].active_render=True
        a=me.attributes.new('.pn.'+UV,'BOOLEAN','CORNER')
        if a.data:
            a.data[1].value=True
        me.attributes.new('.vs.'+UV_OTHER,'BOOLEAN','CORNER')
        focus=me.attributes.new('Native generic active Corner attribute','BOOLEAN','CORNER')
        if focus.data:
            focus.data[2].value=True
        me.attributes.active=focus
    return ob


def make_material(name,rgba=(.125,.25,.5,1),*,nodes=False,fake=False):
    m=bpy.data.materials.new(name)
    assert m.name==name
    m.diffuse_color=rgba
    m.use_fake_user=fake
    if nodes:
        m.use_nodes=True
        m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgba
    return m




def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    libpath=str(Path(file).with_name("mat18-external.blend").resolve())
    lm=make_material(ONLY_LINKED,(.625,.125,.375,1),nodes=True)
    am=make_material(AMBIG,(.125,.375,.125,1),nodes=True)
    lo=configure(model(LINKED,n=2,x=40),[lm,am],raw=[0,1])
    mesh=lo.data
    bpy.data.libraries.write(libpath,{lo},path_remap="ABSOLUTE",compress=True)
    bpy.data.objects.remove(lo,do_unlink=True)
    bpy.data.meshes.remove(mesh,do_unlink=True)
    bpy.data.materials.remove(lm,do_unlink=True)
    bpy.data.materials.remove(am,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,items):
        assert LINKED in available.objects
        items.objects=[LINKED]
        items.materials=[ONLY_LINKED,AMBIG]
    linked=items.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    lk=bpy.data.objects.new(LINKED_MESH,linked.data)
    bpy.context.scene.collection.objects.link(lk)
    lk.location.x=42
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=LIB_OVERRIDE
    bpy.context.scene.collection.objects.link(override)
    override.location.x=44
    linkedmat=items.materials[0]
    override_mat=linkedmat.override_create(remap_local_usages=False)
    assert override_mat and override_mat.override_library
    override_mat.name=ONLY_OVERRIDE
    make_material(AMBIG,(.5,.5,.125,1),fake=True)
    assert len([m for m in bpy.data.materials if m.name==AMBIG])==2

    a=make_material(OLD_UNIQUE,(.75,.125,.25,1),nodes=True)
    b=make_material("MAT18 kept blue DATA",(.125,.375,.625,1),nodes=True)
    c=make_material(EXACT,(.125,.625,.25,.875),nodes=True)
    c["material identity witness"]="This Material is reused, not copied or rewritten"
    bsdf=c.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=(.25,.5,.75,1)
    bsdf.inputs["Roughness"].default_value=.6875
    tex=c.node_tree.nodes.new("ShaderNodeTexChecker")
    tex.inputs["Scale"].default_value=13.625
    c.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
    assert unicodedata.normalize('NFC',EXACT)==EXACT_OTHER
    make_material(EXACT_OTHER,(.625,.875,.125,1),nodes=True,fake=True)
    make_material(FAKE,(.875,.125,.625,1),nodes=True,fake=True)
    make_material(UNICODE,(.375,.75,.5,1),fake=True)
    gp=make_material(GP_ONLY,(.25,.5,.125,1),fake=True)
    bpy.data.materials.create_gpencil_data(gp)
    assert gp.is_grease_pencil
    target=configure(model(TARGET,n=5,x=0),[b,None,a,b],raw=[0,1,2,1,3],slot=1,rich=True)
    target.material_slots[3].link="OBJECT"
    assert target.material_slots[3].material is None and target.data.materials[3]==b
    configure(model(IMPLICIT,n=4,x=2),[None],rich=True)
    configure(model(UNUSED,n=4,x=4),[b,None],raw=[0,0,0,0],slot=1,rich=True)
    configure(model(DUPLICATE,n=4,x=6),[c,None],raw=[0,1,1,0],slot=1,rich=True)
    configure(model(DONOR,n=4,x=8),[b,c],raw=[0,1,1,0],slot=1,rich=True)
    configure(model(CAPPED,n=2,x=10),[None]*128,raw=[0,127],slot=127)
    configure(model(EMPTY,n=0,x=12),[None],raw=[])
    point=configure(model(POINT,n=0,x=14),[None])
    point.data.from_pydata([(0,0,0)],[],[])
    point.data.update()
    configure(model(LINE,n=0,x=16,points=True),[None])
    configure(model(NONEMPTY,n=2,x=18),[a,None],raw=[0,1],slot=0)
    no=configure(model(OBJECT_NULL,n=2,x=19),[None,None],raw=[0,1],slot=1)
    no.material_slots[1].link="OBJECT"
    backing=configure(model(OBJECT_BACKED,n=2,x=20),[b,a],raw=[0,1],slot=1)
    backing.material_slots[1].link="OBJECT"
    assert backing.active_material is None and backing.data.materials[1]==a
    full=configure(model(OBJECT_FULL,n=2,x=21),[b,None],raw=[0,1],slot=1)
    full.material_slots[1].link="OBJECT"
    full.material_slots[1].material=c
    assert full.user_of_id(c)==1 and full.data.materials[1] is None
    other=configure(model(OTHER_OBJECT,n=2,x=21.5),[b,None],raw=[0,1],slot=1)
    other.material_slots[0].link="OBJECT"
    other.material_slots[0].material=c
    assert other.user_of_id(c)==1 and other.active_material is None

    sh=configure(model(SHARED,n=2,x=22),[None],raw=[0,0])
    sp=sh.copy()
    sp.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(sp)
    sp.location.y=3
    assert sh.data.users==2
    lat=make_material(LATENT_ID)
    bad=configure(model(LATENT,n=2,x=23),[b,None],raw=[0,1],slot=1)
    bad.material_slots[0].link="OBJECT"
    bad.material_slots[0].material=lat
    bad.material_slots[0].link="DATA"
    assert bad.user_of_id(lat)==1 and all(s.link=="DATA" for s in bad.material_slots)
    prop=configure(model(CUSTOM_REF,n=2,x=24),[None],raw=[0,0])
    prop["Original custom Material ID"]=c
    assert prop.user_of_id(c)==1
    subject=configure(model(MESH_DEP,n=2,x=24.5),[None],raw=[0,0])
    watch=bpy.data.objects.new(MESH_WATCH,None)
    bpy.context.scene.collection.objects.link(watch)
    driver=watch.driver_add("location",0).driver
    driver.type="SUM"
    var=driver.variables.new()
    var.type="SINGLE_PROP"
    var.targets[0].id_type="MESH"
    var.targets[0].id=subject.data
    var.targets[0].data_path="use_mirror_x"
    assert subject.data.users==1
    assert bpy.data.user_map(subset={subject.data})[subject.data]=={subject,watch}
    configure(model(NO_SLOT,n=2,x=25),[])
    configure(model(LINKED_OLD,n=2,x=26),[linkedmat,None],raw=[0,1],slot=1)
    configure(model(OVERRIDE_OLD,n=2,x=27),[override_mat,None],raw=[0,1],slot=1)
    configure(model(SIGNED_BAD,n=2,x=28),[a,None],raw=[-7,0],slot=1)
    configure(model(HIGH_BAD,n=2,x=29),[None],raw=[0,65536])
    configure(model(HIDDEN,n=2,x=30),[None],raw=[0,0]).hide_set(True)
    configure(model(HIDDEN_FACE,n=2,x=31),[None],raw=[0,0]).data.polygons[1].hide=True
    configure(model(HIDDEN_POINT,n=2,x=32),[None],raw=[0,0]).data.vertices[0].hide=True
    configure(model(DIRECT_LOCK,n=2,x=33),[None],raw=[0,0]).hide_select=True
    lock=configure(model(COLLECTION_LOCK,n=2,x=34),[None],raw=[0,0])
    g=bpy.data.collections.new("MAT18 visible collection nonselectable")
    bpy.context.scene.collection.children.link(g)
    g.objects.link(lock)
    bpy.context.scene.collection.objects.unlink(lock)
    g.hide_select=True
    configure(model(MODIFIED,n=2,x=35),[None],raw=[0,0]).modifiers.new("Native Mirror","MIRROR")
    k=configure(model(KEYED,n=2,x=36),[None],raw=[0,0])
    k.shape_key_add(name="Base")
    k.shape_key_add(name="Original shape key")
    configure(model(ANIMATED,n=2,x=37),[None],raw=[0,0]).keyframe_insert(data_path="location",frame=1)
    ctl=model(CONTROL,n=1,x=-5)
    ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert lock.visible_get() and not lock.hide_select and lock not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)

def val(v):
    if isinstance(v,bpy.types.ID):
        return [v.__class__.__name__,v.name,bool(v.library)]
    if isinstance(v,(bool,int,float,str)) or v is None:
        return v
    if hasattr(v,'items'):
        return {k:val(item) for k,item in v.items()}
    return [val(x) for x in v]


def identity(m):
    if m is None:
        return None
    return [m.name,Path(m.library.filepath).name if m.library else None,bool(m.override_library)]


def desc(m):
    t=m.node_tree
    action=m.animation_data.action if m.animation_data else None
    curves=[] if not action else getattr(action,'fcurves',None)
    if curves is None:
        curves=[f for layer in action.layers for strip in layer.strips for f in strip.channelbag(m.animation_data.action_slot).fcurves]
    return {'id':identity(m),'rgba':list(m.diffuse_color),'useNodes':bool(m.use_nodes),
             'users':m.users,'fake':bool(m.use_fake_user),'isGp':bool(m.is_grease_pencil),
            'owners':sorted([x.name for x in bpy.data.user_map(subset={m}).get(m,())]),'props':val(dict(m.items())),
            'roughness':m.roughness,'metallic':m.metallic,
            'nodes':[[n.name,n.bl_idname,n.label,list(n.location),
                      {s.identifier:val(s.default_value) for s in n.inputs if hasattr(s,'default_value')}]
                     for n in (t.nodes if t is not None else ())],
            'links':sorted([l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]
                           for l in (t.links if t is not None else ())),
            'animation':None if not action else [action.name,[[f.data_path,f.array_index,
                         [[list(k.co),list(k.handle_left),list(k.handle_right),k.interpolation] for k in f.keyframe_points]]
                                                              for f in curves]]}


def signature(ob):
    me=ob.data
    fields={'BOOLEAN':'value','INT':'value','INT8':'value','FLOAT':'value','FLOAT2':'vector','FLOAT_VECTOR':'vector','INT32_2D':'value'}
    return {'activeIndex':ob.active_material_index,'slots':[[s.slot_index,s.link,identity(s.material)] for s in ob.material_slots],
            'data':[identity(m) for m in me.materials],'raw':raw_rows(me),
            'attrs':{a.name:{'type':a.data_type,'domain':a.domain,'values':[val(getattr(item,fields[a.data_type])) for item in a.data]}
                     for a in me.attributes},
            'attrActive':me.attributes.active.name if me.attributes.active is not None else None,
            'uvLayers':[[u.name,u.active,u.active_render,u.active_clone] for u in me.uv_layers],
            'faces':[[list(p.vertices),list(p.loop_indices),p.select,p.hide,p.use_smooth] for p in me.polygons],
            'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in me.edges],
            'points':[[list(v.co),v.select,v.hide] for v in me.vertices],
            'meshName':me.name,'meshUsers':me.users,'objLinked':bool(ob.library),'meshLinked':bool(me.library),
            'meshOwners':sorted([x.name for x in bpy.data.user_map(subset={me}).get(me,())]),
            'directMaterialRefs':sorted([identity(m)+[ob.user_of_id(m)] for m in bpy.data.materials
                                         if ob.user_of_id(m)],key=lambda r:(r[0],r[1] or '',r[2])),
            'visible':bool(ob.visible_get()),'selectable':ob in bpy.context.selectable_objects,
            'activeTop':bpy.context.view_layer.objects.active.name,
            'selectedTop':sorted(x.name for x in bpy.context.selected_objects),
            'selectionMode':list(bpy.context.scene.tool_settings.mesh_select_mode)}


def project(names):
    return {'objects':{name:signature(bpy.data.objects[name]) for name in names},
            'materials':sorted([desc(m) for m in bpy.data.materials],key=lambda r:(r['id'][0],r['id'][1] or '',r['id'][2]))}





def native_color(rgb):
    return struct.unpack("=4f",struct.pack("=4f",*(float(x) or 0.0 for x in rgb),1.0))

def oracle(o,name,rgb):
    assert not any(m.name==name for m in bpy.data.materials)
    before=signature(o)
    i=o.active_material_index
    assert before["slots"][i]==[i,"DATA",None] and before["data"][i] is None
    color=native_color(rgb)
    old_materials=set(bpy.data.materials)
    # Independently emulate Blender Material Properties New followed by direct
    # RNA swatch edits; no product helper, copied node tree, or archival module.
    m=bpy.data.materials.new(name)
    assert m.name==name and m.users==0
    m.use_nodes=True
    shader=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    output=next(n for n in m.node_tree.nodes if n.type=="OUTPUT_MATERIAL")
    assert len(m.node_tree.nodes)==2 and len(output.inputs["Surface"].links)==1
    assert output.inputs["Surface"].links[0].from_node==shader
    shader.inputs["Base Color"].default_value=color
    m.diffuse_color=color
    assert shader.inputs["Alpha"].default_value==1.0
    assert tuple(shader.inputs["Base Color"].default_value)==tuple(m.diffuse_color)==color
    o.active_material=m
    after=signature(o)
    material_id=identity(m)
    expected={**before,"data":list(before["data"]),"slots":list(before["slots"])}
    expected["data"][i]=material_id
    expected["slots"][i]=[i,"DATA",material_id]
    assert after==expected, (before,after)
    assert set(bpy.data.materials)==old_materials|{m}
    assert m.users==1 and not m.use_fake_user and o.user_of_id(m)==0
    assert bpy.data.user_map(subset={m})[m]=={o.data}
    return {"summary":{"index":i,"name":name,"diffuseColor":list(color)},
            "material":desc(m),"faceIds":[p for p,v in enumerate(before["raw"]) if v==i]}

MATRIX=[
   (TARGET,NEW_EXACT,(.123456789,.3125,.99999997)),
   (IMPLICIT,NEW_OTHER,(.125,.5,.75)),
   (UNUSED,".Underscore test pure color",(0,1,.5)),
   (DUPLICATE,"MAT18 independent mint in old mixed table",(1,0,0)),
   (CAPPED,NEW_CAP,(.25,.75,.5)),
   (EMPTY,"MAT18 empty mesh opacity check",(0,0,0)),
   (POINT,"MAT18 point only pure white",(1,1,1)),
   (LINE,"MAT18 line only pure color",(.2,.4,.8)),
]

def matrix():
    out={n:oracle(bpy.data.objects[n],name,rgb) for n,name,rgb in MATRIX}
    blank=bpy.data.objects[NO_SLOT]
    with bpy.context.temp_override(object=blank,active_object=blank):
        assert bpy.ops.object.material_slot_add()=={"FINISHED"}
    assert len(blank.material_slots)==1 and blank.active_material is None
    out[NO_SLOT]=oracle(blank,"MAT18 first blank slot now colored",(.25,.125,.75))
    return out

def create_cap(file,count):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    for i in range(count):
        make_material(f"MAT18 budget existing {i:04}",fake=True)
    a=configure(model(CAP_TARGET,n=2),[None])
    configure(model(CAP_PEER,n=2),[None])
    a.select_set(True)
    bpy.context.view_layer.objects.active=a
    assert len(bpy.data.materials)==count
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)

def inspect_cap(target_name):
    ob=bpy.data.objects[CAP_TARGET]
    pe=bpy.data.objects[CAP_PEER]
    special=bpy.data.materials.get(target_name)
    return {"materialCount":len(bpy.data.materials),"special":desc(special) if special else None,
            "target":signature(ob),"peer":signature(pe)}

def emit(value):
    print("MAT18_NATIVE "+json.dumps(value,ensure_ascii=True,separators=(",",":"),allow_nan=False))

if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:]
    if args[0]=="create":
        create(args[1])
    elif args[0]=="create-cap":
        create_cap(args[1],int(args[2]))
    elif args[0]=="inspect":
        emit(project(args[1:]))
    elif args[0]=="inspect-cap":
        emit(inspect_cap(args[1]))
    elif args[0]=="oracle":
        emit(oracle(bpy.data.objects[args[1]],args[2],json.loads(args[3])))
    elif args[0]=="matrix":
        emit(matrix())
    else:
        raise ValueError(args[0])
