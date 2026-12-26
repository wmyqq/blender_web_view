"""Actual Blender 4.3.2 comparison: material image aspect and original edit mesh."""
import bpy, bmesh, sys, pathlib
root=pathlib.Path(__file__).resolve().parents[3]
sys.path[:0]=[str(root/'server'/'modules'/x) for x in ('uv-01','uv-02','uv-11')]
from uv_read import uv_metadata
import uv_unwrap as tools
from smart_project import smart_project, smart_project_block

deps=dict(uv_metadata=uv_metadata,uv_tools=tools)
def material(name,w,h):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    n=tree.nodes.new('ShaderNodeTexImage')
    n.image=bpy.data.images.new(name,width=w,height=h)
    n.select=True;tree.nodes.active=n
    tree.links.new(n.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return m
def make_cube(name,override=False,shape=None,hidden=False):
    bpy.ops.mesh.primitive_cube_add()
    o=bpy.context.object;o.name=name
    o.data.materials.append(material(name+'Square',128,128))
    o.data.materials.append(material(name+'Wide',512,128))
    for f in o.data.polygons:f.material_index=1 if f.index>=2 else 0
    if override:
        o.material_slots[1].link='OBJECT'
        o.material_slots[1].material=material(name+'Tall',128,512)
    o.active_material_index=1;o.data.polygons.active=3
    other=o.data.uv_layers.new(name='Other')
    o.data.uv_layers.active_index=0
    for i,v in enumerate(other.uv):v.vector=(i*.07,i*.13)
    if shape is not None:
        o.shape_key_add(name='Basis')
        k=o.shape_key_add(name='Tall')
        for v in k.data:v.co.z*=2;v.co.x+=v.co.z*.2
        o.active_shape_key_index=shape
        o.modifiers.new('Subdivision','SUBSURF').levels=1
    if hidden:
        bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(o.data);bm.faces.ensure_lookup_table()
        bm.faces[5].hide_set(True);bmesh.update_edit_mesh(o.data)
        bpy.ops.object.mode_set(mode='OBJECT')
    return o
def co(o,name='UVMap'):return tuple(tuple(x.vector) for x in o.data.uv_layers[name].uv)
def metadata(o):
    me=o.data
    return (tools._signature(me), tools._attribute_schema(me), co(o,'Other'),
            tuple(v.hide for v in me.vertices),tuple(e.hide for e in me.edges),
            tuple(f.hide for f in me.polygons),me.polygons.active,
            tuple((s.link,s.material.name if s.material else None) for s in o.material_slots),
            tuple((k.name,tuple(tuple(v.co) for v in k.data)) for k in me.shape_keys.key_blocks) if me.shape_keys else (),
            o.active_shape_key_index,tuple((m.name,m.type,m.levels) for m in o.modifiers))
def oracle(o,ids,aspect,active=None):
    for ob in bpy.context.selected_objects:ob.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.tool_settings.use_uv_select_sync=True
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bm=bmesh.from_edit_mesh(o.data);bm.faces.ensure_lookup_table()
    for i in ids:bm.faces[i].select_set(True)
    bm.select_flush_mode()
    if active is not None:bm.faces.active=bm.faces[active]
    bmesh.update_edit_mesh(o.data,loop_triangles=False,destructive=False)
    assert bpy.ops.uv.smart_project(correct_aspect=aspect)=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    return co(o)
def args(o,ids,aspect=True):
    return dict(mode='f',ids=ids,uvMap='UVMap',angleLimit=66,islandMargin=0,areaWeight=0,
                marginMethod='SCALED',rotateMethod='AXIS_ALIGNED_Y',correctAspect=aspect,scaleToBounds=False)
def err(a,b,ids):return max(abs(x-y) for i in ids for x,y in zip(a[i],b[i]))
for override,shape,hidden in ((False,None,False),(True,None,False),(True,0,False),(True,1,False),(True,None,True)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o=make_cube('Source',override,shape,hidden)
    ids=list(range(5 if hidden else 6))
    selected={j for i in ids for j in o.data.polygons[i].loop_indices}
    original=metadata(o);before=co(o)
    assert smart_project_block(o,30000,**deps) is None
    preview=smart_project(o,args(o,ids),30000,preview=True,**deps)
    assert co(o)==before and metadata(o)==original
    done=smart_project(o,args(o,ids),30000,**deps)
    actual=co(o)
    assert preview['coordinates']==done['coordinates'] and metadata(o)==original
    assert all(actual[j]==before[j] for j in range(len(before)) if j not in selected)
    if hidden:
        try:smart_project(o,args(o,[5]),30000,**deps)
        except ValueError:pass
        else:raise AssertionError('selected hidden face accepted')
        assert metadata(o)==original and co(o)==actual
    r=make_cube('Independent native reference',override,shape,hidden)
    expected=oracle(r,ids,True,active=3)
    n=make_cube('No aspect reference',override,shape,hidden)
    without=oracle(n,ids,False,active=3)
    e=err(actual,expected,selected);aspect_delta=err(expected,without,selected)
    assert e<1e-6 and aspect_delta>.1,(e,aspect_delta)
    print('PASS aspect/native',override,shape,hidden,'error',e,'aspect delta',aspect_delta)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=57,y_subdivisions=57)
o=bpy.context.object;ids=list(range(len(o.data.polygons)))
assert len(ids)>2000 and len(o.data.loops)>12000
result=smart_project(o,args(o,ids,False),30000,**deps);got=co(o)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=57,y_subdivisions=57)
ref=bpy.context.object;expected=oracle(ref,ids,False)
assert result['selectedFaces']==len(ids) and err(got,expected,range(len(got)))<1e-6
print('PASS large valid native selection',len(ids),len(got),'corners, oracle error',err(got,expected,range(len(got))))
