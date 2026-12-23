"""Independent raw signed material index and polygon visibility witness."""
import json
from pathlib import Path
import sys

import bmesh
import bpy

TARGET = "精确面 ID · 原始签名索引"
RAW = [0,1,1,0,1,2,65537,1,2147483647,-7,32767,65536,2,0]
OBJECT_EMPTY = "MAT08 actual empty OBJECT override"
IMPLICIT_ZERO = "MAT08 implicit zero with active first slot"
IMPLICIT_OTHER = "MAT08 implicit zero with active other slot"
NO_SLOTS = "MAT08 no native slots"
NO_FACES = "MAT08 existing slot and points only"
ALL_HIDDEN = "MAT08 none of the candidate faces visible"
LOCKED = "MAT08 visible collection select lock"
READONLY = "MAT08 directly unselectable"
HIDDEN = "MAT08 hidden original object"
SHARED = "MAT08 shared data object"
SHARED_PEER = "MAT08 shared data peer"
LINKED = "MAT08 actual linked source object"
LINKED_MESH = "MAT08 editable Object with linked Mesh"
MODIFIED = "MAT08 original before triangulate evaluation"
KEYED = "MAT08 original with shape key"
CAP = "MAT08 boundary 128 native slots"
OVER_SLOTS = "MAT08 unsupported 129 native slots"
LARGE = "MAT08 read bound more than 30000 points"
CONTROL = "MAT08 third originally active object"


def model(name, faces, x=0):
    mesh=bpy.data.meshes.new(name+' mesh')
    mesh.from_pydata([(2*i+dx,dy,0) for i in range(faces) for dx,dy in ((0,0),(1,0),(1,1),(0,1))],[],
                     [tuple(range(4*i,4*i+4)) for i in range(faces)])
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x=x
    return ob


def setup(ob, mats, raw=None, *, index=0):
    for mat in mats:
        ob.data.materials.append(mat)
    if mats:
        ob.active_material_index=index
    if raw is not None:
        a=ob.data.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index'
        for d,i in zip(a.data,raw):
            d.value=i
        assert [p.material_index for p in ob.data.polygons]==raw
    return ob


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    libpath=str(Path(file).with_name("mat08-external.blend").resolve())
    mat=bpy.data.materials.new("MAT08 external library swatch")
    made=setup(model(LINKED,2,31),[mat],raw=[0,0])
    me=made.data
    bpy.data.libraries.write(libpath,{made},path_remap='ABSOLUTE',compress=True)
    bpy.data.objects.remove(made,do_unlink=True)
    bpy.data.meshes.remove(me,do_unlink=True)
    bpy.data.materials.remove(mat,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (_,ret):
        ret.objects=[LINKED]
    made=ret.objects[0]
    bpy.context.scene.collection.objects.link(made)
    shared_link=bpy.data.objects.new(LINKED_MESH,made.data)
    bpy.context.scene.collection.objects.link(shared_link)
    assert not made.is_editable and shared_link.is_editable and not shared_link.data.is_editable
    mat=bpy.data.materials.new('Same exact native ID exists at index0 and 1')
    mat.diffuse_color=(.25,.5,.75,1)
    backup=bpy.data.materials.new('Native underlying color for empty Object override')
    backup.diffuse_color=(.5,.375,.25,1)
    ob=setup(model(TARGET,len(RAW)),[mat,mat,None],raw=RAW,index=1)
    assert ob.material_slots[0].material==ob.material_slots[1].material
    me=ob.data
    for seq in (me.polygons,me.edges,me.vertices):
        for value in seq:
            value.select=False
    me.polygons[6].select=True
    me.polygons[13].select=True
    me.polygons[1].hide=True
    edge_i=me.loops[me.polygons[4].loop_start].edge_index
    me.edges[edge_i].hide=True
    vertex_i=me.polygons[7].vertices[0]
    me.vertices[vertex_i].hide=True
    assert [p.index for p in me.polygons if p.hide]==[1]
    assert [p.index for p in me.polygons if any(me.vertices[v].hide for v in p.vertices)]==[7]
    assert [p.index for p in me.polygons if any(me.edges[me.loops[i].edge_index].hide for i in p.loop_indices)]==[4]
    uv=me.uv_layers.new(name='Native source UV',do_init=False)
    for i,item in enumerate(me.attributes[uv.name].data):
        item.vector=(i*.125-2,i*.25-4)
    pin=me.attributes.new('.pn.'+uv.name,'BOOLEAN','CORNER')
    pin.data[5].value=True
    a=me.attributes.new('Independent flag','BOOLEAN','CORNER')
    a.data[7].value=True
    me.attributes.active=a
    me.edges[0].use_seam=True
    me.edges[1].use_edge_sharp=True

    em=setup(model(OBJECT_EMPTY,4,3),[mat,backup],raw=[1,0,1,1],index=1)
    em.material_slots[1].link='OBJECT'
    em.material_slots[1].material=None
    assert em.data.materials[1]==backup and em.material_slots[1].material is None
    z=setup(model(IMPLICIT_ZERO,3,6),[mat,None])
    n=setup(model(IMPLICIT_OTHER,3,7),[mat,None],index=1)
    assert 'material_index' not in z.data.attributes and 'material_index' not in n.data.attributes
    model(NO_SLOTS,2,9)
    points=setup(model(NO_FACES,0,11),[None])
    points.data.from_pydata([(0,0,0),(1,0,0)],[],[])
    points.data.update()
    allh=setup(model(ALL_HIDDEN,3,13),[mat])
    for p in allh.data.polygons:
        p.hide=True
    locked=setup(model(LOCKED,2,15),[mat])
    col=bpy.data.collections.new('MAT08 only select lock')
    bpy.context.scene.collection.children.link(col)
    col.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    col.hide_select=True
    setup(model(READONLY,2,17),[mat]).hide_select=True
    setup(model(HIDDEN,2,19),[mat]).hide_set(True)
    share=setup(model(SHARED,2,21),[mat])
    another=bpy.data.objects.new(SHARED_PEER,share.data)
    bpy.context.scene.collection.objects.link(another)
    another.location.x=22
    assert share.data.users==2
    mod=setup(model(MODIFIED,2,23),[mat,None],raw=[1,0],index=1)
    mod.modifiers.new('Native triangulates evaluated cage','TRIANGULATE')
    keyed=setup(model(KEYED,2,25),[mat])
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Relevant shape')
    setup(model(CAP,2,27),[mat]*127+[None],raw=[127,0],index=127)
    setup(model(OVER_SLOTS,2,29),[mat]*128+[None],raw=[128,0],index=128)
    huge=setup(model(LARGE,0,33),[None])
    huge.data.from_pydata([(i,0,0) for i in range(30001)],[],[])
    huge.data.update()
    ctrl=model(CONTROL,1,-4)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=6
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    assert len(mod.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)==4
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def attr_rows(me):
    types={'BOOLEAN':'value','FLOAT':'value','INT':'value','INT8':'value','FLOAT_VECTOR':'vector','FLOAT2':'vector','INT32_2D':'value'}
    return {a.name:{'domain':a.domain,'type':a.data_type,
                    'values':[v if isinstance(v,(bool,int,float,str)) else list(v)
                              for v in (getattr(d,types[a.data_type]) for d in a.data)]} for a in me.attributes}


def snapshot(ob):
    m=ob.data
    return {'activeIndex':ob.active_material_index,
            'slots':[[s.link,s.material.name if s.material else None] for s in ob.material_slots],
            'dataSlots':[ma.name if ma else None for ma in m.materials],
            'raw':[p.material_index for p in m.polygons],
            'polygons':[
                {'id':p.index,'vertices':list(p.vertices),'loops':list(p.loop_indices),
                 'edges':[m.loops[i].edge_index for i in p.loop_indices],'hidden':bool(p.hide),
                 'selected':bool(p.select)} for p in m.polygons
            ],
            'vertices':[[list(v.co),bool(v.hide),bool(v.select)] for v in m.vertices],
            'edges':[[list(e.vertices),bool(e.hide),bool(e.select),e.use_seam,e.use_edge_sharp] for e in m.edges],
            'attrs':attr_rows(m),'activeAttribute':m.attributes.active.name if m.attributes.active is not None else None,
            'uvLayers':[[u.name,u.active,u.active_render,u.active_clone] for u in m.uv_layers],
            'meshName':m.name,'meshUsers':m.users,'linked':bool(ob.library),'linkedMesh':bool(m.library),
            'objectVisible':bool(ob.visible_get()),'directLock':bool(ob.hide_select),
            'selectable':ob in bpy.context.selectable_objects,'selected':ob.select_get(),
            'activeObj':bpy.context.view_layer.objects.active.name,
            'selectedObjs':sorted(o.name for o in bpy.context.selected_objects),
            'meshSelectMode':list(bpy.context.scene.tool_settings.mesh_select_mode)}


def matrix():
    ob=bpy.data.objects[TARGET]
    native=snapshot(ob)
    assert native['raw']==RAW
    bm=bmesh.new()
    try:
        bm.from_mesh(ob.data)
        bm.faces.index_update()
        narrower=[f.material_index for f in bm.faces]
    finally:
        bm.free()
    assert narrower[6]==1 and narrower[11]==0 and narrower[8]==-1
    out={}
    for index in [0,1,2]:
        out[str(index)]=[p['id'] for p in native['polygons'] if native['raw'][p['id']]==index
                         and not p['hidden'] and not any(native['vertices'][i][1] for i in p['vertices'])
                         and not any(native['edges'][i][1] for i in p['edges'])]
    assert out=={'0':[0,3,13],'1':[2],'2':[5,12]},out
    assert snapshot(ob)==native
    return {'native':out,'raw':native['raw'],'bmeshNarrower':narrower}


def emit(r):
    print('MAT08_NATIVE '+json.dumps(r,ensure_ascii=True,separators=(',',':'),allow_nan=False))


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        emit({name:snapshot(bpy.data.objects[name]) for name in args[1:]})
    elif args[0]=='matrix':
        emit(matrix())
    else:
        raise ValueError(args[0])
