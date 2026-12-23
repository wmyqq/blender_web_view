"""Independent native material-creation witness, not the application implementation."""
import json
from pathlib import Path
import sys

import bpy


TARGET = "Mat create target with existing slots"
PEER = "Mat create neighboring independent mesh copy"
FIRST = "Mat create first binding on raw zero faces"
FIRST_EXPLICIT_ZERO = "Mat create first binding with existing explicit zero indices"
EMPTY_GEOMETRY = "Mat create completely empty mesh"
POINTS = "Mat create point-only mesh"
LINES = "Mat create line-only mesh"
LINKED_MAT = "Mat create existing linked material on local data"
FIRST_RAW_BAD = "Mat create no slots but nonzero raw face"
LOW_RAW = "Mat create existing slots but negative raw face"
HI_RAW = "Mat create existing slots but out of range raw face"
SHARED = "Mat create shared mesh"
SHARED_PEER = "Mat create second user of shared mesh"
LINKED = "Mat create linked noneditable object"
LINKED_MESH = "Mat create local object with linked data"
OVERRIDDEN = "Mat create library object override"
HIDDEN = "Mat create hidden object"
HIDDEN_FACE = "Mat create hidden face"
READONLY = "Mat create directly unselectable object"
LOCKED = "Mat create visible collection-lock"
MODIFIED = "Mat create existing modifier"
KEYED = "Mat create shape keys"
ANIMATED = "Mat create existing animation"
CAP = "Mat create 127 existing slots"
FULL = "Mat create 128 existing slots"
CONTROL = "Mat create original unrelated active object"
RED = "Original red with shader different than viewport"
BLUE = "Original blue"
GREEN = "Original green data below empty override"
EXTERNAL = "Exact imported linked material collision"
UNUSED = "Existing unused exact local material"
UNICODE = "净" * 21
FRESH = "首次绑定·低多边形"
CAP_NEW = "The one remaining named slot"
SPACED = "有意义  空格 · 原生 材质"
UV = "Original active UV"
UV_OTHER = "Preserve another render UV"
RAW = [0, 1, 2, 1]
COL = (.2, .4, .75)


def model(name, x=0, num=4):
    me=bpy.data.meshes.new(name+' mesh')
    me.from_pydata([(i,y,0.) for i in range(num+1) for y in (0,1)],[],
                   [(i,i+2,i+3,i+1) for i in range(0,2*num,2)])
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x=x
    return ob


def material(name,rgba,shader=None):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba
    if shader is not None:
        m.use_nodes=True
        node=m.node_tree.nodes.get('Principled BSDF')
        assert node is not None
        node.inputs['Base Color'].default_value=shader
    return m


def raw_values(me):
    return [p.material_index for p in me.polygons]


def uv_flag(me,key,truths):
    attr=me.attributes.new(key,'BOOLEAN','CORNER')
    assert attr.name==key
    for i in truths:
        attr.data[i].value=True


def init(ob,mats,raw=None,*,rich=False):
    me=ob.data
    for m in mats:
        me.materials.append(m)
    if len(mats)==3:
        ob.material_slots[1].link='OBJECT'
        ob.material_slots[1].material=None
        ob.active_material_index=1
    if raw is not None:
        # Native full signed storage, including out-of-scope archive witness.
        a=me.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for x,i in zip(a.data,raw):
            x.value=i
        assert raw_values(me)==raw
    if not rich:
        return ob
    for seq in (me.polygons,me.edges,me.vertices):
        for elem in seq:
            elem.select=False
    me.polygons[2].select=True
    me.polygons[2].use_smooth=True
    me.edges[2].use_seam=True
    me.edges[3].use_edge_sharp=True
    group=ob.vertex_groups.new(name='Imported original weights')
    group.add([0,3],.375,'REPLACE')
    group.lock_weight=True
    for i,name in enumerate((UV,UV_OTHER)):
        assert me.uv_layers.new(name=name,do_init=False).name==name
        for j,d in enumerate(me.attributes[name].data):
            d.vector=(j*.25-1+i*5,j*.125-2)
    me.uv_layers.active_index=0
    me.uv_layers[0].active_clone=True
    me.uv_layers[1].active_render=True
    uv_flag(me,'.pn.'+UV,[1,8])
    uv_flag(me,'.vs.'+UV,[2,6])
    uv_flag(me,'.es.'+UV,[5,9])
    uv_flag(me,'.vs.'+UV_OTHER,[])
    color=me.color_attributes.new(name='Native old color',type='FLOAT_COLOR',domain='POINT')
    color.data[0].color=(.125,.25,.5,1.0)
    me.color_attributes.active_color=color
    me.color_attributes.default_color_name=color.name
    focus=me.attributes.new('Generic original focus',type='BOOLEAN',domain='CORNER')
    focus.data[0].value=True
    me.attributes.active=focus
    return ob


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    external_path=str(Path(file).with_name('mat06-external.blend').resolve())
    x=material(EXTERNAL,(.5,.125,.75,1))
    linked_ob=init(model(LINKED,20,num=2),[x,None],raw=[0,1])
    linked_data=linked_ob.data
    bpy.data.libraries.write(external_path,{linked_ob},path_remap='ABSOLUTE',compress=True)
    bpy.data.objects.remove(linked_ob,do_unlink=True)
    bpy.data.meshes.remove(linked_data,do_unlink=True)
    bpy.data.materials.remove(x,do_unlink=True)
    with bpy.data.libraries.load(external_path,link=True,relative=False) as (available,received):
        assert LINKED in available.objects
        received.objects=[LINKED]
    linked_ob=received.objects[0]
    bpy.context.scene.collection.objects.link(linked_ob)
    assert linked_ob.library and linked_ob.data.library and not linked_ob.is_editable
    # Locally writable pointer work in MAT02 isn't enough: MAT06 would modify this data.
    local_with_linked_data=bpy.data.objects.new(LINKED_MESH,linked_ob.data)
    bpy.context.scene.collection.objects.link(local_with_linked_data)
    local_with_linked_data.location.x=22
    assert local_with_linked_data.is_editable and not local_with_linked_data.data.is_editable
    override=linked_ob.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=OVERRIDDEN
    bpy.context.scene.collection.objects.link(override)
    override.location.x=24

    red=material(RED,(.5,.125,.25,1),shader=(1,0,1,1))
    green=material(GREEN,(.125,.625,.25,1))
    blue=material(BLUE,(.25,.5,.625,1))
    material(UNUSED,(.25,.125,.375,1)).use_fake_user=True
    mats=[red,green,blue]
    target=init(model(TARGET),mats,raw=RAW,rich=True)
    assert target.active_material_index==1 and target.active_material is None
    assert target.data.materials[1] is green or target.data.materials[1]==green
    copy=target.copy()
    copy.name=PEER
    copy.data=target.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    copy.location.y=3
    assert target.data!=copy.data and target.data.users==copy.data.users==1
    first=init(model(FIRST,4),[],rich=True)
    assert raw_values(first.data)==[0,0,0,0] and "material_index" not in first.data.attributes
    empty_geometry=bpy.data.objects.new(EMPTY_GEOMETRY,bpy.data.meshes.new(EMPTY_GEOMETRY+' mesh'))
    bpy.context.scene.collection.objects.link(empty_geometry)
    empty_geometry.location.x=5
    model(POINTS,7,num=0)
    lines=bpy.data.objects.new(LINES,bpy.data.meshes.new(LINES+' mesh'))
    bpy.context.scene.collection.objects.link(lines)
    lines.data.from_pydata([(0,0,0),(1,0,0)],[(0,1)],[])
    lines.data.update()
    lines.location.x=9
    init(model(LINKED_MAT,11,num=2),[red,linked_ob.material_slots[0].material],raw=[1,0])
    zero=init(model(FIRST_EXPLICIT_ZERO,5.5),[],raw=[0,0,0,0],rich=True)
    assert zero.data.attributes.get("material_index") is not None
    init(model(FIRST_RAW_BAD,6),[],raw=[0,0,1,0])
    init(model(LOW_RAW,8),mats,raw=[0,-7,2,1])
    init(model(HI_RAW,10),mats,raw=[0,3,2,1])
    shared=init(model(SHARED,12),mats,raw=RAW,rich=True)
    sc=shared.copy()
    sc.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(sc)
    sc.location.y=3
    assert shared.data.users==2
    init(model(HIDDEN,26),mats,raw=RAW).hide_set(True)
    init(model(HIDDEN_FACE,27),mats,raw=RAW).data.polygons[1].hide=True
    init(model(READONLY,29),mats,raw=RAW).hide_select=True
    locked=init(model(LOCKED,30),mats,raw=RAW)
    col=bpy.data.collections.new('Mat06 collection hidden-selection lock')
    bpy.context.scene.collection.children.link(col)
    col.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    col.hide_select=True
    init(model(MODIFIED,32),mats,raw=RAW).modifiers.new('Existing Mirror','MIRROR')
    keyed=init(model(KEYED,34),mats,raw=RAW)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Shape')
    anim=init(model(ANIMATED,36),mats,raw=RAW)
    anim.keyframe_insert(data_path='location',frame=1)
    cap=init(model(CAP,38,num=2),[red]*127,raw=[0,126])
    full=init(model(FULL,40,num=2),[blue]*128,raw=[0,127])
    assert len(cap.material_slots)==127 and len(full.material_slots)==128
    control=model(CONTROL,-4,num=1)
    control.select_set(True)
    bpy.context.view_layer.objects.active=control
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def desc(m):
    if m is None:
        return None
    nodes=[]
    links=[]
    base=None
    alpha=None
    metallic=None
    if m.node_tree:
        for node in m.node_tree.nodes:
            nodes.append(node.bl_idname)
            if node.bl_idname=='ShaderNodeBsdfPrincipled':
                base=list(node.inputs['Base Color'].default_value)
                alpha=node.inputs['Alpha'].default_value
                metallic=node.inputs['Metallic'].default_value
        links=sorted([link.from_node.bl_idname,link.from_socket.identifier,
                      link.to_node.bl_idname,link.to_socket.identifier] for link in m.node_tree.links)
    return {'name':m.name,'linked':bool(m.library),'override':bool(m.override_library),'useNodes':bool(m.use_nodes),
            'rgba':list(m.diffuse_color),'base':base,'alpha':alpha,'metallic':metallic,
            'nodes':sorted(nodes),'links':links,'fakeUser':bool(m.use_fake_user)}


def attrs(me):
    fields={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector',
            'FLOAT2':'vector','INT32_2D':'value','FLOAT_COLOR':'color','BYTE_COLOR':'color'}
    result={}
    for a in me.attributes:
        val=[getattr(item,fields[a.data_type]) for item in a.data]
        result[a.name]={'type':a.data_type,'domain':a.domain,
                        'values':[v if isinstance(v,(bool,int,float,str)) else list(v) for v in val]}
    return result


def inspect(ob):
    me=ob.data
    return {'activeIndex':ob.active_material_index,'activeMat':desc(ob.active_material),
            'slots':[[s.slot_index,s.link,desc(s.material)] for s in ob.material_slots],
            'data':[desc(m) for m in me.materials], 'raw':raw_values(me),
            'attributes':attrs(me),
            'attributeActive':me.attributes.active.name if me.attributes.active is not None else None,
            'uvRoles':[[l.name,l.active,l.active_render,l.active_clone] for l in me.uv_layers],
            'colors':[me.color_attributes.active_color.name if me.color_attributes.active_color else None,
                      me.color_attributes.default_color_name,me.color_attributes.render_color_index],
            'geometry':{
                'faces':[[list(p.vertices),list(p.loop_indices),p.select,p.hide,p.use_smooth] for p in me.polygons],
                'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in me.edges],
                'vertices':[[list(v.co),v.select,v.hide, [[g.group,g.weight] for g in v.groups]] for v in me.vertices],
                'groups':[[g.name,g.lock_weight] for g in ob.vertex_groups],
            },
            'meshName':me.name,'meshUsers':me.users,'meshLinked':bool(me.library),
            'linked':bool(ob.library),'override':bool(ob.override_library),
            'visible':bool(ob.visible_get()),'selectable':ob in bpy.context.selectable_objects,'ownLock':bool(ob.hide_select),
            'selected':ob.select_get(),'mode':ob.mode,'location':list(ob.location),
            'selectedTop':sorted(o.name for o in bpy.context.selected_objects),
            'activeTop':bpy.context.view_layer.objects.active.name,
            'selectionMode':list(bpy.context.scene.tool_settings.mesh_select_mode),
            'frame':bpy.context.scene.frame_current,
            }


def inspect_scene(names):
    materials=[desc(m) for m in bpy.data.materials]
    materials.sort(key=lambda m:(m['name'],m['linked'],m['override']))
    return {'objects':{n:inspect(bpy.data.objects[n]) for n in names},'materials':materials}


def native_create(ob,name,rgb):
    """Direct native RNA witness; requires no product module, operators or saves."""
    before=inspect(ob)
    m=bpy.data.materials.new(name)
    assert m.name==name
    m.use_nodes=True
    m.diffuse_color=(*rgb,1.)
    node=next(n for n in m.node_tree.nodes if n.bl_idname=='ShaderNodeBsdfPrincipled')
    node.inputs['Base Color'].default_value=(*rgb,1.)
    node.inputs['Alpha'].default_value=1.
    new_index=len(ob.data.materials)
    ob.data.materials.append(m)
    ob.active_material_index=new_index
    d=desc(m)
    after=inspect(ob)
    expected=dict(before)
    expected['activeIndex']=new_index
    expected['activeMat']=d
    expected['slots']=before['slots']+[[new_index,'DATA',d]]
    expected['data']=before['data']+[d]
    assert after==expected
    assert d['rgba']==d['base'] and d['alpha']==1 and d['metallic']==0 and d['links']==[
        ['ShaderNodeBsdfPrincipled','BSDF','ShaderNodeOutputMaterial','Surface']]
    return {'material':d,'index':new_index,'raw':after['raw']}


def matrix():
    ob=bpy.data.objects[TARGET]
    peer=bpy.data.objects[PEER]
    old_peer=inspect(peer)
    result=native_create(ob,UNICODE,COL)
    assert result['index']==3 and result['raw']==RAW and len(result['material']['name'].encode('utf8'))==63
    assert inspect(peer)==old_peer
    b=native_create(bpy.data.objects[FIRST],FRESH,(1,0,.03125))
    assert b['index']==0 and b['raw']==[0]*4
    explicit_zero=native_create(bpy.data.objects[FIRST_EXPLICIT_ZERO],"First binding with existing index layer",(.5,.375,.25))
    assert explicit_zero["index"]==0 and explicit_zero["raw"]==[0]*4
    cap=native_create(bpy.data.objects[CAP],CAP_NEW,(0,0,1))
    assert cap['index']==127
    for o,n in ((EMPTY_GEOMETRY,'Empty result'),(POINTS,'Points result'),(LINES,'Wire result')):
        rawless=native_create(bpy.data.objects[o],n,(.125,.25,.375))
        assert rawless['index']==0 and rawless['raw']==[]
    spaced=native_create(bpy.data.objects[LINKED_MAT],SPACED,(0,1,.5))
    assert spaced['material']['name']==SPACED and spaced['index']==2 and spaced['raw']==[1,0]
    same=bpy.data.materials.new(UNICODE)
    same_linked_name=bpy.data.materials.new(EXTERNAL)
    return {'existing':result,'first':b,'explicitZero':explicit_zero,'cap':cap,'spaced':spaced,'duplicateWouldAutoRename':same.name,
            'duplicateNativeByteLength':len(same.name.encode('utf8')),
            'exactLinkedDuplicateWouldProduce':same_linked_name.name,
            'nativeSeesLinkedExact':bpy.data.materials[(EXTERNAL,str(Path(bpy.data.filepath).with_name('mat06-external.blend')))].name}


def emit(result):
    print('MAT06_NATIVE '+json.dumps(result,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit(inspect_scene(args[1:]))
    elif args[0]=='oracle':
        emit(native_create(bpy.data.objects[args[1]],args[2],[float(x) for x in args[3:6]]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
