"""Independent Blender native witness for removal of an unused original slot."""
import json
from pathlib import Path
import sys

import bpy

TARGET="MAT10 middle empty slot and Object role higher"
PEER="MAT10 independent peer of target"
DUP="MAT10 duplicate same ID in two slots remove first"
FAKE="MAT10 original fake user survives removal"
SAFE_MAT="MAT10 Material retained by unchanged donor"
DONOR="MAT10 unrelated donor keeps original Material"
LAST="MAT10 last empty slot on zero faces"
LAST_MAT="MAT10 last real slot on zero faces with other user"
OBJECT_SAFE="MAT10 unused Object slot with two surviving Material references"
OBJECT_EMPTY_SAFE="MAT10 empty Object slot with retained DATA backing"
STALE_DATA="MAT10 DATA row with stale hidden Object pointer"
LINKED_MAT="MAT10 local mesh with a linked affected Material"
STALE_ID="MAT10 stale hidden Object material ID"
ORPHAN="MAT10 active slot has sole material user"
OBJECT_ORPHAN="MAT10 empty Object slot hides exclusive base Material"
DOUBLE_ORPHAN="MAT10 one Object slot holds two refs to same orphan ID"
USED="MAT10 active occupied slot referenced by raw face"
USED_EMPTY="MAT10 empty but referenced active slot"
NO_SLOT="MAT10 already no slots"
LOW_RAW="MAT10 original negative signed raw face"
HIGH_RAW="MAT10 original invalid high raw face"
SHARED="MAT10 actually shared mesh"
SHARED_PEER="MAT10 second mesh user"
LINKED="MAT10 actual linked Object and Mesh"
LINKED_DATA="MAT10 local Object with true linked Mesh"
OVERRIDDEN="MAT10 original library object override"
HIDDEN="MAT10 hidden object"
HIDDEN_FACE="MAT10 hidden element"
LOCKED="MAT10 visible nonselectable collection"
READONLY="MAT10 directly unselectable object"
MODIFIED="MAT10 modifier already bound"
KEYED="MAT10 shape keyed original mesh"
ANIMATED="MAT10 animated original object"
CAP="MAT10 exactly 128 original slots"
CONTROL="MAT10 unrelated originally active object"
MAT_ORPHAN="MAT10 original material with sole slot user"
MAT_OBJECT_ORPHAN="MAT10 only underlying Data ID"
MAT_DOUBLE_ORPHAN="MAT10 Object and Data both one ID"
MAT_FAKE="MAT10 existing retained fake user Material"
MAT_SAFE="MAT10 original complex material retained by another mesh"
MAT_DUP="MAT10 repeated local Material ID"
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
    libpath=str(Path(file).with_name('mat10-external.blend').resolve())
    lm=make_material('Linked material reference')
    linked=configure(model(LINKED,n=2,x=25),[lm,None],raw=[0,0],slot=1)
    linked_data=linked.data
    bpy.data.libraries.write(libpath,{linked},path_remap='ABSOLUTE',compress=True)
    bpy.data.objects.remove(linked,do_unlink=True)
    bpy.data.meshes.remove(linked_data,do_unlink=True)
    bpy.data.materials.remove(lm,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (source,loaded):
        assert LINKED in source.objects
        loaded.objects=[LINKED]
    linked=loaded.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    local=bpy.data.objects.new(LINKED_DATA,linked.data)
    bpy.context.scene.collection.objects.link(local)
    local.location.x=26
    assert local.is_editable and not local.data.is_editable
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=OVERRIDDEN
    bpy.context.scene.collection.objects.link(override)
    override.location.x=27

    blue=make_material('MAT10 original below',(.125,.375,.625,1))
    green=make_material('MAT10 colored OBJECT higher surviving',(.25,.625,.125,1))
    red=make_material('MAT10 highest DATA survivor',(.625,.25,.125,1))
    new=configure(model(TARGET),[blue,None,blue,red],raw=[0,2,3,0],slot=1,rich=True)
    new.material_slots[2].link='OBJECT'
    new.material_slots[2].material=green
    peer=new.copy()
    peer.name=PEER
    peer.data=new.data.copy()
    bpy.context.scene.collection.objects.link(peer)
    peer.location.y=3
    assert peer.data!=new.data and peer.data.users==new.data.users==1
    assert peer.material_slots[2].link=='OBJECT' and peer.material_slots[2].material==green

    dup=make_material(MAT_DUP,(.25,.5,.75,1),nodes=True)
    configure(model(DUP,n=3,x=4),[dup,dup],raw=[1,1,1],slot=0)
    fk=make_material(MAT_FAKE, (.125,.25,.5,1),fake=True,nodes=True)
    configure(model(FAKE,n=3,x=6),[blue,fk],raw=[0,0,0],slot=1)
    assert fk.users==2
    safe=make_material(MAT_SAFE,(.625,.25,.125,1),nodes=True)
    safe['MAT10 original ID property']='retained exact'
    tree=safe.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.625
    check=tree.nodes.new('ShaderNodeTexChecker')
    check.inputs['Scale'].default_value=17.25
    tree.links.new(check.outputs['Color'],bsdf.inputs['Base Color'])
    assert safe.keyframe_insert(data_path='diffuse_color',index=0,frame=1)
    configure(model(DONOR,n=2,x=8),[safe])
    configure(model(SAFE_MAT,n=3,x=10),[blue,safe,red],raw=[0,2,2],slot=1)
    configure(model(LAST,n=0,x=12,points=True),[None])
    configure(model(LAST_MAT,n=0,x=14),[safe])
    objsafe=configure(model(OBJECT_SAFE,n=2,x=16),[blue,safe],raw=[0,0],slot=1)
    objsafe.material_slots[1].link='OBJECT'
    objsafe.material_slots[1].material=safe
    assert safe.users==5
    objempty=configure(model(OBJECT_EMPTY_SAFE,n=2,x=17),[blue,green],raw=[0,0],slot=1)
    objempty.material_slots[1].link='OBJECT'
    objempty.material_slots[1].material=None
    assert objempty.active_material is None and objempty.data.materials[1]==green

    orphan=make_material(MAT_ORPHAN,nodes=True)
    configure(model(ORPHAN,n=2,x=18),[blue,orphan],raw=[0,0],slot=1)
    assert orphan.users==1 and not orphan.use_fake_user
    baseonly=make_material(MAT_OBJECT_ORPHAN)
    oo=configure(model(OBJECT_ORPHAN,n=2,x=20),[blue,baseonly],raw=[0,0],slot=1)
    oo.material_slots[1].link='OBJECT'
    oo.material_slots[1].material=None
    assert oo.active_material is None and baseonly.users==1
    double=make_material(MAT_DOUBLE_ORPHAN)
    od=configure(model(DOUBLE_ORPHAN,n=2,x=22),[blue,double],raw=[0,0],slot=1)
    od.material_slots[1].link='OBJECT'
    od.material_slots[1].material=double
    assert double.users==2 and not double.use_fake_user and od.data.materials[1]==double
    stale=make_material(STALE_ID)
    st=configure(model(STALE_DATA,n=2,x=23),[blue,green],raw=[0,0],slot=1)
    st.material_slots[1].link='OBJECT'
    st.material_slots[1].material=stale
    st.material_slots[1].link='DATA'
    assert st.material_slots[1].material==green and stale.users==1
    assert bpy.data.user_map(subset={stale})[stale]=={st}
    lmat=configure(model(LINKED_MAT,n=2,x=24),[blue,linked.data.materials[0]],raw=[0,0],slot=1)
    assert lmat.active_material.library and lmat.library is None and lmat.data.library is None

    configure(model(USED,n=2,x=28),[blue,red],raw=[0,1],slot=1)
    configure(model(USED_EMPTY,n=2,x=29),[blue,None],raw=[0,1],slot=1)
    model(NO_SLOT,n=2,x=30)
    configure(model(LOW_RAW,n=2,x=31),[blue,None],raw=[-7,0],slot=1)
    configure(model(HIGH_RAW,n=2,x=32),[blue,None],raw=[0,65536],slot=1)
    share=configure(model(SHARED,n=2,x=33),[blue,None],raw=[0,0],slot=1)
    share2=share.copy()
    share2.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(share2)
    share2.location.y=3
    assert share.data.users==2
    configure(model(HIDDEN,n=2,x=34),[blue,None],raw=[0,0],slot=1).hide_set(True)
    configure(model(HIDDEN_FACE,n=2,x=35),[blue,None],raw=[0,0],slot=1).data.polygons[0].hide=True
    configure(model(READONLY,n=2,x=36),[blue,None],raw=[0,0],slot=1).hide_select=True
    locked=configure(model(LOCKED,n=2,x=37),[blue,None],raw=[0,0],slot=1)
    c=bpy.data.collections.new('MAT10 original collection lock')
    bpy.context.scene.collection.children.link(c)
    c.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    c.hide_select=True
    configure(model(MODIFIED,n=2,x=38),[blue,None],raw=[0,0],slot=1).modifiers.new('Existing Mirror','MIRROR')
    keyed=configure(model(KEYED,n=2,x=39),[blue,None],raw=[0,0],slot=1)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Bend')
    configure(model(ANIMATED,n=2,x=40),[blue,None],raw=[0,0],slot=1).keyframe_insert(data_path='location',frame=1)
    cap=configure(model(CAP,n=2,x=41),[blue]*127+[None],raw=[0,126],slot=127)
    assert len(cap.material_slots)==128
    ctrl=model(CONTROL,n=1,x=-4)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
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


def oracle(o):
    """Disposable direct native slot removal, never product logic."""
    before=signature(o)
    state={tuple(desc(m)['id']):desc(m) for m in bpy.data.materials}
    i=o.active_material_index
    n=len(o.material_slots)
    with bpy.context.temp_override(object=o,active_object=o):
        assert bpy.ops.object.material_slot_remove.poll()
        assert bpy.ops.object.material_slot_remove()=={'FINISHED'}
    after=signature(o)
    changed_users=[]
    for m in bpy.data.materials:
        meta=desc(m)
        k=tuple(meta['id'])
        old=state[k]
        if old['users']!=meta['users']:
            changed_users.append({'id':meta['id'],'before':old['users'],'after':meta['users']})
            old['users']=meta['users']
        assert meta==old
    assert len(after['slots'])==n-1
    assert len(bpy.data.materials)==len(state)
    expected=dict(before)
    expected['slots']=[[j,link,slot] for j,(_,link,slot) in enumerate(before['slots'][:i]+before['slots'][i+1:])]
    expected['data']=before['data'][:i]+before['data'][i+1:]
    expected['raw']=[v-1 if v>i else v for v in before['raw']]
    expected['activeIndex']=after['activeIndex']
    expected['attrs']=dict(before['attrs'])
    if 'material_index' in before['attrs']:
        expected['attrs']['material_index']={'type':'INT','domain':'FACE','values':expected['raw']}
    assert after==expected,[(key,expected[key],after[key]) for key in after if after[key]!=expected[key]]
    return {'index':i,'activeIndex':after['activeIndex'] if n>1 else None,'remainingCount':n-1,
            'nativeRawActive':after['activeIndex'],'raw':after['raw'],'remappedFaces':sum(a!=b for a,b in zip(before['raw'],after['raw'])),
            'users':changed_users}


def matrix():
    results={name:oracle(bpy.data.objects[name]) for name in [TARGET,DUP,FAKE,SAFE_MAT,LAST,LAST_MAT,OBJECT_SAFE,OBJECT_EMPTY_SAFE,CAP,
                                                             ORPHAN,OBJECT_ORPHAN,DOUBLE_ORPHAN,STALE_DATA]}
    assert results[TARGET]['raw']==[0,1,2,0]
    assert results[DUP]['raw']==[0,0,0]
    assert results[LAST]['activeIndex'] is None and results[LAST]['nativeRawActive']==0
    assert results[CAP]['activeIndex']==126
    assert results[ORPHAN]['users'][0]['after']==0
    assert results[OBJECT_ORPHAN]['users'][0]['after']==0
    assert results[DOUBLE_ORPHAN]['users'][0]['before']==2 and results[DOUBLE_ORPHAN]['users'][0]['after']==0
    assert any(r['id'][0]==STALE_ID and r['after']==0 for r in results[STALE_DATA]['users'])
    return results


def orphan_archive(destination):
    original=Path(bpy.data.filepath)
    before=original.read_bytes()
    rows=[oracle(bpy.data.objects[name]) for name in (ORPHAN,OBJECT_ORPHAN,DOUBLE_ORPHAN,STALE_DATA,FAKE)]
    ids=[MAT_ORPHAN,MAT_OBJECT_ORPHAN,MAT_DOUBLE_ORPHAN,STALE_ID]
    assert [bpy.data.materials.get(name).users for name in ids]==[0,0,0,0]
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=destination,compress=True,copy=True,relative_remap=False)
    bpy.ops.wm.open_mainfile(filepath=destination,use_scripts=False)
    archived={name:bpy.data.materials.get(name) is not None for name in [*ids,MAT_FAKE]}
    assert archived==dict.fromkeys(ids,False)|{MAT_FAKE:True},archived
    assert original.read_bytes()==before
    return {'archiveMaterialPresence':archived,'readBackFakeUser':bpy.data.materials.get(MAT_FAKE).use_fake_user,
            'nativeRemovalRows':rows}


def emit(r):
    print('MAT10_NATIVE '+json.dumps(r,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit(project(args[1:]))
    elif args[0]=='oracle':
        emit(oracle(bpy.data.objects[args[1]]))
    elif args[0]=='matrix':
        emit(matrix())
    elif args[0]=='orphan-archive':
        emit(orphan_archive(args[1]))
    else:
        raise ValueError(args[0])
