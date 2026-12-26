import pathlib, sys, tempfile, os
import bpy
root = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(root/'server'/'modules'/x) for x in ('uv-01','uv-02','uv-11')]
from uv_read import uv_metadata
import uv_unwrap as tools
from smart_project import smart_project
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add()
ob = bpy.context.object
mesh = ob.data
mesh.uv_layers.new(name='Other')
mesh.uv_layers.active_index = 0
name = mesh.uv_layers.active.name
for i in range(len(mesh.loops)):
    mesh.uv_layers.active.uv[i].vector = (i*.1, (i%4)*.2 + (i//4)*.1)
    mesh.uv_layers['Other'].uv[i].vector = (i*.3, i*.2)
mesh.update()
def uv(n): return tuple(tuple(u.vector) for u in ob.data.uv_layers[n].uv)
base, other = uv(name), uv('Other')
sig = tools._signature(mesh)
ids = [0,1,3]
args = dict(mode='f',ids=ids,uvMap=name,angleLimit=66,islandMargin=.02,areaWeight=.1,
            marginMethod='SCALED',rotateMethod='AXIS_ALIGNED_Y',correctAspect=False,scaleToBounds=False)
kwargs = dict(uv_metadata=uv_metadata,uv_tools=tools)
result = smart_project(ob,args,30000,preview=True,**kwargs)
assert uv(name)==base and uv('Other')==other and result['changedLoops']>0
print('PASS preview preserves both maps',result['changedLoops'])
result2=smart_project(ob,args,30000,**kwargs)
assert result2['coordinates']==result['coordinates']
selected={i for j in ids for i in mesh.polygons[j].loop_indices}
after=uv(name)
assert all(after[i]==base[i] for i in range(len(base)) if i not in selected)
assert uv('Other')==other and tools._signature(mesh)==sig
print('PASS selected corners only, geometry and second map unchanged')
for bad in [dict(args, angleLimit=91),dict(args, ids=[0,0]),dict(args,uvMap='wrong')]:
    try: smart_project(ob,bad,30000,**kwargs)
    except ValueError: pass
    else: raise AssertionError('bad request accepted')
    assert uv(name)==after and uv('Other')==other
print('PASS invalid params, duplicate IDs, stale map do not mutate')
with tempfile.TemporaryDirectory() as d:
    p=os.path.join(d,'native.blend')
    bpy.ops.wm.save_as_mainfile(filepath=p)
    bpy.ops.wm.open_mainfile(filepath=p)
    ob=bpy.context.object
    assert uv(name)==after and uv('Other')==other and tools._signature(ob.data)==sig
print('PASS native save and reopen')
# Independent native reference: create geometry and UV values from scratch,
# not using the tested scratch adapter or its BMesh selection path.
refmesh=bpy.data.meshes.new('OracleMesh')
refmesh.from_pydata([tuple(v.co) for v in ob.data.vertices],[],
                    [tuple(f.vertices) for f in ob.data.polygons])
refmesh.update()
ref=bpy.data.objects.new('Oracle',refmesh)
bpy.context.scene.collection.objects.link(ref)
refmesh.uv_layers.new(name=name)
for i,v in enumerate(base): refmesh.uv_layers.active.uv[i].vector=v
for o in bpy.context.selected_objects: o.select_set(False)
ref.select_set(True)
bpy.context.view_layer.objects.active=ref
bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
bpy.context.scene.tool_settings.use_uv_select_sync=True
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='DESELECT')
bpy.ops.object.mode_set(mode='OBJECT')
for f in refmesh.polygons: f.select=f.index in ids
bpy.ops.object.mode_set(mode='EDIT')
import math
assert bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.02,
    area_weight=.1,margin_method='SCALED',rotate_method='AXIS_ALIGNED_Y',
    correct_aspect=False,scale_to_bounds=False)=={'FINISHED'}
bpy.ops.object.mode_set(mode='OBJECT')
oracle=tuple(tuple(u.vector) for u in refmesh.uv_layers.active.uv)
assert max(abs(a-b) for i in selected for a,b in zip(oracle[i],after[i]))<1e-6
print('PASS independent native Smart Project oracle for all selected corners')
