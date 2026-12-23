"""Independent Blender-native material assignment witnesses."""
import json
from pathlib import Path
import sys

import bmesh
import bpy


TARGET = "Mat assign original target"
PEER = "Mat assign independent mesh copy"
NO_ATTRIBUTE = "Mat assign first useful material_index attribute"
ZERO_SLOT = "Mat assign valid zero slot with an existing attribute"
DATA_EMPTY = "Mat assign active DATA empty slot"
OBJECT_EMPTY = "Mat assign active OBJECT empty override"
NO_SLOTS = "Mat assign mesh without slots"
HIDDEN_FACE = "Mat assign existing hidden face"
HIDDEN_VERTEX = "Mat assign a hidden vertex"
HIDDEN_EDGE = "Mat assign a hidden edge"
LARGE_RAW = "Mat assign preserves oversized unselected original indices"
HIDDEN_OBJ = "Mat assign invisible object"
READONLY = "Mat assign directly unselectable object"
LOCKED = "Mat assign visible collection lock"
SHARED = "Mat assign shared mesh"
SHARED_PEER = "Mat assign other object using shared mesh"
LINKED = "Mat assign linked object and mesh"
LINKED_MESH = "Mat assign local object with linked mesh"
OVERRIDDEN = "Mat assign library object override"
LINKED_MAT = "Mat assign noneditable material reference only"
MODIFIED = "Mat assign original mesh with modifier"
ANIMATED = "Mat assign with shape-neutral location animation"
KEYED = "Mat assign shape key mesh"
CAP = "Mat assign exactly 128 material slots"
TOO_MANY = "Mat assign over 128 material slots"
BUDGET = "Mat assign over 2000 explicit faces"
CONTROL = "Mat assign original unrelated active object"
RED = " 原生材质 · 红 "
GREEN = "真实底层绿"
BLUE = "蓝色 · 非选面"
EXTERNAL = "Valid linked material pointer"
UV = "UV active original"
OTHER_UV = "UV inactive remains untouched"
PIN = ".pn." + UV
FOCUS = "Original generic active face attribute"
RAW = (0, 1, 0, 4, 3, 32767)


def material(name, color, shader=None):
    m=bpy.data.materials.new(name)
    m.diffuse_color=color
    if shader is not None:
        m.use_nodes=True
        m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=shader
    return m


def mesh_object(name, x=0, n=6):
    me=bpy.data.meshes.new(name+" mesh")
    vertices=[(i,y,0) for i in range(n+1) for y in (0,1)]
    faces=[(i,i+2,i+3,i+1) for i in range(0,2*n,2)]
    me.from_pydata(vertices,[],faces)
    me.update()
    o=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(o)
    o.location.x=x
    return o


def raw_materials(mesh):
    return [p.material_index for p in mesh.polygons]


def flag(me, key, ids):
    attr=me.attributes.new(key,'BOOLEAN','CORNER')
    assert attr.name==key
    for i in ids:
        attr.data[i].value=True


def configure(o, mats, *, raw=RAW, rich=False, active=1):
    me=o.data
    for m in mats:
        me.materials.append(m)
    if len(mats)==5:
        o.material_slots[1].link='OBJECT'
        o.material_slots[1].material=mats[0] # Same as index 0, but still a distinct slot.
        o.material_slots[3].link='OBJECT'
        o.material_slots[3].material=None # Never implicitly falls back to the still-present green DATA.
    if mats:
        o.active_material_index=active
    if raw is not None:
        for p,index in zip(me.polygons,raw):
            p.material_index=index
    for seq in (me.polygons,me.edges,me.vertices):
        for element in seq:
            element.select=False
    if len(me.polygons)>4:
        for i in (2,4):
            me.polygons[i].select=True
            for v in me.polygons[i].vertices:
                me.vertices[v].select=True
            for loop in me.polygons[i].loop_indices:
                me.edges[me.loops[loop].edge_index].select=True
        me.polygons[2].use_smooth=True
        me.edges[2].use_seam=True
        me.edges[3].use_edge_sharp=True
    if rich:
        for k,label in enumerate((UV,OTHER_UV)):
            assert me.uv_layers.new(name=label,do_init=False).name==label
            for i, item in enumerate(me.attributes[label].data):
                item.vector=(i*.125-1+k*5, .25*i-2)
        me.uv_layers.active_index=0
        me.uv_layers[1].active_render=True
        me.uv_layers[0].active_clone=True
        flag(me,PIN,[1,7,16])
        flag(me,'.vs.'+UV,[2,6])
        flag(me,'.es.'+UV,[0,5])
        flag(me,'.vs.'+OTHER_UV,[]) # Native BMesh may drop unrelated dormant flags; product must not.
        c=me.color_attributes.new(name='Original color',type='FLOAT_COLOR',domain='POINT')
        c.data[0].color=(.125,.25,.5,1)
        me.color_attributes.active_color=c
        me.color_attributes.default_color_name=c.name
        attr=me.attributes.new(FOCUS,'INT','FACE')
        attr.data[3].value=17
        me.attributes.active=attr
        group=o.vertex_groups.new(name='Original vertex group')
        group.add([0,2],.25,'REPLACE')
        group.lock_weight=True
    return o


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    libpath=str(Path(file).with_name("mat03-external.blend").resolve())
    ext=material(EXTERNAL,(.375,.5,.75,.625))
    lib=configure(mesh_object(LINKED,26,n=2),[ext,None],raw=(0,1))
    libmesh=lib.data
    bpy.data.libraries.write(libpath,{lib},path_remap='ABSOLUTE',compress=True)
    bpy.data.objects.remove(lib,do_unlink=True)
    bpy.data.meshes.remove(libmesh,do_unlink=True)
    bpy.data.materials.remove(ext,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available,data):
        assert LINKED in available.objects
        data.objects=[LINKED]
    linked=data.objects[0]
    bpy.context.scene.collection.objects.link(linked)
    ext=linked.material_slots[0].material
    assert linked.library and linked.data.library and ext.library and not linked.is_editable
    localmeshobj=bpy.data.objects.new(LINKED_MESH,linked.data)
    bpy.context.scene.collection.objects.link(localmeshobj)
    localmeshobj.location.x=27
    assert localmeshobj.is_editable and not localmeshobj.data.is_editable
    override=linked.override_create(remap_local_usages=False)
    assert override is not None and override.override_library
    override.name=OVERRIDDEN
    bpy.context.scene.collection.objects.link(override)
    override.location.x=28

    red=material(RED,(.125,.25,.375,.5), shader=(1,0,1,1))
    green=material(GREEN,(.125,.625,.25,1))
    blue=material(BLUE,(.25,.5,.625,1.125))
    mats=[red,red,None,green,blue]
    target=configure(mesh_object(TARGET),mats,rich=True)
    assert raw_materials(target.data)==list(RAW)
    assert target.material_slots[0].material==target.material_slots[1].material
    copy=target.copy()
    copy.name=PEER
    copy.data=target.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    copy.location.y=4
    assert copy.data != target.data and copy.data.users==target.data.users==1
    sa=configure(mesh_object(SHARED,8),mats)
    sb=sa.copy()
    sb.name=SHARED_PEER
    bpy.context.scene.collection.objects.link(sb)
    sb.location.y=4
    assert sa.data.users==2 and sa.data==sb.data
    configure(mesh_object(DATA_EMPTY,10),mats,active=2)
    configure(mesh_object(OBJECT_EMPTY,12),mats,active=3)
    plain=configure(mesh_object(NO_ATTRIBUTE,14),mats,raw=None,rich=True)
    assert plain.data.attributes.get('material_index') is None and raw_materials(plain.data)==[0]*6
    # Native allocation of FACE INT precedes this generic CORNER focus in the indexed list.
    plain.data.attributes.active=plain.data.attributes[OTHER_UV]
    assert plain.data.attributes.active.name==OTHER_UV
    huge=configure(mesh_object(LARGE_RAW,15),mats,raw=None,rich=True)
    a=huge.data.attributes.new('material_index','INT','FACE')
    assert a.name=='material_index'
    for value,i in zip(a.data,[0,1,-7,2**31-1,65536,32767]):
        value.value=i
    assert raw_materials(huge.data)==[0,1,-7,2**31-1,65536,32767]
    huge.data.attributes.active=huge.data.attributes[FOCUS]
    configure(mesh_object(ZERO_SLOT,17,n=3),[red,blue],raw=(1,0,1),active=0)
    configure(mesh_object(NO_SLOTS,16),[])
    configure(mesh_object(HIDDEN_FACE,18),mats).data.polygons[1].hide=True
    configure(mesh_object(HIDDEN_VERTEX,20),mats).data.vertices[0].hide=True
    edge_case=configure(mesh_object(HIDDEN_EDGE,21),mats).data
    edge_case.edges[edge_case.loops[0].edge_index].hide=True
    configure(mesh_object(HIDDEN_OBJ,22),mats).hide_set(True)
    configure(mesh_object(READONLY,24),mats).hide_select=True
    lock=configure(mesh_object(LOCKED,25),mats)
    c=bpy.data.collections.new('Mat assign collection disables original selection')
    bpy.context.scene.collection.children.link(c)
    c.objects.link(lock)
    bpy.context.scene.collection.objects.unlink(lock)
    c.hide_select=True
    configure(mesh_object(LINKED_MAT,30,n=2),[red,ext],raw=(0,1))
    mod=configure(mesh_object(MODIFIED,32),mats)
    mod.modifiers.new('Existing Mirror should be preserved or blocked as specified','MIRROR')
    animated=configure(mesh_object(ANIMATED,34),mats)
    animated.keyframe_insert(data_path='location',frame=1)
    keyed=configure(mesh_object(KEYED,36),mats)
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Morphed position').data[0].co.z=.375
    cap=configure(mesh_object(CAP,38,n=2),[red]*(127)+[blue],raw=(0,127),active=127)
    excess=configure(mesh_object(TOO_MANY,40,n=2),[red]*(128)+[blue],raw=(0,128),active=128)
    assert len(cap.material_slots)==128 and len(excess.material_slots)==129
    budget=configure(mesh_object(BUDGET,42,n=2001),[red,blue],raw=None)
    assert len(budget.data.polygons)==2001
    ctrl=mesh_object(CONTROL,-4,n=1)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert lock.visible_get() and not lock.hide_select and lock not in bpy.context.selectable_objects
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def attr_values(me):
    fields={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector',
            'FLOAT2':'vector','INT32_2D':'value','FLOAT_COLOR':'color','BYTE_COLOR':'color'}
    result={}
    for a in me.attributes:
        val=[getattr(item,fields[a.data_type]) for item in a.data]
        result[a.name]={'type':a.data_type,'domain':a.domain,
                        'values':[v if isinstance(v,(bool,int,float,str)) else list(v) for v in val]}
    return result


def desc(m):
    if m is None:
        return None
    shader=None
    if m.node_tree:
        node=m.node_tree.nodes.get('Principled BSDF')
        if node:
            shader=list(node.inputs['Base Color'].default_value)
    return {'name':m.name,'linked':bool(m.library),'rgba':list(m.diffuse_color),'shader':shader}


def inspect(o):
    me=o.data
    return {
        'raw':raw_materials(me),
        'slots':[[s.slot_index,s.link,desc(s.material)] for s in o.material_slots],
        'dataSlots':[desc(m) for m in me.materials],
        'activeIndex':o.active_material_index,
        'activeMaterial':desc(o.active_material),
        'attributes':attr_values(me),
        'attributeActive':me.attributes.active.name if me.attributes.active is not None else None,
        'colors':[me.color_attributes.active_color.name if me.color_attributes.active_color else None,
                  me.color_attributes.default_color_name, me.color_attributes.render_color_index],
        'uvRoles':[[l.name,l.active,l.active_render,l.active_clone] for l in me.uv_layers],
        'faces':[[p.index,list(p.vertices),list(p.loop_indices),p.select,p.hide,p.use_smooth] for p in me.polygons],
        'edges':[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in me.edges],
        'verts':[[list(v.co),v.select,v.hide,[[g.group,g.weight] for g in v.groups]] for v in me.vertices],
        'groups':[[g.name,g.lock_weight] for g in o.vertex_groups],
        'meshName':me.name,'meshUsers':me.users,'meshLinked':bool(me.library),
        'linked':bool(o.library),'override':bool(o.override_library),
        'visible':bool(o.visible_get()),'ownLock':bool(o.hide_select),
        'selectable':o in bpy.context.selectable_objects,'selected':o.select_get(),
        'mode':o.mode,'location':list(o.location),'modifiers':[[m.name,m.type,m.show_viewport] for m in o.modifiers],
        'activeTop':bpy.context.view_layer.objects.active.name,
        'selectedTop':sorted(x.name for x in bpy.context.selected_objects),
        'selectMode':list(bpy.context.scene.tool_settings.mesh_select_mode),
        'frame':bpy.context.scene.frame_current,
    }


def oracle(o, ids):
    """Actual Blender native operator in a disposable Edit FACE context, no app/writeback."""
    me=o.data
    old_attrs={a.name for a in me.attributes}
    before=raw_materials(me)
    slot=o.active_material_index
    active=o.active_material
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    try:
        bm=bmesh.from_edit_mesh(me)
        bm.faces.ensure_lookup_table()
        for sequence in (bm.faces,bm.edges,bm.verts):
            for e in sequence:
                e.select_set(False)
        for i in ids:
            assert not bm.faces[i].hide
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert [f.index for f in bm.faces if f.select]==sorted(ids)
        bmesh.update_edit_mesh(me,loop_triangles=False,destructive=False)
        assert bpy.ops.object.material_slot_assign.poll()
        status=bpy.ops.object.material_slot_assign()
        raw_at_edit=[f.material_index for f in bm.faces]
    finally:
        assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'}
    after=raw_materials(me)
    post={a.name for a in me.attributes}
    return {'status':sorted(status),'before':before,'after':after,'edited':raw_at_edit,
            'index':slot,'activeMaterial':None if active is None else active.name,
            'changedFaces':[i for i,(a,b) in enumerate(zip(before,after)) if a!=b],
            'nativeAdded':sorted(post-old_attrs),'nativeRemoved':sorted(old_attrs-post)}


def rna_focus_probe(obj):
    original=obj.data
    copy=original.copy()
    try:
        name=lambda m:m.attributes.active.name if m.attributes.active is not None else None
        before=name(copy)
        index=copy.attributes.active_index
        assert before==OTHER_UV and copy.attributes.get('material_index') is None
        copy.polygons[0].material_index=1
        after=name(copy)
        assert after!=before and copy.attributes.active_index==index,(before,after,index)
        assert original.attributes.get('material_index') is None and name(original)==before
        return {'before':before,'after':after,'indexUnchanged':index}
    finally:
        bpy.data.meshes.remove(copy)


def matrix():
    source=bpy.data.objects[TARGET]
    a=oracle(source,[0,1,3])
    assert a['status']==['FINISHED'] and a['changedFaces']==[0,3] and a['after']==[1,1,0,1,3,32767],a
    repeated=oracle(source,[0,1,3])
    assert repeated['status']==['FINISHED'] and repeated['changedFaces']==[],repeated
    focus=rna_focus_probe(bpy.data.objects[NO_ATTRIBUTE])
    none=oracle(bpy.data.objects[NO_ATTRIBUTE],[0,3])
    assert none['status']==['FINISHED'] and none['changedFaces']==[0,3],none
    dataempty=oracle(bpy.data.objects[DATA_EMPTY],[0,4])
    objectempty=oracle(bpy.data.objects[OBJECT_EMPTY],[0,4])
    hidden=oracle(bpy.data.objects[HIDDEN_FACE],[0,3])
    assert hidden['after'][1]==RAW[1]
    huge=oracle(bpy.data.objects[LARGE_RAW],[0,1])
    assert huge['before']==[0,1,-7,2**31-1,65536,32767]
    assert huge['after']==[1,1,-7,-1,0,32767],huge
    zero=oracle(bpy.data.objects[ZERO_SLOT],[0,2])
    assert zero['status']==['FINISHED'] and zero['after']==[0,0,0],zero
    return {'sameMaterialDifferentSlot':a,'repeat':repeated,'firstAttribute':none,'directRNAFocusDrift':focus,
            'activeDataEmpty':dataempty,'activeObjectEmpty':objectempty,'visibleOtherHidden':hidden,
            'nativeScratchNarrowsUnselected':huge,'validIndexZero':zero}


def emit(v):
    print('MAT03_NATIVE '+json.dumps(v,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit({name:inspect(bpy.data.objects[name]) for name in args[1:]})
    elif args[0]=='oracle':
        emit(oracle(bpy.data.objects[args[1]],[int(v) for v in args[2:]]))
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
