"""Independent Blender operator parity on non-cube topology and UV flags."""
import pathlib, sys, math
import bpy
root = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(root/'server'/'modules'/x) for x in ('uv-01','uv-02','uv-11')]
from uv_read import uv_metadata
import uv_unwrap as tools
from smart_project import smart_project

vertices=[(0,0,0),(2,0,0),(2,1,0),(1,1,0),(1,2,0),(0,2,0),
          (2,0,1),(2,1,1),(4,0,0),(5,0,0),(4.8,1,0),(4,0,1)]
faces=[(0,1,2,3,4,5),(1,6,7,2),(8,9,10),(8,11,9)]
def mesh_object(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices,[],faces)
    m.update()
    o=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(o)
    layer=m.uv_layers.new(name='UVMap')
    other=m.uv_layers.new(name='Other')
    m.uv_layers.active_index=0
    for i in range(len(m.loops)):
        layer.uv[i].vector=(i*.17+2,(i%5)*.2-1)
        other.uv[i].vector=(i*.11,i*.04)
        layer.pin[i].value=(i%4==0)
        layer.vertex_selection[i].value=(i%3==1)
        layer.edge_selection[i].value=(i%2==0)
    return o
def co(o,n='UVMap'):return tuple(tuple(x.vector) for x in o.data.uv_layers[n].uv)
def flags(o):
    return tuple(tuple(x.value for x in a.data) for a in tools._flag_attributes(o.data,'UVMap'))
def activate(o):
    for s in bpy.context.selected_objects:s.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
def oracle(o,ids,kwargs):
    activate(o)
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.tool_settings.use_uv_select_sync=True
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    for f in o.data.polygons:f.select=f.index in ids
    bpy.ops.object.mode_set(mode='EDIT')
    assert bpy.ops.uv.smart_project(**kwargs)=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    return co(o)
cases=[
   ([0,2],40,.02,.15,'ADD','AXIS_ALIGNED',False,False),
   ([0,1,3],80,.025,.85,'FRACTION','AXIS_ALIGNED_X',True,True),
   ([0,1,2,3],66,.0,0,'SCALED','AXIS_ALIGNED_Y',True,False),
]
for i,(ids,angle,margin,weight,mm,rm,aspect,bounds) in enumerate(cases):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o=mesh_object('Source')
    baseline=co(o)
    other=co(o,'Other')
    original_flags=flags(o)
    signature=tools._signature(o.data)
    activate(o)
    args=dict(mode='f',ids=ids,uvMap='UVMap',angleLimit=angle,islandMargin=margin,areaWeight=weight,
              marginMethod=mm,rotateMethod=rm,correctAspect=aspect,scaleToBounds=bounds)
    deps=dict(uv_metadata=uv_metadata,uv_tools=tools)
    result=smart_project(o,args,30000,preview=True,**deps)
    assert co(o)==baseline and flags(o)==original_flags and co(o,'Other')==other
    applied=smart_project(o,args,30000,**deps)
    actual=co(o)
    selected={j for x in ids for j in o.data.polygons[x].loop_indices}
    assert applied['coordinates']==result['coordinates']
    assert all(actual[j]==baseline[j] for j in range(len(baseline)) if j not in selected)
    assert flags(o)==original_flags and co(o,'Other')==other and tools._signature(o.data)==signature
    ref=mesh_object('Reference')
    expected=oracle(ref,ids,dict(angle_limit=math.radians(angle),island_margin=margin,area_weight=weight,
        margin_method=mm,rotate_method=rm,correct_aspect=aspect,scale_to_bounds=bounds))
    err=max(abs(a-b) for j in selected for a,b in zip(actual[j],expected[j]))
    assert err<1e-6,(i,err)
    assert any(actual[j]!=baseline[j] for j in selected if original_flags[0][j])
    print(f'PASS variant {i+1}: {len(ids)} faces, {len(selected)} corners, {mm}/{rm}, native error {err:g}, pin flags unchanged')
