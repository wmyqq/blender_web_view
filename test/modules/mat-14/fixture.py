"""Independent Blender .blend witness for adjacent Material slot permutations."""
import json
from pathlib import Path
import sys

import bpy

TARGET="MAT14 mixed DATA and OBJECT original slots"
PEER="MAT14 independent same source mesh copy"
DUP="MAT14 two identical Material IDs in neighboring slots"
EMPTY_OVERRIDE="MAT14 active empty Object slot with Data backing"
IMPLICIT_ZERO="MAT14 formerly implicit material index moves slot zero"
IMPLICIT_NONZERO="MAT14 formerly implicit zero before nonzero pair"
ZERO_FACES="MAT14 empty geometry with existing slots"
NO_FOCUS="MAT14 absent generic focus before init"
CAP="MAT14 exact 128 slots"
SINGLE="MAT14 original single existing slot"
NO_SLOT="MAT14 original no slots"
LOW_RAW="MAT14 signed negative original index"
HIGH_RAW="MAT14 invalid high original index"
STALE="MAT14 DATA row hides latent Object pointer"
STALE_ID="MAT14 original invisible Object material"
SHARED="MAT14 actually shared Mesh"
SHARED_PEER="MAT14 other same Mesh user"
LINKED="MAT14 actual linked Object"
LINKED_DATA="MAT14 local Object with actual linked Mesh"
LINKED_MAT="MAT14 local original Mesh with linked Material ref"
OVERRIDDEN="MAT14 actual library object override"
HIDDEN="MAT14 hidden object"
HIDDEN_FACE="MAT14 hidden element"
LOCKED="MAT14 visible collection nonselectable"
READONLY="MAT14 current direct selection lock"
MODIFIED="MAT14 original object with modifier"
KEYED="MAT14 original Mesh with shape keys"
ANIMATED="MAT14 original animated object"
CONTROL="MAT14 non-target native active Object"
UV="Native kept original active UV"
UV_OTHER="Native separate render UV"
FOCUS="Native generic active Corner attribute"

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
    libpath=str(Path(file).with_name("mat14-external.blend").resolve())
    lm=make_material("Real linked original Material")
    lo=configure(model(LINKED,n=2,x=33),[lm,None],raw=[0,1],slot=1)
    ld=lo.data
    bpy.data.libraries.write(libpath,{lo},path_remap="ABSOLUTE",compress=True)
    bpy.data.objects.remove(lo,do_unlink=True)
    bpy.data.meshes.remove(ld,do_unlink=True)
    bpy.data.materials.remove(lm,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,loaded):
        assert LINKED in available.objects
        loaded.objects=[LINKED]
    linked=loaded.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    local=bpy.data.objects.new(LINKED_DATA,linked.data)
    bpy.context.scene.collection.objects.link(local)
    local.location.x=34
    assert local.is_editable and not local.data.is_editable
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=OVERRIDDEN
    bpy.context.scene.collection.objects.link(override)
    override.location.x=35

    a=make_material("MAT14 existing blue DATA",(.125,.375,.625,1),nodes=True)
    b=make_material("MAT14 existing Sand backing",(.625,.375,.125,1))
    red=make_material("MAT14 effective OBJECT-only red",(.625,.125,.25,1),nodes=True)
    red["original identity"]="Unchanged Material ID"
    tx=red.node_tree.nodes.new("ShaderNodeTexChecker")
    tx.inputs["Scale"].default_value=13.625
    red.node_tree.links.new(tx.outputs["Color"],red.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])

    o=configure(model(TARGET,n=6),[a,b,None,a],raw=[0,1,2,3,1,3],slot=1,rich=True)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=red
    o.material_slots[3].link="OBJECT"
    o.material_slots[3].material=None
    peer=o.copy()
    peer.name=PEER
    peer.data=o.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    peer.location.y=4
    assert o.data!=peer.data and o.data.users==peer.data.users==1
    assert peer.material_slots[1].link=="OBJECT" and peer.material_slots[1].material==red

    duplicate=configure(model(DUP,x=5),[a,a],raw=[0,1,1,0])
    assert duplicate.material_slots[0].material == duplicate.material_slots[1].material
    emp=configure(model(EMPTY_OVERRIDE,x=7),[a,b,red],raw=[0,1,2,1],slot=1)
    emp.material_slots[1].link="OBJECT"
    emp.material_slots[1].material=None
    assert emp.data.materials[1]==b and emp.active_material is None

    zi=configure(model(IMPLICIT_ZERO,x=9),[a,b],rich=True)
    oi=configure(model(IMPLICIT_NONZERO,x=11),[a,b,red],slot=1,rich=True)
    zero=configure(model(ZERO_FACES,n=0,x=13,points=True),[a,None],slot=1,rich=True)
    unfocused=configure(model(NO_FOCUS,x=15),[a,b],rich=True)
    unfocused.data.attributes.active=None
    assert unfocused.data.attributes.active is None
    for ob in (zi,oi,zero,unfocused):
        assert ob.data.attributes.get("material_index") is None

    cap=configure(model(CAP,n=3,x=17),[a]*126+[None,b],raw=[0,126,127],slot=127)
    assert len(cap.material_slots)==128
    configure(model(SINGLE,n=2,x=19),[a],raw=[0,0])
    model(NO_SLOT,n=2,x=20)
    configure(model(LOW_RAW,n=2,x=21),[a,b],raw=[0,-7],slot=1)
    configure(model(HIGH_RAW,n=2,x=22),[a,b],raw=[65536,0],slot=1)
    stale=make_material(STALE_ID)
    st=configure(model(STALE,n=2,x=23),[a,b,None],raw=[1,2],slot=1)
    st.material_slots[1].link="OBJECT"
    st.material_slots[1].material=stale
    st.material_slots[1].link="DATA"
    assert st.material_slots[1].material==b and stale.users==st.user_of_id(stale)==1
    share=configure(model(SHARED,n=2,x=25),[a,b],raw=[0,1])
    other=share.copy()
    other.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(other)
    other.location.y=4
    assert share.data.users==2
    configure(model(LINKED_MAT,n=2,x=27),[a,linked.data.materials[0]],raw=[0,1],slot=1)
    configure(model(HIDDEN,n=2,x=37),[a,b],raw=[0,1]).hide_set(True)
    configure(model(HIDDEN_FACE,n=2,x=38),[a,b],raw=[0,1]).data.polygons[1].hide=True
    configure(model(READONLY,n=2,x=39),[a,b],raw=[0,1]).hide_select=True
    locker=configure(model(LOCKED,n=2,x=40),[a,b],raw=[0,1])
    c=bpy.data.collections.new("MAT14 original collection refuses selection")
    bpy.context.scene.collection.children.link(c)
    c.objects.link(locker)
    bpy.context.scene.collection.objects.unlink(locker)
    c.hide_select=True
    configure(model(MODIFIED,n=2,x=41),[a,b],raw=[0,1]).modifiers.new("Existing Mirror","MIRROR")
    k=configure(model(KEYED,n=2,x=42),[a,b],raw=[0,1])
    k.shape_key_add(name="Basis")
    k.shape_key_add(name="Extra")
    configure(model(ANIMATED,n=2,x=43),[a,b],raw=[0,1]).keyframe_insert(data_path="location",frame=1)
    ctrl=model(CONTROL,n=1,x=-5)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locker.visible_get() and not locker.hide_select and locker not in bpy.context.selectable_objects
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


def oracle(o,direction):
    """Disposable actual Blender native operator, no app code, never writes an archive."""
    before=signature(o)
    registry={tuple(desc(m)["id"]):desc(m) for m in bpy.data.materials}
    i=o.active_material_index
    j=i-1 if direction=="UP" else i+1
    assert 0<=j<len(o.material_slots)
    with bpy.context.temp_override(object=o,active_object=o):
        assert bpy.ops.object.material_slot_move.poll()
        assert bpy.ops.object.material_slot_move(direction=direction)=={"FINISHED"}
    after=signature(o)
    assert registry=={tuple(desc(m)["id"]):desc(m) for m in bpy.data.materials}
    expected=dict(before)
    expected["activeIndex"]=j
    expected["slots"]=list(before["slots"])
    expected["slots"][i],expected["slots"][j]=expected["slots"][j],expected["slots"][i]
    expected["slots"]=[[n,link,value] for n,(_,link,value) in enumerate(expected["slots"])]
    expected["data"]=list(before["data"])
    expected["data"][i],expected["data"][j]=expected["data"][j],expected["data"][i]
    expected["raw"]=[j if a==i else i if a==j else a for a in before["raw"]]
    expected["attrs"]=dict(before["attrs"])
    expected["attrs"]["material_index"]={"type":"INT","domain":"FACE","values":expected["raw"]}
    # Native allocation can drift the unrelated generic active by raw index.
    # This oracle records that defect; the product must restore original focus.
    expected["attrActive"]=after["attrActive"]
    assert after==expected,[(k,expected[k],after[k]) for k in after if after[k]!=expected[k]]
    return {"fromIndex":i,"toIndex":j,"slotCount":len(after["slots"]),
            "activeIndex":after["activeIndex"],"remappedFaces":sum(a!=b for a,b in zip(before["raw"],after["raw"])),
            "raw":after["raw"],"nativeHasMaterialIndex":"material_index" in after["attrs"],
            "beforeFocus":before["attrActive"],"afterFocus":after["attrActive"]}

def matrix():
    target=bpy.data.objects[TARGET]
    down=oracle(target,"DOWN")
    up=oracle(target,"UP")
    assert down["raw"]==[0,2,1,3,2,3] and up["raw"]==[0,1,2,3,1,3]
    positives={n:oracle(bpy.data.objects[n],d) for n,d in (
        (DUP,"DOWN"),(EMPTY_OVERRIDE,"UP"),(IMPLICIT_ZERO,"DOWN"),(IMPLICIT_NONZERO,"DOWN"),
        (ZERO_FACES,"UP"),(NO_FOCUS,"DOWN"),(CAP,"UP"),(LINKED_MAT,"UP"))}
    assert positives[IMPLICIT_ZERO]["raw"]==[1]*4
    assert positives[IMPLICIT_NONZERO]["raw"]==[0]*4
    assert positives[ZERO_FACES]["raw"]==[]
    assert all(positives[n]["nativeHasMaterialIndex"] for n in [IMPLICIT_ZERO,IMPLICIT_NONZERO,ZERO_FACES])
    return {"targetDown":down,"targetUp":up,"positives":positives}

def emit(value):
    print('MAT14_NATIVE '+json.dumps(value,ensure_ascii=True,separators=(',',':'),allow_nan=False))

if __name__=="__main__":
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit(project(args[1:]))
    elif args[0]=='oracle':
        emit(oracle(bpy.data.objects[args[1]],args[2]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
