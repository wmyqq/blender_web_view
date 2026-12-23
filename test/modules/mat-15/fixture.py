"""Independent raw native DATA/OBJECT bit-toggle and alias witnesses."""
import json
from pathlib import Path
import sys

import bpy

TARGET="MAT15 nonempty backing and clear Object pointers"
PEER="MAT15 independent peer using the same DATA Material"
REVERSE="MAT15 nonempty backing initial empty OBJECT"
EMPTY="MAT15 active original empty DATA slot"
IMPLICIT="MAT15 original implicit zero indices"
ZERO_FACES="MAT15 zero-face mesh still has native slot"
LINKED_BACKING="MAT15 linked Material on original local Mesh"
OVERRIDE_BACKING="MAT15 override Material on original local Mesh"
SAME_OVERRIDE="MAT15 current Object pointer same as backing"
OTHER_OVERRIDE="MAT15 nonactive visible Object override"
LATENT="MAT15 nonactive hidden Object pointer in DATA row"
LATENT_ID="MAT15 existing dormant nonactive Object pointer"
CUSTOM_REF="MAT15 direct Object ID property referencing Material"
OBJ_DEP="MAT15 Object directly used as parent of independent object"
OBJ_CONSUMER="MAT15 child object that references slot owner"
MESH_DEP="MAT15 Mesh referenced by outside weak driver"
MESH_CONSUMER="MAT15 non-slot Mesh driver observer"
SHARED="MAT15 shared original Mesh"
SHARED_PEER="MAT15 additional original Mesh owner"
LINKED="MAT15 actual linked original Object"
LINKED_MESH="MAT15 local Object with actual linked Mesh"
LIB_OVERRIDE="MAT15 actual library object override"
SIGNED_BAD="MAT15 existing invalid negative raw index"
HIGH_BAD="MAT15 existing invalid high raw index"
NO_SLOT="MAT15 object with no existing slots"
HIDDEN="MAT15 hidden original object"
HIDDEN_FACE="MAT15 hidden original face"
HIDDEN_POINT="MAT15 hidden original incident point"
DIRECT_LOCK="MAT15 original direct selection lock"
COLLECTION_LOCK="MAT15 original visible collection lock"
MODIFIED="MAT15 linked DATA Mirror consumer"
KEYED="MAT15 object with actual shape key"
ANIMATED="MAT15 original Object animation"
CONTROL="MAT15 original native active third object"
UV="Native kept original active UV"
UV_OTHER="Native separate render UV"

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
    libpath=str(Path(file).with_name("mat15-external.blend").resolve())
    lm=make_material("Actual linked DATA backing",(.625,.125,.375,1),nodes=True)
    lo=configure(model(LINKED,n=2,x=32),[lm],raw=[0,0])
    mesh=lo.data
    bpy.data.libraries.write(libpath,{lo},path_remap="ABSOLUTE",compress=True)
    bpy.data.objects.remove(lo,do_unlink=True)
    bpy.data.meshes.remove(mesh,do_unlink=True)
    bpy.data.materials.remove(lm,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,items):
        assert LINKED in available.objects
        items.objects=[LINKED]
        items.materials=['Actual linked DATA backing']
    linked=items.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    lk=bpy.data.objects.new(LINKED_MESH,linked.data)
    bpy.context.scene.collection.objects.link(lk)
    lk.location.x=34
    assert lk.is_editable and not lk.data.is_editable
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=LIB_OVERRIDE
    bpy.context.scene.collection.objects.link(override)
    override.location.x=36
    linkedmat=items.materials[0]
    assert linkedmat==linked.data.materials[0] and not linkedmat.is_library_indirect
    material_override=linkedmat.override_create(remap_local_usages=False)
    assert material_override is not None and material_override.override_library
    material_override.name="Actual native overridden DATA backing"

    a=make_material("MAT15 preserved red for solid display",(.75,.125,.25,1),nodes=True)
    b=make_material("MAT15 preserved blue DATA",(.125,.375,.625,1),nodes=True)
    c=make_material("MAT15 preserved green actual pointer",(.125,.625,.25,1),nodes=True)
    a["original identity witness"]="No Material pointer created, modified or copied"
    p=a.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(.25,.5,.75,1)
    p.inputs["Roughness"].default_value=.6875
    tex=a.node_tree.nodes.new("ShaderNodeTexChecker")
    tex.inputs["Scale"].default_value=13.625
    a.node_tree.links.new(tex.outputs["Color"],p.inputs["Base Color"])
    target=configure(model(TARGET,n=5),[b,a,None,c],raw=[0,1,2,3,1],slot=1,rich=True)
    target.material_slots[3].link="OBJECT"
    assert target.material_slots[3].material is None
    peer=configure(model(PEER,n=4,x=2),[a,b],raw=[0,1,1,0],rich=True)
    assert target.data.users==peer.data.users==1 and peer.data!=target.data
    assert not any(target.user_of_id(m) for m in bpy.data.materials)
    evaluated=configure(model(MODIFIED,n=3,x=3),[a,b],raw=[0,1,0],slot=0)
    evaluated.modifiers.new("Verified original Mirror evaluated colour path","MIRROR")
    reverse=configure(model(REVERSE,n=4,x=4),[a,b],raw=[0,1,1,0],slot=0,rich=True)
    reverse.material_slots[0].link="OBJECT"
    assert reverse.active_material is None and reverse.data.materials[0] == a

    configure(model(EMPTY,n=4,x=6),[b,None],raw=[0,1,1,0],slot=1,rich=True)
    im=configure(model(IMPLICIT,n=4,x=8),[a],rich=True)
    empty=configure(model(ZERO_FACES,n=0,x=10,points=True),[a],rich=True)
    assert im.data.attributes.get("material_index") is None and empty.data.attributes.get("material_index") is None
    configure(model(LINKED_BACKING,n=2,x=12),[linkedmat],raw=[0,0])
    configure(model(OVERRIDE_BACKING,n=2,x=14),[material_override],raw=[0,0])

    bad=configure(model(SAME_OVERRIDE,n=2,x=16),[b,a],raw=[0,1],slot=1)
    bad.material_slots[1].link="OBJECT"
    bad.material_slots[1].material=a
    assert bad.user_of_id(a)==1 and bad.active_material==bad.data.materials[1]
    bad2=configure(model(OTHER_OVERRIDE,n=2,x=18),[b,a],raw=[0,1],slot=0)
    bad2.material_slots[1].link="OBJECT"
    bad2.material_slots[1].material=c
    assert bad2.user_of_id(c)==1
    lat=make_material(LATENT_ID)
    bad3=configure(model(LATENT,n=2,x=20),[b,a],raw=[0,1],slot=0)
    bad3.material_slots[1].link="OBJECT"
    bad3.material_slots[1].material=lat
    bad3.material_slots[1].link="DATA"
    assert bad3.user_of_id(lat)==1 and all(slot.link=="DATA" for slot in bad3.material_slots)
    prop=configure(model(CUSTOM_REF,n=2,x=21),[b,a],raw=[0,1],slot=0)
    prop["Existing direct non-slot Material ID property"]=c
    assert prop.user_of_id(c)==1 and all(slot.link=="DATA" for slot in prop.material_slots)

    owner=configure(model(OBJ_DEP,n=2,x=22),[a],raw=[0,0])
    child=model(OBJ_CONSUMER,n=2,x=23)
    child.parent=owner
    assert child in bpy.data.user_map(subset={owner})[owner]
    md=configure(model(MESH_DEP,n=2,x=24),[a],raw=[0,0])
    outside=bpy.data.objects.new(MESH_CONSUMER,None)
    bpy.context.scene.collection.objects.link(outside)
    d=outside.driver_add("location",0).driver
    d.type="SUM"
    dv=d.variables.new()
    dv.type="SINGLE_PROP"
    dv.targets[0].id_type="MESH"
    dv.targets[0].id=md.data
    dv.targets[0].data_path="use_mirror_x"
    assert md.data.users==1 and bpy.data.user_map(subset={md.data})[md.data]=={md,outside}

    sh=configure(model(SHARED,n=2,x=26),[a],raw=[0,0])
    sp=sh.copy()
    sp.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(sp)
    sp.location.y=3
    assert sh.data.users==2
    configure(model(SIGNED_BAD,n=2,x=40),[a,b],raw=[-7,0])
    configure(model(HIGH_BAD,n=2,x=41),[a,b],raw=[0,65536])
    model(NO_SLOT,n=2,x=42)
    configure(model(HIDDEN,n=2,x=43),[a],raw=[0,0]).hide_set(True)
    configure(model(HIDDEN_FACE,n=2,x=44),[a],raw=[0,0]).data.polygons[1].hide=True
    configure(model(HIDDEN_POINT,n=2,x=45),[a],raw=[0,0]).data.vertices[0].hide=True
    configure(model(DIRECT_LOCK,n=2,x=46),[a],raw=[0,0]).hide_select=True
    locked=configure(model(COLLECTION_LOCK,n=2,x=47),[a],raw=[0,0])
    group=bpy.data.collections.new("MAT15 visible collection nonselectable")
    bpy.context.scene.collection.children.link(group)
    group.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    group.hide_select=True
    k=configure(model(KEYED,n=2,x=48),[a],raw=[0,0])
    k.shape_key_add(name="Base")
    k.shape_key_add(name="Original shape key")
    configure(model(ANIMATED,n=2,x=49),[a],raw=[0,0]).keyframe_insert(data_path="location",frame=1)
    ctl=model(CONTROL,n=1,x=-5)
    ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)

def create_cap(file,count):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    materials=[make_material("MAT15 project cap %04d"%i,fake=True) for i in range(count)]
    ob=configure(model(TARGET,n=2),[materials[0]],raw=[0,0])
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    assert len(bpy.data.materials)==count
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
            'users':m.users,'fake':bool(m.use_fake_user),'props':val(dict(m.items())),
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
            'visible':bool(ob.visible_get()),'selectable':ob in bpy.context.selectable_objects,
            'activeTop':bpy.context.view_layer.objects.active.name,
            'selectedTop':sorted(x.name for x in bpy.context.selected_objects),
            'selectionMode':list(bpy.context.scene.tool_settings.mesh_select_mode)}


def project(names):
    return {'objects':{name:signature(bpy.data.objects[name]) for name in names},
            'materials':sorted([desc(m) for m in bpy.data.materials],key=lambda r:(r['id'][0],r['id'][1] or '',r['id'][2]))}


def create_owner_cap(file,count):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    for i in range(count):
        m=bpy.data.meshes.new("MAT15 copy-free independent Mesh ID %05d"%i)
        m.use_fake_user=True
    ob=configure(model(TARGET,n=2),[make_material("Single editable test Material")],raw=[0,0])
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def oracle(o,link):
    old=signature(o)
    i=o.active_material_index
    fromlink=o.material_slots[i].link
    assert link!=fromlink
    material_users={tuple(desc(m)["id"]):desc(m) for m in bpy.data.materials}
    raw_pointer_counts={m:o.user_of_id(m) for m in bpy.data.materials}
    assert not any(raw_pointer_counts.values())
    o.material_slots[i].link=link
    after=signature(o)
    desired=dict(old)
    desired["slots"]=list(old["slots"])
    desired["slots"][i]=[i,link,None if link=="OBJECT" else old["data"][i]]
    assert after==desired
    assert raw_pointer_counts=={m:o.user_of_id(m) for m in bpy.data.materials}
    assert material_users=={tuple(desc(m)["id"]):desc(m) for m in bpy.data.materials}
    return {"index":i,"fromLink":fromlink,"link":link,
            "effective":after["slots"][i][2],"backing":after["data"][i]}

def matrix():
    ob=bpy.data.objects[TARGET]
    a=oracle(ob,"OBJECT")
    b=oracle(ob,"DATA")
    assert a["effective"] is None and a["backing"]==b["effective"]==b["backing"]
    p=oracle(bpy.data.objects[EMPTY],"OBJECT")
    q=oracle(bpy.data.objects[EMPTY],"DATA")
    assert p["effective"] is None and q["effective"] is None
    names=[(REVERSE,"DATA"),(IMPLICIT,"OBJECT"),(ZERO_FACES,"OBJECT"),
           (LINKED_BACKING,"OBJECT"),(OVERRIDE_BACKING,"OBJECT")]
    results={n:oracle(bpy.data.objects[n],d) for n,d in names}
    dep=bpy.data.objects[MESH_DEP]
    deps=sorted((r.__class__.__name__,r.name) for r in bpy.data.user_map(subset={dep.data})[dep.data])
    return {"targetToObject":a,"targetToData":b,"emptyToObject":p,"emptyToData":q,
            "others":results,"meshOwners":deps,"meshUsers":dep.data.users}

def emit(value):
    print("MAT15_NATIVE "+json.dumps(value,ensure_ascii=True,separators=(",",":"),allow_nan=False))

if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:]
    if args[0]=="create":
        create(args[1])
    elif args[0]=="create-cap":
        create_cap(args[1],int(args[2]))
    elif args[0]=="create-owner-cap":
        create_owner_cap(args[1],int(args[2]))
    elif args[0]=="inspect":
        emit(project(args[1:]))
    elif args[0]=="oracle":
        emit(oracle(bpy.data.objects[args[1]],args[2]))
    elif args[0]=="matrix":
        emit(matrix())
    else:
        raise ValueError(args[0])
