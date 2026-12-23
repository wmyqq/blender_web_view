"""Independent native material rename and global name-reference witnesses."""
import json
import math
from pathlib import Path
import sys

import bpy

TARGET="MAT11 original exclusive Material target"
PEER="MAT11 unchanged peer mesh"
CONTROL="MAT11 originally active third object"
RECIPIENT="MAT11 catalogue recipient independent mesh"
OLD=" 旧美术 e\u0301 原名 🌿 "
UNICODE="青"*21
COLLIDE_U="昊"*21
COMPOSED="Café"
DECOMPOSED="Cafe\u0301"
LINKED_NAME="MAT11 exact linked name already exists"
APPEND_NAME="MAT11 appended weak original material"
OVERRIDE_NAME="MAT11 library override Material"
LOCAL_NAME="MAT11 unused local existing material"
SHARED="MAT11 Material used by independent mesh"
SHARED_PEER="MAT11 additional owner of shared Material"
SHARED_DATA="MAT11 shared mesh with single Material user"
SHARED_DATA_PEER="MAT11 additional shared Mesh object"
DUP="MAT11 same ID repeated in two DATA slots"
FAKE="MAT11 preexisting fake user"
LINKED="MAT11 target actual linked Material ID"
OVERRIDDEN="MAT11 target actual library override Material"
APPENDED="MAT11 target local material with weak append origin"
ASSET="MAT11 target actual asset marker"
OBJECT_LINK="MAT11 target active Object-only material"
EMPTY_SLOT="MAT11 target active empty slot"
NO_SLOTS="MAT11 target no slot"
DOT_NAME="MAT11 target native dot-prefixed Material"
COLOR_MISMATCH="MAT11 display and Principled differ"
EXTRA_NODE="MAT11 additional disconnected shader node"
HIDDEN="MAT11 hidden original object"
HIDDEN_FACE="MAT11 hidden original face"
LOCKED="MAT11 visible but selectable collection false"
MODIFIED="MAT11 original existing modifier"
KEYED="MAT11 original existing shape keys"
UV="Authoritative native active UV"

def model(name,x=0,n=4):
    me=bpy.data.meshes.new(name+' mesh')
    me.from_pydata([(i,y,0.) for i in range(n+1) for y in (0,1)],[],
                   [(i,i+2,i+3,i+1) for i in range(0,n*2,2)])
    me.update()
    o=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(o)
    o.location.x=x
    return o

def simple(name,rgb=(.125,.25,.5),*,fake=False):
    m=bpy.data.materials.new(name)
    assert m.name==name
    m.use_nodes=True
    m.use_fake_user=fake
    m.diffuse_color=(*rgb,1.)
    pbr(m).inputs['Base Color'].default_value=(*rgb,1.)
    return m

def pbr(m):
    return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')

def setup(o,mats,raw=None,*,index=0,rich=False):
    me=o.data
    for m in mats:
        me.materials.append(m)
    if mats:
        o.active_material_index=index
    if raw is not None:
        a=me.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for item,i in zip(a.data,raw):
            item.value=i
    if rich:
        for seq in (me.vertices,me.edges,me.polygons):
            for elem in seq:elem.select=False
        me.polygons[2].select=True
        me.polygons[2].use_smooth=True
        me.edges[2].use_seam=True
        me.edges[3].use_edge_sharp=True
        for idx,n in enumerate((UV,'On-disk secondary render UV')):
            me.uv_layers.new(name=n,do_init=False)
            for i,item in enumerate(me.attributes[n].data):
                item.vector=(i*.125-1+idx*5,i*.25-2)
        me.uv_layers.active_index=0
        me.uv_layers[0].active_clone=True
        me.uv_layers[1].active_render=True
        me.attributes.new('.pn.'+UV,'BOOLEAN','CORNER').data[3].value=True
        me.attributes.new('.vs.On-disk secondary render UV','BOOLEAN','CORNER')
        a=me.attributes.new('Persistent generic attribute focus','BOOLEAN','CORNER')
        a.data[7].value=True
        me.attributes.active=a
        group=o.vertex_groups.new(name='Original source group')
        group.add([0,2],.375,'REPLACE')
        group.lock_weight=True
    return o

def one(name,x=0,m=None):
    if m is None:
        m=simple(name+' material')
    return setup(model(name,x),[m])

def external(file):
    path=str(Path(file).with_name('mat11-external.blend').resolve())
    l=simple(LINKED_NAME)
    weak=simple(APPEND_NAME)
    bpy.data.libraries.write(path,{l,weak},path_remap='ABSOLUTE',compress=True)
    bpy.data.materials.remove(l,do_unlink=True)
    bpy.data.materials.remove(weak,do_unlink=True)
    with bpy.data.libraries.load(path,link=True,relative=False) as (available,items):
        assert LINKED_NAME in available.materials
        items.materials=[LINKED_NAME]
    m=items.materials[0]
    assert m.library
    ov=m.override_create(remap_local_usages=False)
    assert ov is not None and ov.override_library
    ov.name=OVERRIDE_NAME
    directory=path+'/Material/'
    assert bpy.ops.wm.append(filepath=directory+APPEND_NAME,filename=APPEND_NAME,directory=directory,
                              do_reuse_local_id=True)=={'FINISHED'}
    w=bpy.data.materials.get(APPEND_NAME)
    assert w is not None and not w.library and w.library_weak_reference is not None
    return m,ov,w

def create_main(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    linked,over,weak=external(file)
    one(LINKED,14,linked)
    one(OVERRIDDEN,16,over)
    one(APPENDED,18,weak)
    local=simple(LOCAL_NAME,fake=True)
    assert local.users==1
    simple(COLLIDE_U,fake=True)
    simple(COMPOSED,fake=True)
    simple('Tone',fake=True)
    blue=simple('MAT11 unchanged left Material',(.125,.375,.625))
    red=simple('MAT11 unchanged right Material',(.625,.25,.125))
    m=simple(OLD,(.2,.4,.75))
    m['Original identity witness']='Native material identity, not a replacement'
    b=pbr(m)
    b.inputs['Roughness'].default_value=.625
    b.inputs['Metallic'].default_value=.4375
    b.inputs['IOR'].default_value=1.25
    b.label='Native unmodified node label'
    b.location.x=-327
    m.roughness=.75
    m.metallic=.3125
    setup(model(TARGET),[blue,m,red],raw=[0,1,2,1],index=1,rich=True)
    setup(model(PEER,-4),[red,blue],raw=[1,0,0,1],rich=True)
    setup(model(RECIPIENT,-2),[],rich=True)
    shared=simple('MAT11 genuinely shared Material')
    one(SHARED,6,shared)
    one(SHARED_PEER,8,shared)
    assert shared.users==2
    data=one(SHARED_DATA,10)
    peer=bpy.data.objects.new(SHARED_DATA_PEER,data.data)
    bpy.context.scene.collection.objects.link(peer)
    peer.location.y=3
    assert data.data.users==2 and data.active_material.users==1
    multi=simple('MAT11 genuinely repeated exact ID')
    setup(model(DUP,12),[multi,multi],raw=[0,1,0,1])
    fk=one(FAKE,20).active_material
    fk.use_fake_user=True
    assert fk.users==2
    asset=one(ASSET,22).active_material
    asset.asset_mark()
    assert asset.asset_data is not None
    link=setup(model(OBJECT_LINK,24),[None])
    link.material_slots[0].link='OBJECT'
    link.material_slots[0].material=simple('MAT11 visible only on Object')
    setup(model(EMPTY_SLOT,26),[None])
    model(NO_SLOTS,28)
    one(DOT_NAME,30,simple('.Native hidden original'))
    mismatch=one(COLOR_MISMATCH,32).active_material
    pbr(mismatch).inputs['Base Color'].default_value=(.25,.25,.5,1.)
    extra=one(EXTRA_NODE,34).active_material
    extra.node_tree.nodes.new('ShaderNodeRGB')
    one(HIDDEN,36).hide_set(True)
    one(HIDDEN_FACE,38).data.polygons[2].hide=True
    lk=one(LOCKED,40)
    col=bpy.data.collections.new('MAT11 shown collection forbids select')
    bpy.context.scene.collection.children.link(col)
    col.objects.link(lk)
    bpy.context.scene.collection.objects.unlink(lk)
    col.hide_select=True
    one(MODIFIED,42).modifiers.new('Existing Mirror','MIRROR')
    ko=one(KEYED,44)
    ko.shape_key_add(name='Basis')
    ko.shape_key_add(name='Other')
    ctl=model(CONTROL,-8,n=1)
    ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert not bpy.data.texts and not bpy.data.actions
    assert lk.visible_get() and not lk.hide_select and lk not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)

def create_variant(file,mode):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    m=simple(OLD)
    o=one(TARGET,m=m)
    ctrl=model(CONTROL,-4,n=1)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    if mode=='text':
        text=bpy.data.texts.new('Only opaque name-link evidence')
        text.write(f'bpy.data.materials[{OLD!r}]\n')
        text.use_fake_user=True
        assert len(bpy.data.texts)==1 and not bpy.data.actions
    elif mode=='action':
        action=bpy.data.actions.new('Originally unbound unrelated Action')
        action.use_fake_user=True
        assert len(bpy.data.actions)==1 and not bpy.data.texts
    elif mode=='driver':
        outside=bpy.data.objects.new('Original external driver consumer',None)
        bpy.context.scene.collection.objects.link(outside)
        curve=outside.driver_add('location',0)
        curve.driver.type='SUM'
        v=curve.driver.variables.new()
        v.type='SINGLE_PROP'
        v.targets[0].id_type='OBJECT'
        v.targets[0].id=o
        v.targets[0].data_path=f'data.materials["{OLD}"].diffuse_color[0]'
        assert abs(o.path_resolve(v.targets[0].data_path)-m.diffuse_color[0])<1e-8
        assert m.users==1 and bpy.data.user_map(subset={m})[m]=={o.data} and not bpy.data.actions and not bpy.data.texts
    elif mode=='script':
        group=bpy.data.node_groups.new('Opaque isolated OSL Script node','ShaderNodeTree')
        group.use_fake_user=True
        group.nodes.new('ShaderNodeScript')
        assert not bpy.data.texts and not bpy.data.actions
    elif mode=='id-cap':
        for i in range(4097):
            me=bpy.data.meshes.new(f'Independent named Mesh ID {i:04d}')
            me.use_fake_user=True
    elif mode=='node-cap':
        # Native node-name allocation becomes expensive with thousands of nodes in one group.
        # Bounded groups still exercise the real *cumulative* 4096-node guard.
        for i in range(17):
            group=bpy.data.node_groups.new(f'Other project shader group {i:02d}','ShaderNodeTree')
            group.use_fake_user=True
            for _ in range(241):
                group.nodes.new('ShaderNodeValue')
    else:
        raise ValueError(mode)
    bpy.context.scene.frame_end=8
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)

def val(v):
    if isinstance(v,float) and not math.isfinite(v):
        return str(v)
    if isinstance(v,bpy.types.ID):
        return [v.__class__.__name__,v.name,bool(v.library)]
    if isinstance(v,(bool,int,float,str)) or v is None:
        return v
    if hasattr(v,'items'):
        return {k:val(x) for k,x in v.items()}
    return [val(x) for x in v]

def key(m):
    return None if m is None else [m.name,Path(m.library.filepath).name if m.library else None,bool(m.override_library)]

def material(m):
    t=m.node_tree
    return {'id':key(m),'users':m.users,'asset':bool(m.asset_data),'weak':bool(m.library_weak_reference),
            'useNodes':bool(m.use_nodes),'fake':bool(m.use_fake_user),'rgba':val(m.diffuse_color),
            'roughness':m.roughness,'metallic':m.metallic,'treeName':t.name if t else None,'props':val(dict(m.items())),
            'nodes':[[n.name,n.bl_idname,n.label,list(n.location),
                      {s.identifier:val(s.default_value) for s in n.inputs if hasattr(s,'default_value')}]
                     for n in (t.nodes if t else ())],
            'links':sorted([l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]
                           for l in (t.links if t else ()))}

def signature(o):
    m=o.data
    fs={'BOOLEAN':'value','INT':'value','INT8':'value','FLOAT':'value','FLOAT2':'vector','FLOAT_VECTOR':'vector','INT32_2D':'value'}
    return {'activeIndex':o.active_material_index,
            'slots':[[s.slot_index,s.link,key(s.material)] for s in o.material_slots],
            'data':[key(a) for a in m.materials],'raw':[p.material_index for p in m.polygons],
            'attrs':{a.name:{'type':a.data_type,'domain':a.domain,'values':[val(getattr(x,fs[a.data_type])) for x in a.data]}
                     for a in m.attributes},
            'attrActive':m.attributes.active.name if m.attributes.active is not None else None,
            'uvLayers':[[u.name,u.active,u.active_render,u.active_clone] for u in m.uv_layers],
            'faces':[[list(p.vertices),list(p.loop_indices),p.select,p.hide,p.use_smooth] for p in m.polygons],
            'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in m.edges],
            'points':[[list(v.co),v.select,v.hide,[[g.group,g.weight] for g in v.groups]] for v in m.vertices],
            'groups':[[g.name,g.lock_weight] for g in o.vertex_groups],
            'meshName':m.name,'meshUsers':m.users,
            'visible':bool(o.visible_get()),'selectable':o in bpy.context.selectable_objects,
            'activeTop':bpy.context.view_layer.objects.active.name,
            'selectedTop':sorted(x.name for x in bpy.context.selected_objects),
            'selectionMode':list(bpy.context.scene.tool_settings.mesh_select_mode)}

def project(names):
    return {'objects':{n:signature(bpy.data.objects[n]) for n in names},
            'materials':sorted([material(m) for m in bpy.data.materials],key=lambda d:(d['id'][0],d['id'][1] or '',d['id'][2]))}

def oracle(o,new):
    m=o.active_material
    previous=material(m)
    old=m.name
    pointer=m.as_pointer()
    t=m.node_tree
    i=o.active_material_index
    m.name=new
    assert m.name==new and m.as_pointer()==pointer and m.node_tree==t
    after=material(m)
    previous['id'][0]=new
    assert after==previous
    assert o.data.materials[i]==m and o.material_slots[i].material==m
    return {'index':i,'fromName':old,'newName':new,'material':after}

def matrix():
    o=bpy.data.objects[TARGET]
    rows=[oracle(o,n) for n in (UNICODE,DECOMPOSED,'tone')]
    assert [r['fromName'] for r in rows]==[OLD,UNICODE,DECOMPOSED]
    assert len(rows[0]['newName'].encode('utf8'))==63
    collision=bpy.data.materials.get(COLLIDE_U)
    o.active_material.name=COLLIDE_U
    result=o.active_material.name
    assert result!=COLLIDE_U and collision.name==COLLIDE_U
    return {'renames':[{'fromName':r['fromName'],'newName':r['newName'],'index':r['index']} for r in rows],
            'nativeCollisionName':result,'nativeCollisionByteLength':len(result.encode('utf8')),
            'weakPersistent':bpy.data.objects[APPENDED].active_material.library_weak_reference is not None}

def emit(r):
    print('MAT11_NATIVE '+json.dumps(r,ensure_ascii=True,separators=(',',':'),allow_nan=False))

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create_main(args[1])
    elif args[0]=='create-variant':
        create_variant(args[1],args[2])
    elif args[0]=='inspect':
        emit(project(args[1:]))
    elif args[0]=='oracle':
        emit(oracle(bpy.data.objects[args[1]],args[2]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
