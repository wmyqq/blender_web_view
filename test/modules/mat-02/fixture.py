"""Independent native oracle for activating an existing Blender material slot."""
import json
from pathlib import Path
import sys

import bpy


TARGET = "Mat activate shared mesh original target"
PEER = "Mat activate other object using same mesh"
CONTROL = "Mat activate originally selected third object"
EMPTY = "Mat activate no slots"
HIDDEN = "Mat activate hidden object"
READONLY = "Mat activate directly unselectable object"
LOCKED = "Mat activate visible collection-lock"
LINKED = "Mat activate actual library object"
LINKED_MESH = "Mat activate local object with linked DATA"
LINKED_MAT = "Mat activate local object using linked material"
OVERRIDDEN = "Mat activate library object override"
CAP = "Mat activate 128 existing slots"
TOO_MANY = "Mat activate 129 existing slots"
MODIFIED = "Mat activate with existing mirror"
ANIMATED = "Mat activate with independent location animation"
RED = " 槽位原材质 · 红 "
BLUE = "槽位本地覆盖 · 蓝"
GREEN = "覆盖为 None 时底层保留"
EXTERNAL = "Linked material valid reference"
UV = "UV active original"


def mat(name, rgba, *, nodes=False):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba
    if nodes:
        m.use_nodes=True
        m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(1,0,1,1)
    return m


def object_with_faces(name, x=0, count=4):
    me=bpy.data.meshes.new(name+' mesh')
    v=[(2*i+dx,dy,0) for i in range(count) for dx,dy in [(0,0),(1,0),(1,1),(0,1)]]
    faces=[tuple(range(i*4,i*4+4)) for i in range(count)]
    me.from_pydata(v,[],faces)
    me.update()
    o=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(o)
    o.location.x=x
    return o


def slot_names(seq):
    return [m.name if m is not None else None for m in seq]


def simple(name, x, red, blue):
    o=object_with_faces(name,x,2)
    o.data.materials.append(red)
    o.data.materials.append(blue)
    o.active_material_index=0
    o.data.polygons[1].material_index=1
    return o


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    libpath=str(Path(file).with_name("mat02-external.blend").resolve())
    libmat=mat(EXTERNAL,(.375,.5,.75,.625))
    temp=object_with_faces(LINKED,32,2)
    temp.data.materials.append(libmat)
    temp.data.materials.append(None)
    tempmesh=temp.data
    bpy.data.libraries.write(libpath,{temp},path_remap='ABSOLUTE',compress=True)
    bpy.data.objects.remove(temp,do_unlink=True)
    bpy.data.meshes.remove(tempmesh,do_unlink=True)
    bpy.data.materials.remove(libmat,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,data):
        assert LINKED in available.objects
        data.objects=[LINKED]
    linked=data.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    assert linked.library is not None and linked.data.library is not None and not linked.is_editable
    localmeshobj=bpy.data.objects.new(LINKED_MESH,linked.data)
    bpy.context.scene.collection.objects.link(localmeshobj)
    localmeshobj.location.x=34
    assert localmeshobj.is_editable and not localmeshobj.data.is_editable
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library is not None
    override.name=OVERRIDDEN
    bpy.context.scene.collection.objects.link(override)
    override.location.x=36
    ext=linked.material_slots[0].material
    assert ext and ext.library is not None

    red=mat(RED,(.125,.25,.375,.5),nodes=True)
    blue=mat(BLUE,(.25,.5,.625,1.125))
    green=mat(GREEN,(.125,.625,.25,1))
    target=object_with_faces(TARGET)
    me=target.data
    for m in [red,red,None,green,blue]:
        me.materials.append(m)
    target.material_slots[1].link='OBJECT'
    target.material_slots[1].material=blue
    target.material_slots[3].link='OBJECT'
    target.material_slots[3].material=None
    target.active_material_index=1
    for kind in (me.polygons,me.edges,me.vertices):
        for element in kind:
            element.select=False
    for p,i in zip(me.polygons,[0,1,4,32767]):
        p.material_index=i
    me.polygons[1].hide=True
    me.polygons[0].select=True
    me.polygons[2].select=True
    me.edges[0].select=True
    me.vertices[0].select=True
    me.edges[0].use_seam=True
    me.edges[1].use_edge_sharp=True
    me.polygons[2].use_smooth=True
    for idx,name in enumerate((UV,"Inactive UV")):
        assert me.uv_layers.new(name=name,do_init=False).name==name
        for i, item in enumerate(me.attributes[name].data):
            item.vector=(i*.125-1+idx*5, .25*i-2)
    me.uv_layers.active_index=0
    me.uv_layers[1].active_render=True
    me.uv_layers[0].active_clone=True
    pin=me.attributes.new('.pn.'+UV,'BOOLEAN','CORNER')
    pin.data[0].value=True
    attribute=me.attributes.new('Mat original face metadata','INT','FACE')
    attribute.data[3].value=17
    me.attributes.active=attribute

    peer=bpy.data.objects.new(PEER,me)
    bpy.context.scene.collection.objects.link(peer)
    peer.location.y=4
    peer.active_material_index=4
    peer.material_slots[1].link='OBJECT'
    peer.material_slots[1].material=green
    assert peer.data==target.data and me.users==2
    assert slot_names(me.materials)==[RED,RED,None,GREEN,BLUE]
    assert slot_names(s.material for s in target.material_slots)==[RED,BLUE,None,None,BLUE]
    assert slot_names(s.material for s in peer.material_slots)==[RED,GREEN,None,GREEN,BLUE]
    assert target.active_material_index==1 and peer.active_material_index==4

    object_with_faces(EMPTY,4,2).data.polygons[1].material_index=32767
    hidden=simple(HIDDEN,8,red,blue)
    hidden.hide_set(True)
    simple(READONLY,12,red,blue).hide_select=True
    locked=simple(LOCKED,16,red,blue)
    collection=bpy.data.collections.new('Mat hidden select despite visible mesh')
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select=True
    modified=simple(MODIFIED,20,red,blue)
    modified.modifiers.new('Existing unrelated mirror','MIRROR')
    animated=simple(ANIMATED,24,red,blue)
    animated.keyframe_insert(data_path='location',frame=1)
    animated.location.x+=3.5
    animated.keyframe_insert(data_path='location',frame=8)
    bpy.context.scene.frame_set(1)
    extmat=simple(LINKED_MAT,28,red,ext)
    assert extmat.library is None and extmat.data.library is None and extmat.material_slots[1].material.library
    cap=object_with_faces(CAP,40,2)
    excess=object_with_faces(TOO_MANY,44,2)
    for i in range(128):
        m=None if i==127 else red
        cap.data.materials.append(m)
        excess.data.materials.append(m)
    excess.data.materials.append(blue)
    cap.active_material_index=0
    excess.active_material_index=128
    cap.data.polygons[1].material_index=127
    excess.data.polygons[1].material_index=128
    ctrl=object_with_faces(CONTROL,-4,1)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def describe(m):
    if m is None:
        return None
    shader=None
    if m.node_tree is not None:
        bsdf=m.node_tree.nodes.get('Principled BSDF')
        shader=list(bsdf.inputs['Base Color'].default_value) if bsdf is not None else None
    return {'name':m.name,'diffuse':list(m.diffuse_color),'shader':shader,
            'linked':bool(m.library is not None),'override':bool(m.override_library is not None)}


def all_attributes(me):
    fields={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector','FLOAT2':'vector','INT32_2D':'value'}
    result={}
    for a in me.attributes:
        values=[getattr(item,fields[a.data_type]) for item in a.data]
        result[a.name]={'type':a.data_type,'domain':a.domain,
                        'values':[v if isinstance(v,(bool,int,float,str)) else list(v) for v in values]}
    return result


def animation_state(o):
    ad=o.animation_data
    if ad is None:
        return None
    action=ad.action
    if action is None:
        return {'action':None,'curves':[]}
    curves=getattr(action,'fcurves',None)
    if curves is None:
        # Layered Blender Action representation, used by newer runtimes.
        curves=[]
        slot=ad.action_slot
        if slot is not None:
            for layer in action.layers:
                for strip in layer.strips:
                    bag=strip.channelbag(slot)
                    if bag is not None:
                        curves.extend(bag.fcurves)
    return {'action':action.name,'curves':[[f.data_path,f.array_index,
             [[list(p.co),list(p.handle_left),list(p.handle_right),p.interpolation]
              for p in f.keyframe_points]] for f in curves]}


def inspect(o):
    me=o.data
    return {
        'activeIndex':o.active_material_index,
        'activeMaterial':describe(o.active_material),
        'slots':[[s.slot_index,s.link,describe(s.material)] for s in o.material_slots],
        'dataSlots':[describe(m) for m in me.materials],
        'attributes':all_attributes(me),
        'attributeActive':me.attributes.active.name if me.attributes.active is not None else None,
        'uvRoles':[[l.name,l.active,l.active_render,l.active_clone] for l in me.uv_layers],
        'faces':[[p.index,p.material_index,list(p.vertices),p.select,p.hide,p.use_smooth] for p in me.polygons],
        'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in me.edges],
        'vertices':[[list(v.co),v.select,v.hide] for v in me.vertices],
        'meshName':me.name,'meshUsers':me.users,'meshLinked':bool(me.library is not None),
        'linked':bool(o.library is not None),'override':bool(o.override_library is not None),
        'visible':bool(o.visible_get()),'ownLock':bool(o.hide_select),
        'selectable':o in bpy.context.selectable_objects,'selected':o.select_get(),
        'mode':o.mode,'location':list(o.location),'modifiers':[[m.name,m.type,m.show_viewport] for m in o.modifiers],
        'animation':animation_state(o),
        'selectedObjects':sorted(x.name for x in bpy.context.selected_objects),
        'activeObject':bpy.context.view_layer.objects.active.name,
        'selectMode':list(bpy.context.scene.tool_settings.mesh_select_mode),
        'frame':bpy.context.scene.frame_current,
    }


def native_change(obj,index):
    """Direct native RNA setter only; does not call product, bpy operator, or save."""
    before=inspect(obj)
    obj.active_material_index=index
    after=inspect(obj)
    expected=dict(before)
    expected["activeIndex"]=after["activeIndex"]
    expected["activeMaterial"]=before["slots"][after["activeIndex"]][2] if before["slots"] else None
    assert after==expected
    return {'before':before['activeIndex'],'after':after['activeIndex'],'material':after['activeMaterial']}


def witness():
    o=bpy.data.objects[TARGET]
    peer=bpy.data.objects[PEER]
    peer_before=inspect(peer)
    positive=[native_change(o,i) for i in [4,3,2,0]]
    assert [v['after'] for v in positive]==[4,3,2,0]
    assert [v['material']['name'] if v['material'] else None for v in positive]==[BLUE,None,None,RED]
    assert inspect(peer)==peer_before
    high=native_change(o,999)
    low=native_change(o,-900)
    assert high['after']==4 and low['after']==0,(high,low)
    cap=native_change(bpy.data.objects[CAP],127)
    assert cap['after']==127 and cap['material'] is None
    ext=native_change(bpy.data.objects[LINKED_MAT],1)
    assert ext['after']==1 and ext['material']['linked']
    linked_data=native_change(bpy.data.objects[LINKED_MESH],1)
    modified=native_change(bpy.data.objects[MODIFIED],1)
    animated=native_change(bpy.data.objects[ANIMATED],1)
    return {'positive':positive,'nativeClampHigh':high,'nativeClampLow':low,'cap':cap,'linkedMaterialLocalObject':ext,
            'localObjectLinkedData':linked_data,'modified':modified,'animated':animated}


def emit(value):
    print('MAT02_NATIVE '+json.dumps(value,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit({name:inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0]=='oracle':
        emit(native_change(bpy.data.objects[args[1]],int(args[2])))
    elif args[0]=='matrix':
        emit(witness())
    else:
        raise ValueError(args[0])
