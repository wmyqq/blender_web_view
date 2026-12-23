"""Independent native readback/append witness for existing project Materials."""
import json
import math
from pathlib import Path
import sys

import bpy

TARGET="MAT09 preexisting slots target"
FIRST="MAT09 first binding"
FIRST_ZERO="MAT09 first binding with explicit raw zeros"
PURE_TARGET="MAT09 newly shares one simple material"
PURE_DONOR="MAT09 initially exclusive simple material donor"
DONOR="MAT09 complex original untouched donor"
EMPTY_TARGET="MAT09 empty recipient mesh"
POINTS="MAT09 points recipient"
LINES="MAT09 lines recipient"
NAN_TARGET="MAT09 receives original non-finite swatch"
LOW_RAW="MAT09 old negative raw"
HI_RAW="MAT09 old out of range raw"
NO_SLOT_RAW="MAT09 material-less but nonzero raw"
SHARED="MAT09 shared recipient"
SHARED_PEER="MAT09 recipient second mesh user"
LINKED_DEST="MAT09 local noneditable linked mesh"
FULL="MAT09 already 128 slots"
CAP="MAT09 exactly 127 existing"
LOCKED="MAT09 visible collection forbidden select"
HIDDEN="MAT09 hidden recipient"
HIDDEN_FACE="MAT09 hidden element"
MODIFIED="MAT09 recipient with modifier"
KEYED="MAT09 recipient with shape keys"
ANIMATED="MAT09 recipient animated"
CONTROL="MAT09 unrelated originally active object"
EXACT=" 砂黄 e\u0301 🌿 "
PURE="MAT09 original simple exclusive"
UNUSED="MAT09 original unused local fake user"
NAN_MAT="MAT09 existing nonfinite swatch"
AMBIG="MAT09 exact local and linked ambiguity"
TWO_LINKS="MAT09 two libraries identical name"
ONLY_LINKED="MAT09 only linked material"
ONLY_OVERRIDE="MAT09 only override material"
UNICODE="砂"*21
UV="Original UV"

def model(name, n=4, x=0):
    me=bpy.data.meshes.new(name+' mesh')
    me.from_pydata([(i,y,0) for i in range(n+1) for y in (0,1)],[],
                   [(i,i+2,i+3,i+1) for i in range(0,n*2,2)])
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x=x
    return ob

def no_faces(name,vertices,edges):
    me=bpy.data.meshes.new(name+' mesh')
    me.from_pydata(vertices,edges,[])
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def color(name,rgba=(.125,.25,.5,1),*,nodes=False,fake=False):
    m=bpy.data.materials.new(name)
    assert m.name==name,(m.name,name)
    m.diffuse_color=rgba
    m.use_fake_user=fake
    if nodes:
        m.use_nodes=True
        m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgba
    return m

def setup(ob,mats,raw=None,*,active=0,rich=False):
    me=ob.data
    for m in mats:
        me.materials.append(m)
    if mats:
        ob.active_material_index=active
    if raw is not None:
        a=me.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for i,v in zip(a.data,raw):
            i.value=v
    if rich:
        for seq in (me.polygons,me.edges,me.vertices):
            for item in seq: item.select=False
        me.polygons[1].select=True
        me.polygons[2].use_smooth=True
        me.edges[1].use_seam=True
        for i,name in enumerate((UV,'Original inactive render UV')):
            assert me.uv_layers.new(name=name,do_init=False).name==name
            for k,d in enumerate(me.attributes[name].data):
                d.vector=(k*.125-1+i*5,k*.25-2)
        me.uv_layers.active_index=0
        me.uv_layers[1].active_render=True
        me.uv_layers[0].active_clone=True
        me.attributes.new('.pn.'+UV,'BOOLEAN','CORNER').data[1].value=True
        me.attributes.new('.vs.Original inactive render UV','BOOLEAN','CORNER')
        attr=me.attributes.new('Original generic active selection','BOOLEAN','CORNER')
        attr.data[4].value=True
        me.attributes.active=attr
    return ob

def library_path(file,i):
    return str(Path(file).with_name(f'mat09-library-{i}.blend').resolve())

def make_library(file,i,names, obj=False):
    path=library_path(file,i)
    mats=[color(name,(i*.125,.375,.625,1)) for name in names]
    ob=setup(model('MAT09 Linked data source',n=2,x=37),[mats[0]]) if obj else None
    bpy.data.libraries.write(path,{*mats,*([ob] if ob else [])},path_remap='ABSOLUTE',compress=True)
    if ob:
        me=ob.data
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.meshes.remove(me,do_unlink=True)
    for m in mats:
        bpy.data.materials.remove(m,do_unlink=True)
    with bpy.data.libraries.load(path,link=True,relative=False) as (available,items):
        items.materials=names
        if obj:
            items.objects=['MAT09 Linked data source']
    if obj:
        bpy.context.scene.collection.objects.link(items.objects[0])
    return items.materials,items.objects[0] if obj else None

def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    a,lib_obj=make_library(file,1,[AMBIG,TWO_LINKS,ONLY_LINKED],obj=True)
    b,_=make_library(file,2,[TWO_LINKS])
    # Retain all external IDs across save/reopen, including the silent same-name duplicates.
    setup(model("MAT09 library reference keeper",n=2,x=36),[*a,*b])
    lo=bpy.data.objects.new(LINKED_DEST,lib_obj.data)
    bpy.context.scene.collection.objects.link(lo)
    lo.location.x=38
    ov=a[2].override_create(remap_local_usages=False)
    ov.name=ONLY_OVERRIDE
    assert ov.name==ONLY_OVERRIDE and ov.override_library is not None
    setup(model("MAT09 override keeper",n=2,x=39),[ov])
    color(AMBIG,(.5,.125,.25,1),fake=True)
    assert len([m for m in bpy.data.materials if m.name==AMBIG])==2
    assert len([m for m in bpy.data.materials if m.name==TWO_LINKS])==2

    m=color(EXACT,(1.75,.31,.17,.625),nodes=True,fake=True)
    m['Original custom ID proof']='Complex named material is not recreated'
    # Linked texture, separate render color, alpha, custom display, and existing motion all remain.
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(.11,.81,.2,1)
    check=tree.nodes.new('ShaderNodeTexChecker')
    check.inputs['Scale'].default_value=19.75
    tree.links.new(check.outputs['Color'],p.inputs['Base Color'])
    m.keyframe_insert(data_path='diffuse_color',index=0,frame=1)
    m.diffuse_color=(1.25,.31,.17,.625)
    m.keyframe_insert(data_path='diffuse_color',index=0,frame=8)
    bpy.context.scene.frame_set(1)
    setup(model(DONOR,x=-8),[m],rich=True)
    pure=color(PURE,(.125,.375,.625,1),nodes=True)
    setup(model(PURE_DONOR,x=-5),[pure],rich=True)
    assert pure.users==1

    unused=color(UNUSED,(.125,.5,.25,1),fake=True)
    assert unused.users==1
    bad=color(NAN_MAT,(float('nan'),.125,.5,1),fake=True)
    assert math.isnan(bad.diffuse_color[0])
    color(UNICODE,fake=True)
    color('Witness Case exact',fake=True)
    color('witness case lower',fake=True)
    color('é composed standalone',fake=True)
    for i in range(135):
        color(f'Catalog Witness {i:03d}',fake=True)

    old=color('MAT09 original DATA index0',(.5,.125,.375,1))
    backing=color('MAT09 existing empty override DATA backing',(.125,.625,.375,1))
    original=setup(model(TARGET),[old,backing],raw=[0,1,0,1],active=1,rich=True)
    original.material_slots[1].link='OBJECT'
    original.material_slots[1].material=None
    assert original.active_material is None
    setup(model(FIRST,x=3),[],rich=True)
    setup(model(FIRST_ZERO,x=5),[],raw=[0,0,0,0],rich=True)
    setup(model(PURE_TARGET,x=7),[],rich=True)
    model(NAN_TARGET,x=9)
    no_faces(EMPTY_TARGET,[],[])
    no_faces(POINTS,[(0,0,0)],[])
    no_faces(LINES,[(0,0,0),(1,0,0)],[(0,1)])
    setup(model(LOW_RAW,x=11),[old],raw=[-7,0,0,0])
    setup(model(HI_RAW,x=13),[old],raw=[1,0,0,0])
    setup(model(NO_SLOT_RAW,x=15),[],raw=[4,0,0,0])
    shared=setup(model(SHARED,x=17),[old])
    brother=shared.copy()
    brother.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(brother)
    brother.location.y=4
    assert shared.data.users==2
    setup(model(CAP,n=2,x=20),[old]*127,raw=[0,126])
    setup(model(FULL,n=2,x=22),[old]*128,raw=[0,127])
    lk=setup(model(LOCKED,x=24),[old])
    col=bpy.data.collections.new('MAT09 source collection forbids select')
    bpy.context.scene.collection.children.link(col)
    col.objects.link(lk)
    bpy.context.scene.collection.objects.unlink(lk)
    col.hide_select=True
    model(HIDDEN,x=26).hide_set(True)
    model(HIDDEN_FACE,x=28).data.polygons[2].hide=True
    model(MODIFIED,x=30).modifiers.new('Existing Mirror','MIRROR')
    k=model(KEYED,x=31)
    k.shape_key_add(name='Base')
    k.shape_key_add(name='Existing key')
    model(ANIMATED,x=32).keyframe_insert(data_path='location',frame=1)
    ctl=model(CONTROL,n=1,x=-13)
    ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=10
    bpy.context.view_layer.update()
    assert lk.visible_get() and not lk.hide_select and lk not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def create_cap(file,count):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    for i in range(count):
        color(f'Project scan material {i:04d}',fake=True)
    a=model(TARGET)
    a.select_set(True)
    bpy.context.view_layer.objects.active=a
    assert len(bpy.data.materials)==count
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def val(v):
    if isinstance(v,float) and not math.isfinite(v):
        return str(v)
    if isinstance(v,(bool,int,float,str)) or v is None:
        return v
    if isinstance(v,bpy.types.ID):
        return [v.__class__.__name__,v.name,bool(v.library)]
    if hasattr(v,'items'):
        return {k:val(d) for k,d in v.items()}
    return [val(d) for d in v]


def curves(ad):
    if ad is None:
        return None
    a=ad.action
    if a is None:
        return None
    fs=getattr(a,'fcurves',None)
    if fs is None:
        fs=[f for layer in a.layers for strip in layer.strips for f in strip.channelbag(ad.action_slot).fcurves]
    return {'action':a.name,
            'curves':[[f.data_path,f.array_index,[[list(k.co),list(k.handle_left),list(k.handle_right),k.interpolation]
                                                    for k in f.keyframe_points]] for f in fs]}


def identity(m):
    if m is None:
        return None
    # File basename labels are independent oracle metadata never transmitted by the app.
    return [m.name,Path(m.library.filepath).name if m.library else None,bool(m.override_library)]


def material_state(m):
    t=m.node_tree
    return {'identity':identity(m),'users':m.users,'fake':bool(m.use_fake_user),
            'rgba':val(m.diffuse_color),'useNodes':bool(m.use_nodes),'props':val(dict(m.items())),
            'animation':curves(m.animation_data),'animatedNodes':bool(t and t.animation_data),
            'roughness':m.roughness,'metallic':m.metallic,
            'nodes':[[n.name,n.bl_idname,n.label,list(n.location),{s.identifier:val(s.default_value)
                      for s in n.inputs if hasattr(s,'default_value')}]
                     for n in (t.nodes if t is not None else ())],
            'links':sorted([l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]
                          for l in (t.links if t is not None else ()))}


def obj_state(ob):
    me=ob.data
    fields={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector',
            'FLOAT2':'vector','INT32_2D':'value','FLOAT_COLOR':'color','BYTE_COLOR':'color'}
    return {'activeIndex':ob.active_material_index,'slots':[[s.slot_index,s.link,identity(s.material)] for s in ob.material_slots],
            'data':[identity(m) for m in me.materials],'raw':[p.material_index for p in me.polygons],
            'attrs':{a.name:{'type':a.data_type,'domain':a.domain,'values':[val(getattr(x,fields[a.data_type])) for x in a.data]}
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

def inspect(names):
    return {'objects':{name:obj_state(bpy.data.objects[name]) for name in names},
            'materials':sorted([material_state(m) for m in bpy.data.materials],
                               key=lambda d:(d['identity'][0],d['identity'][1] or '',d['identity'][2]))}

def oracle(ob,name):
    same=[m for m in bpy.data.materials if m.name==name]
    assert len(same)==1
    m=same[0]
    assert not m.library and not m.override_library
    before=material_state(m)
    old_obj=obj_state(ob)
    idx=len(ob.material_slots)
    ob.data.materials.append(m)
    ob.active_material_index=idx
    after=material_state(m)
    before['users']+=1
    assert before==after
    expected=dict(old_obj)
    expected['activeIndex']=idx
    expected['slots']=old_obj['slots']+[[idx,'DATA',identity(m)]]
    expected['data']=old_obj['data']+[identity(m)]
    assert expected==obj_state(ob)
    return {'index':idx,'name':name,'material':after}

def matrix():
    exact=[m for m in bpy.data.materials if m.name==EXACT]
    assert len(exact)==1
    m=exact[0]
    old=material_state(m)
    a=oracle(bpy.data.objects[FIRST],EXACT)
    b=oracle(bpy.data.objects[TARGET],EXACT)
    c=oracle(bpy.data.objects[TARGET],EXACT)
    assert [a['index'],b['index'],c['index']]==[0,2,3]
    assert [a['material']['users'],b['material']['users'],c['material']['users']]==list(range(old['users']+1,old['users']+4))
    assert a['material']['animation'] and len(a['material']['nodes'])==3
    return {'exact':EXACT,'indices':[a['index'],b['index'],c['index']],
            'users':[old['users'],a['material']['users'],b['material']['users'],c['material']['users']],
            'ambiguity':sorted(identity(x) for x in bpy.data.materials if x.name==AMBIG and x.library),
            'rawFirst':obj_state(bpy.data.objects[FIRST])['raw']}

def emit(r):
    print('MAT09_NATIVE '+json.dumps(r,ensure_ascii=True,separators=(',',':'),allow_nan=False))

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='create-cap':
        create_cap(args[1],int(args[2]))
    elif args[0]=='inspect':
        emit(inspect(args[1:]))
    elif args[0]=='oracle':
        emit(oracle(bpy.data.objects[args[1]],args[2]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
