"""Independent Blender native empty-slot + and archive witnesses."""
import json
from pathlib import Path
import sys

import bpy

TARGET="MAT16 no original slots with implicit zero"
EXPLICIT="MAT16 no original slots with explicit zero"
DATA="MAT16 current occupied DATA"
OBJECT="MAT16 current occupied OBJECT and different backing"
EMPTY_OBJECT="MAT16 current empty OBJECT with occupied backing"
EMPTY_DATA="MAT16 current empty DATA"
EMPTY="MAT16 vertex-free typed empty material_index"
POINT="MAT16 one point and no original slots"
LINE="MAT16 one edge and current empty OBJECT"
CAP127="MAT16 127 original slots"
CAP128="MAT16 128 original slots"
SHARED="MAT16 shared original Mesh"
SHARED_PEER="MAT16 additional original Mesh owner"
LATENT="MAT16 nonactive hidden Object pointer in DATA row"
LATENT_ID="MAT16 existing dormant nonactive Object pointer"
CUSTOM_REF="MAT16 Object property with direct Material ID"
LINKED="MAT16 real linked original Object"
LINKED_MESH="MAT16 local Object with linked Mesh"
LIB_OVERRIDE="MAT16 real overridden Object"
LINKED_MATERIAL="MAT16 real linked Material on local independent Mesh"
OVERRIDE_MATERIAL="MAT16 real overridden Material on local independent Mesh"
SIGNED_BAD="MAT16 existing invalid negative raw index"
HIGH_BAD="MAT16 existing invalid high raw index"
NO_SLOT_BAD="MAT16 original nonzero raw index with no slots"
HIDDEN="MAT16 hidden original object"
HIDDEN_FACE="MAT16 hidden original face"
HIDDEN_POINT="MAT16 hidden original incident point"
DIRECT_LOCK="MAT16 original direct selection lock"
COLLECTION_LOCK="MAT16 original visible collection lock"
MODIFIED="MAT16 original modifier stack"
KEYED="MAT16 object with actual shape key"
ANIMATED="MAT16 original Object animation"
CONTROL="MAT16 original native active third object"
UV="MAT16 native kept original UV"
UV_OTHER="MAT16 native separate render UV"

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
    libpath=str(Path(file).with_name("mat16-external.blend").resolve())
    lm=make_material("Actual linked MAT16 material",(.625,.125,.375,1),nodes=True)
    lo=configure(model(LINKED,n=2,x=40),[lm],raw=[0,0])
    mesh=lo.data
    bpy.data.libraries.write(libpath,{lo},path_remap="ABSOLUTE",compress=True)
    bpy.data.objects.remove(lo,do_unlink=True)
    bpy.data.meshes.remove(mesh,do_unlink=True)
    bpy.data.materials.remove(lm,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,items):
        assert LINKED in available.objects
        items.objects=[LINKED]
        items.materials=["Actual linked MAT16 material"]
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
    override_mat.name="Actual native overridden MAT16 material"

    a=make_material("MAT16 original red DATA",(.75,.125,.25,1),nodes=True)
    b=make_material("MAT16 original blue DATA",(.125,.375,.625,1),nodes=True)
    c=make_material("MAT16 original green OBJECT",(.125,.625,.25,1),nodes=True)
    a["original identity witness"]="Adding a slot does not allocate a Material"
    bsdf=a.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=(.25,.5,.75,1)
    bsdf.inputs["Roughness"].default_value=.6875
    tex=a.node_tree.nodes.new("ShaderNodeTexChecker")
    tex.inputs["Scale"].default_value=13.625
    a.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
    targets=[
        configure(model(TARGET,n=4,x=0),[],rich=True),
        configure(model(EXPLICIT,n=4,x=2),[],raw=[0,0,0,0],rich=True),
        configure(model(DATA,n=4,x=4),[b,a,c],raw=[0,1,2,1],slot=1,rich=True),
        configure(model(OBJECT,n=4,x=6),[b,a,None],raw=[0,1,2,1],slot=1,rich=True),
        configure(model(EMPTY_OBJECT,n=4,x=8),[b,a,None],raw=[0,1,2,1],slot=1,rich=True),
        configure(model(EMPTY_DATA,n=4,x=10),[b,None,a],raw=[0,1,2,1],slot=1,rich=True),
        configure(model(EMPTY,n=0,x=12),[],raw=[]),
        configure(model(POINT,n=0,x=14),[]),
        configure(model(LINE,n=0,x=16,points=True),[None]),
        configure(model(CAP127,n=2,x=18),[None]*127,raw=[0,126],slot=126),
    ]
    targets[3].material_slots[1].link="OBJECT"
    targets[3].material_slots[1].material=c
    assert targets[3].user_of_id(c)==1 and targets[3].data.materials[1]==a
    targets[4].material_slots[1].link="OBJECT"
    assert targets[4].active_material is None and targets[4].data.materials[1]==a
    targets[8].material_slots[0].link="OBJECT"
    targets[7].data.from_pydata([(0,0,0)],[],[])
    targets[7].data.update()
    assert len(targets[7].data.vertices)==1 and not targets[7].data.edges
    assert targets[0].data.attributes.get("material_index") is None
    assert targets[1].data.attributes["material_index"].domain=="FACE"
    assert not targets[6].data.attributes["material_index"].data
    assert all(t.data.users==1 for t in targets)

    configure(model(CAP128,n=2,x=20),[None]*128,raw=[0,127],slot=127)
    sh=configure(model(SHARED,n=2,x=22),[a],raw=[0,0])
    sp=sh.copy()
    sp.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(sp)
    sp.location.y=3
    assert sh.data.users==2
    lat=make_material(LATENT_ID)
    bad=configure(model(LATENT,n=2,x=24),[b,a],raw=[0,1],slot=0)
    bad.material_slots[1].link="OBJECT"
    bad.material_slots[1].material=lat
    bad.material_slots[1].link="DATA"
    assert bad.user_of_id(lat)==1 and all(slot.link=="DATA" for slot in bad.material_slots)
    prop=configure(model(CUSTOM_REF,n=2,x=25),[b,a],raw=[0,1],slot=0)
    prop["Existing direct non-slot Material ID property"]=c
    assert prop.user_of_id(c)==1 and all(slot.link=="DATA" for slot in prop.material_slots)
    configure(model(LINKED_MATERIAL,n=2,x=26),[a,linkedmat],raw=[0,1],slot=0)
    configure(model(OVERRIDE_MATERIAL,n=2,x=27),[a,override_mat],raw=[0,1],slot=0)
    configure(model(SIGNED_BAD,n=2,x=28),[a,b],raw=[-7,0])
    configure(model(HIGH_BAD,n=2,x=29),[a,b],raw=[0,65536])
    configure(model(NO_SLOT_BAD,n=2,x=30),[],raw=[0,1])
    configure(model(HIDDEN,n=2,x=31),[a],raw=[0,0]).hide_set(True)
    configure(model(HIDDEN_FACE,n=2,x=32),[a],raw=[0,0]).data.polygons[1].hide=True
    configure(model(HIDDEN_POINT,n=2,x=33),[a],raw=[0,0]).data.vertices[0].hide=True
    configure(model(DIRECT_LOCK,n=2,x=34),[a],raw=[0,0]).hide_select=True
    lock=configure(model(COLLECTION_LOCK,n=2,x=35),[a],raw=[0,0])
    group=bpy.data.collections.new("MAT16 visible collection nonselectable")
    bpy.context.scene.collection.children.link(group)
    group.objects.link(lock)
    bpy.context.scene.collection.objects.unlink(lock)
    group.hide_select=True
    configure(model(MODIFIED,n=2,x=36),[a],raw=[0,0]).modifiers.new("Native Mirror","MIRROR")
    k=configure(model(KEYED,n=2,x=37),[a],raw=[0,0])
    k.shape_key_add(name="Base")
    k.shape_key_add(name="Original shape key")
    configure(model(ANIMATED,n=2,x=38),[a],raw=[0,0]).keyframe_insert(data_path="location",frame=1)

    ctl=model(CONTROL,n=1,x=-5)
    ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert lock.visible_get() and not lock.hide_select and lock not in bpy.context.selectable_objects
    assert bpy.context.preferences.edit.material_link=="OBDATA"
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



def oracle(o,pref=None):
    preferences=bpy.context.preferences.edit
    if pref:
        preferences.material_link=pref
    before=signature(o)
    count=len(before["slots"])
    roles=[row[1] for row in before["slots"]]
    refs={m:(m.users,o.user_of_id(m)) for m in bpy.data.materials}
    with bpy.context.temp_override(object=o,active_object=o):
        assert bpy.ops.object.material_slot_add.poll()
        assert bpy.ops.object.material_slot_add()=={"FINISHED"}
    after=signature(o)
    role=after["slots"][-1][1]
    assert role==(roles[before["activeIndex"]] if count else "DATA" if preferences.material_link=="OBDATA" else "OBJECT")
    expected={**before,"data":[*before["data"],None],
        "slots":[*before["slots"],[count,role,None]],"activeIndex":count}
    assert after==expected, (before,after)
    assert refs=={m:(m.users,o.user_of_id(m)) for m in bpy.data.materials}
    return {"index":count,"count":count+1,"link":role}

def matrix(pref):
    names=[TARGET,EXPLICIT,DATA,OBJECT,EMPTY_OBJECT,EMPTY_DATA,EMPTY,POINT,LINE,CAP127]
    return {name:oracle(bpy.data.objects[name],pref) for name in names}

def emit(value):
    print("MAT16_NATIVE "+json.dumps(value,ensure_ascii=True,separators=(",",":"),allow_nan=False))

if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:]
    if args[0]=="create":
        create(args[1])
    elif args[0]=="inspect":
        emit(project(args[1:]))
    elif args[0]=="oracle":
        emit(oracle(bpy.data.objects[args[1]]))
    elif args[0]=="matrix":
        emit(matrix(args[1]))
    else:
        raise ValueError(args[0])
