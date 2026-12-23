"""Independent native witness for editing one existing Principled swatch."""
import json
import math
from pathlib import Path
import sys

import bpy


TARGET = "Mat recolor one active DATA target"
PEER = "Mat recolor separate neighbor with another material"
FIRST = "Mat recolor single slot with implicit raw zero"
EMPTY_GEOMETRY = "Mat recolor selected material on empty mesh"
POINTS = "Mat recolor selected material on point-only mesh"
LINES = "Mat recolor selected material on line-only mesh"
SHARED_MAT = "Mat recolor one material used by different meshes"
SHARED_MAT_PEER = "Mat recolor other mesh using that same material"
DUP_SLOT = "Mat recolor same existing material twice in slots"
SHARED_MESH = "Mat recolor shared mesh but exactly one Material user"
SHARED_MESH_PEER = "Mat recolor other object using that same mesh"
OBJECT_LINK = "Mat recolor effective Object-only material"
FAKE = "Mat recolor fake user"
LINKED = "Mat recolor linked material ID"
OVERRIDDEN = "Mat recolor override material ID"
MISMATCH = "Mat recolor diffuse and base differ by one ULP"
NAN = "Mat recolor source stores NaN"
EXTRA = "Mat recolor extra disconnected shader node"
BASE_LINKED = "Mat recolor Base Color linked from RGB"
LINKED_ALPHA = "Mat recolor live Alpha linked from value"
DIFF_ALPHA = "Mat recolor nonopaque display or base alpha"
NODE_ALPHA = "Mat recolor nonopaque Principled alpha"
HIGH_COLOR = "Mat recolor source outside unit range"
NO_NODES = "Mat recolor non-node display material"
KEY_MAT = "Mat recolor material has real color animation"
DRIVER = "Mat recolor node tree has real driver"
DRIVER_CONSUMED = "Mat recolor material used by an external driver"
DRIVER_CONSUMER = "Mat recolor external driver consumer untouched"
HIDDEN = "Mat recolor hidden object"
HIDDEN_FACE = "Mat recolor hidden face"
LOCKED = "Mat recolor collection makes object unselectable"
MODIFIED = "Mat recolor original object has modifier"
KEYED = "Mat recolor original mesh has shape keys"
ANIMATED = "Mat recolor original object has transform animation"
NO_SLOT = "Mat recolor no active material slot"
EMPTY_SLOT = "Mat recolor active DATA slot has no material"
BAD_RAW = "Mat recolor out of range original raw face"
CONTROL = "Mat recolor original unrelated active Object"
MAT_NAME = "原生单独纯色 · 原名"
OLD = (.2,.4,.75)
UV = "Original active UV"
OTHER_UV = "Original render UV"
FOCUS = "Original other mesh attribute"


def model(name,x=0,num=4):
    me=bpy.data.meshes.new(name+' mesh')
    me.from_pydata([(i,y,0.) for i in range(num+1) for y in (0,1)],[],
                   [(i,i+2,i+3,i+1) for i in range(0,2*num,2)])
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x=x
    return ob


def pbr(m):
    return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')


def simple(name,rgb=OLD):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1.)
    pbr(m).inputs['Base Color'].default_value=(*rgb,1.)
    pbr(m).inputs['Alpha'].default_value=1.
    return m


def core(ob,mats,raw=None,*,active=0,rich=False):
    me=ob.data
    for m in mats:
        me.materials.append(m)
    if mats:
        ob.active_material_index=active
    if raw is not None:
        a=me.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for x,i in zip(a.data,raw):
            x.value=i
        assert [p.material_index for p in me.polygons]==raw
    if not rich:
        return ob
    for seq in (me.polygons,me.edges,me.vertices):
        for item in seq:
            item.select=False
    me.polygons[2].select=True
    me.polygons[2].use_smooth=True
    me.edges[2].use_seam=True
    me.edges[3].use_edge_sharp=True
    for j,name in enumerate((UV,OTHER_UV)):
        assert me.uv_layers.new(name=name,do_init=False).name==name
        for i,d in enumerate(me.attributes[name].data):
            d.vector=(i*.125-1+j*5,.25*i-2)
    me.uv_layers.active_index=0
    me.uv_layers[0].active_clone=True
    me.uv_layers[1].active_render=True
    flag=me.attributes.new('.pn.'+UV,'BOOLEAN','CORNER')
    flag.data[1].value=True
    flag.data[6].value=True
    me.attributes.new('.vs.'+OTHER_UV,'BOOLEAN','CORNER')
    a=me.attributes.new(FOCUS,'BOOLEAN','CORNER')
    a.data[6].value=True
    me.attributes.active=a
    group=ob.vertex_groups.new(name='Original weighted group')
    group.lock_weight=True
    group.add([0,2],.375,'REPLACE')
    return ob


def one(name,x=0,mat=None,raw=None):
    if mat is None:
        mat=simple(name+' material')
    return core(model(name,x),[mat],raw=raw)


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    path=str(Path(file).with_name('mat07-external.blend').resolve())
    external=simple('Original linked PBR')
    bpy.data.libraries.write(path,{external},path_remap='ABSOLUTE',compress=True)
    bpy.data.materials.remove(external,do_unlink=True)
    with bpy.data.libraries.load(path,link=True,relative=False) as (available,out):
        assert 'Original linked PBR' in available.materials
        out.materials=['Original linked PBR']
    external=out.materials[0]
    assert external.library
    one(LINKED,14,external)
    override=external.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    one(OVERRIDDEN,16,override)

    m=simple(MAT_NAME)
    m['fixture_identity']='Original same material ID'
    b=pbr(m)
    b.inputs['Roughness'].default_value=.6875
    b.inputs['Metallic'].default_value=.4375
    b.inputs['IOR'].default_value=1.25
    b.inputs['Coat Weight'].default_value=.125
    b.location.x=-333
    b.label='Native custom roughness/metallic label to retain'
    m.roughness=.8125
    m.metallic=.3125
    a=simple('Untouched first material',(.125,.25,.375))
    z=simple('Untouched last material',(.625,.375,.125))
    core(model(TARGET),[a,m,z],raw=[0,1,2,1],active=1,rich=True)
    core(model(PEER,2),[z,a],raw=[0,1,1,0],rich=True)
    core(model(FIRST,4),[simple('First existing real native swatch',(.125,.375,.625))],rich=True)
    assert m.users==1
    assert bpy.data.objects[FIRST].data.attributes.get('material_index') is None
    empty=bpy.data.objects.new(EMPTY_GEOMETRY,bpy.data.meshes.new(EMPTY_GEOMETRY+' mesh'))
    bpy.context.scene.collection.objects.link(empty)
    core(empty,[simple('Recolor existing empty mesh material')])
    core(model(POINTS,5,num=0),[simple('Recolor existing points material')])
    lines=bpy.data.objects.new(LINES,bpy.data.meshes.new(LINES+' mesh'))
    bpy.context.scene.collection.objects.link(lines)
    lines.data.from_pydata([(0,0,0),(1,0,0)],[(0,1)],[])
    lines.data.update()
    core(lines,[simple('Recolor existing line material')])
    sharedm=simple('Actual Material used by two independent Meshes')
    one(SHARED_MAT,6,sharedm)
    one(SHARED_MAT_PEER,8,sharedm)
    assert sharedm.users==2
    dup=simple('One Material ID appears in two slots')
    core(model(DUP_SLOT,10),[dup,dup],raw=[0,1,0,1])
    assert dup.users==2
    s=one(SHARED_MESH,12)
    other=bpy.data.objects.new(SHARED_MESH_PEER,s.data)
    bpy.context.scene.collection.objects.link(other)
    other.location.y=3
    assert s.data.users==2 and s.active_material.users==1
    obj=core(model(OBJECT_LINK,18),[None])
    obj.material_slots[0].link='OBJECT'
    obj.material_slots[0].material=simple('Effective Object same linear color')
    assert obj.material_slots[0].material is not None and obj.data.materials[0] is None
    fake=one(FAKE,20)
    fake.active_material.use_fake_user=True
    assert fake.active_material.users==2

    mism=one(MISMATCH,22).active_material
    # Float32 .2 plus one ULP, not an approximate mismatch.
    pbr(mism).inputs['Base Color'].default_value=(.20000001788139343,*OLD[1:],1.)
    assert abs(pbr(mism).inputs['Base Color'].default_value[0]-mism.diffuse_color[0]) < 2e-8
    assert pbr(mism).inputs['Base Color'].default_value[0] != mism.diffuse_color[0]
    malformed=one(NAN,24).active_material
    malformed.diffuse_color=(float('nan'),.4,.75,1)
    assert math.isnan(malformed.diffuse_color[0])
    unused=one(EXTRA,26).active_material
    unused.node_tree.nodes.new('ShaderNodeTexNoise')
    tex=one(BASE_LINKED,28).active_material
    rgb=tex.node_tree.nodes.new('ShaderNodeRGB')
    rgb.outputs[0].default_value=(*OLD,1.)
    tex.node_tree.links.new(rgb.outputs[0],pbr(tex).inputs['Base Color'])
    al=one(LINKED_ALPHA,30).active_material
    one_value=al.node_tree.nodes.new('ShaderNodeValue')
    one_value.outputs[0].default_value=1.
    al.node_tree.links.new(one_value.outputs[0],pbr(al).inputs['Alpha'])
    alpha=one(DIFF_ALPHA,32).active_material
    alpha.diffuse_color=(*OLD,.5)
    pbr(alpha).inputs['Base Color'].default_value=(*OLD,.5)
    pbr(one(NODE_ALPHA,34).active_material).inputs['Alpha'].default_value=.5
    high=one(HIGH_COLOR,36).active_material
    high.diffuse_color=(2.,.4,.75,1.)
    pbr(high).inputs['Base Color'].default_value=(2.,.4,.75,1.)
    assert high.diffuse_color[0]==2. and pbr(high).inputs['Base Color'].default_value[0]==2.
    pure=bpy.data.materials.new('Display only no nodes')
    pure.diffuse_color=(*OLD,1.)
    one(NO_NODES,38,pure)
    am=one(KEY_MAT,40).active_material
    am.keyframe_insert(data_path='diffuse_color',frame=1)
    assert am.animation_data and am.animation_data.action is not None
    dm=one(DRIVER,42).active_material
    f=pbr(dm).inputs['Roughness'].driver_add('default_value')
    f.driver.type='SUM'
    assert dm.node_tree.animation_data and len(dm.node_tree.animation_data.drivers)==1
    read_target=one(DRIVER_CONSUMED,43)
    read_material=read_target.active_material
    driver_consumer=one(DRIVER_CONSUMER,45).active_material
    read_driver=pbr(driver_consumer).inputs['Roughness'].driver_add('default_value').driver
    read_driver.type='SUM'
    var=read_driver.variables.new()
    var.type='SINGLE_PROP'
    var.targets[0].id_type='MATERIAL'
    var.targets[0].id=read_material
    var.targets[0].data_path='diffuse_color[0]'
    # A live dependency can be visible only through user_map, not Material.users.
    owners=bpy.data.user_map(subset={read_material}).get(read_material,set())
    assert read_target.data in owners and len(owners)>1,owners
    print('MAT07_EXTERNAL_OWNER',read_material.users,sorted((x.__class__.__name__,x.name) for x in owners))

    one(HIDDEN,44).hide_set(True)
    one(HIDDEN_FACE,46).data.polygons[3].hide=True
    locked=one(LOCKED,48)
    col=bpy.data.collections.new('Mat07 live collection selection lock')
    bpy.context.scene.collection.children.link(col)
    col.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    col.hide_select=True
    one(MODIFIED,50).modifiers.new('Existing Mirror','MIRROR')
    k=one(KEYED,52)
    k.shape_key_add(name='Basis')
    k.shape_key_add(name='Previously keyed object')
    one(ANIMATED,54).keyframe_insert(data_path='location',frame=1)
    model(NO_SLOT,56)
    core(model(EMPTY_SLOT,58),[None])
    one(BAD_RAW,60,raw=[0,0,1,0])
    ctrl=model(CONTROL,-4,num=1)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def clean(v):
    if isinstance(v,float) and not math.isfinite(v):
        return str(v)
    if isinstance(v,(bool,int,float,str)) or v is None:
        return v
    if isinstance(v,bpy.types.ID):
        return {"type":v.__class__.__name__,"name":v.name,"linked":bool(v.library)}
    if hasattr(v,'items'):
        return {k:clean(data) for k,data in v.items()}
    return [clean(c) for c in v]


def attrs(me):
    kinds={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector',
           'FLOAT2':'vector','INT32_2D':'value','FLOAT_COLOR':'color','BYTE_COLOR':'color'}
    return {a.name:{'type':a.data_type,'domain':a.domain,
                    'values':[clean(getattr(d,kinds[a.data_type])) for d in a.data]} for a in me.attributes}


def desc(m):
    if m is None:
        return None
    nodes=[]
    links=[]
    if m.node_tree:
        for n in m.node_tree.nodes:
            sockets={s.identifier:clean(s.default_value) for s in n.inputs if hasattr(s,'default_value')}
            nodes.append({'type':n.bl_idname,'name':n.name,'label':n.label,'location':list(n.location),
                          'inputs':sockets})
        links=sorted([e.from_node.name,e.from_socket.identifier,e.to_node.name,e.to_socket.identifier]
                     for e in m.node_tree.links)
    return {'name':m.name,'library':bool(m.library),'override':bool(m.override_library),
            'fake':bool(m.use_fake_user),'users':m.users,'useNodes':bool(m.use_nodes),
            'rgba':clean(m.diffuse_color),'metadata':clean(dict(m.items())),'roughness':m.roughness,'metallic':m.metallic,
            'animated':bool(m.animation_data),'nodesAnimated':bool(m.node_tree is not None and m.node_tree.animation_data),
            'nodes':nodes,'links':links}


def obj_state(ob):
    me=ob.data
    return {'activeIndex':ob.active_material_index,'activeName':ob.active_material.name if ob.active_material else None,
            'slots':[[s.slot_index,s.link,s.material.name if s.material else None] for s in ob.material_slots],
            'dataNames':[m.name if m is not None else None for m in me.materials],
            'raw':[p.material_index for p in me.polygons],
            'attributes':attrs(me),
            'attributeActive':me.attributes.active.name if me.attributes.active is not None else None,
            'uvRoles':[[l.name,l.active,l.active_render,l.active_clone] for l in me.uv_layers],
            'topology':{
                'faces':[[list(p.vertices),list(p.loop_indices),p.select,p.hide,p.use_smooth] for p in me.polygons],
                'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in me.edges],
                'points':[[list(v.co),v.select,v.hide,[[g.group,g.weight] for g in v.groups]] for v in me.vertices],
                'groups':[[g.name,g.lock_weight] for g in ob.vertex_groups],
            },
            'meshName':me.name,'meshUsers':me.users,'objLinked':bool(ob.library),'meshLinked':bool(me.library),
            'visible':bool(ob.visible_get()),'selectable':ob in bpy.context.selectable_objects,'ownLock':bool(ob.hide_select),
            'selected':ob.select_get(),'mode':ob.mode,'location':list(ob.location),
            'selectedTop':sorted(o.name for o in bpy.context.selected_objects),
            'activeTop':bpy.context.view_layer.objects.active.name,
            'selectionMode':list(bpy.context.scene.tool_settings.mesh_select_mode),
            'frame':bpy.context.scene.frame_current,
            }


def inspect(names):
    return {'objects':{name:obj_state(bpy.data.objects[name]) for name in names},
            'materials':sorted([desc(m) for m in bpy.data.materials],
                               key=lambda d:(d['name'],d['library'],d['override']))}


def direct(ob,rgb):
    """Modify native existing same ID, not a product helper and not a save."""
    m=ob.active_material
    idx=ob.active_material_index
    pointer=m.as_pointer()
    before=desc(m)
    expected_obj=obj_state(ob)
    registry=list(bpy.data.materials)
    base=pbr(m).inputs['Base Color']
    m.diffuse_color=(*rgb,1.)
    base.default_value=(*rgb,1.)
    assert m.as_pointer()==pointer and ob.data.materials[idx]==m
    assert list(bpy.data.materials)==registry and obj_state(ob)==expected_obj
    after=desc(m)
    expected=dict(before)
    expected['rgba']=after['rgba']
    for n in expected['nodes']:
        if n['type']=='ShaderNodeBsdfPrincipled':
            n['inputs']['Base Color']=after['rgba']
    assert expected==after
    return {'index':idx,'name':m.name,'rgba':after['rgba'],'material':after}


def matrix():
    ob=bpy.data.objects[TARGET]
    color=direct(ob,(.125,.75,.375))
    assert color['index']==1 and color['name']==MAT_NAME and color['rgba']==[.125,.75,.375,1.]
    p=next(n for n in color['material']['nodes'] if n['type']=='ShaderNodeBsdfPrincipled')
    assert p['inputs']['Roughness']==.6875 and p['inputs']['Metallic']==.4375 and p['inputs']['IOR']==1.25
    assert color['material']['metadata']=={'fixture_identity':'Original same material ID'}
    first=direct(bpy.data.objects[FIRST],(1,0,.125))
    assert first['index']==0 and first['rgba']==[1.,0.,.125,1.]
    for name in (EMPTY_GEOMETRY,POINTS,LINES):
        item=bpy.data.objects[name]
        assert not item.data.polygons
        assert direct(item,(.5,.25,.125))['rgba']==[.5,.25,.125,1.]
    m=bpy.data.objects[DRIVER_CONSUMED].active_material
    owners=bpy.data.user_map(subset={m}).get(m,set())
    return {'target':color,'first':first,'externalOwner':{'users':m.users,
            'owners':sorted((x.__class__.__name__,x.name) for x in owners)}}


def emit(r):
    print('MAT07_NATIVE '+json.dumps(r,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit(inspect(args[1:]))
    elif args[0]=='oracle':
        emit(direct(bpy.data.objects[args[1]],[float(c) for c in args[2:5]]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
