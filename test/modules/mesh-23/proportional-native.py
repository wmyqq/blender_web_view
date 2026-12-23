"""Focused native bounds / no-op / scratch identity tests, optional timing."""
import math,sys,time,statistics
from pathlib import Path
import bpy
from mathutils import Matrix
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"server/modules/mesh-23"))
from proportional_move import proportional_move_block, proportional_preview, proportional_move

bpy.ops.wm.read_factory_settings(use_empty=True)
def add(name,coords,edges=(),faces=()):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords,edges,faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    return ob
def editable(ob):
    return (ob.library is None and ob.data.library is None and ob.data.users==1
            and not ob.data.shape_keys and not ob.override_library)
def scope(obj):
    return {"editable":editable,"selectable":obj in bpy.context.selectable_objects,"limit":30000}
def require_reject(callback,pattern):
    try:callback()
    except ValueError as e:assert pattern in str(e),(pattern,str(e))
    else:raise AssertionError("unexpected acceptance "+pattern)
def records():
    return (bpy.context.scene.name,bpy.context.mode,
            bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
            tuple(o.name for o in bpy.context.selected_objects),
            len(bpy.data.objects),len(bpy.data.meshes),len(bpy.data.scenes))

square=[(0,0,0),(1,0,0),(1,1,0),(0,1,0)]
o=add("Native Focus",square,faces=[(0,1,2,3)])
bpy.context.view_layer.objects.active=o;o.select_set(True)
data={"ids":[0],"radius":2,"connected":True}
source_o=records()
schema={(a.name,a.domain,a.data_type) for a in o.data.attributes}
r=proportional_preview(o,data,**scope(o))
assert r["weights"][0]==1 and math.isclose(r["weights"][2],.20710678,abs_tol=1e-6)
assert records()==source_o and {(a.name,a.domain,a.data_type) for a in o.data.attributes}==schema
assert [tuple(v.co) for v in o.data.vertices]==square
# An evaluated ID never enters editable scratch admission.
evaluated=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
assert evaluated.is_evaluated
assert proportional_move_block(evaluated,editable=lambda _:True,selectable=True,limit=30000)
bad=add("Bad typed hide",square,faces=[(0,1,2,3)])
bad.data.attributes.new(".hide_vert","FLOAT","POINT")
assert "隐藏" in proportional_move_block(bad,**scope(bad))
require_reject(lambda:proportional_preview(bad,data,**scope(bad)),"隐藏")
# Actual supported Float32 source coordinates can produce no displacement.
small=add("No native move",[(98+x,98+y,98+z) for x,y,z in square],faces=[(0,1,2,3)])
before=[tuple(v.co) for v in small.data.vertices]
state=records()
require_reject(lambda:proportional_move(small,{**data,"delta":[1e-10,0,0]},**scope(small)),"没有可保存")
assert records()==state and [tuple(v.co) for v in small.data.vertices]==before
# All three native tool settings are blocked, never silently changed.
settings=bpy.context.scene.tool_settings
for field in ("use_mesh_automerge","use_transform_correct_face_attributes","use_snap","use_snap_align_rotation"):
    setattr(settings,field,True)
    assert "关闭" in proportional_move_block(o,**scope(o))
    require_reject(lambda:proportional_preview(o,data,**scope(o)),"关闭")
    assert getattr(settings,field) is True
    setattr(settings,field,False)

old_pivot=settings.transform_pivot_point
settings.transform_pivot_point="INDIVIDUAL_ORIGINS"
assert "枢轴" in proportional_move_block(o,**scope(o))
require_reject(lambda:proportional_preview(o,data,**scope(o)),"枢轴")
settings.transform_pivot_point=old_pivot
too_many=add("Too Many",[(i*.001,0,0) for i in range(10001)])
assert "10000" in proportional_move_block(too_many,**scope(too_many))
require_reject(lambda:proportional_preview(too_many,data,**scope(too_many)),"10000")
# Nontrivial native transform/matrix, no source touch during timing.
for n in (32,100):
    points=[(i*.02,j*.02,0) for j in range(n) for i in range(n)]
    faces=[(i+j*n,i+1+j*n,i+1+(j+1)*n,i+(j+1)*n)
           for j in range(n-1) for i in range(n-1)]
    grid=add("Grid "+str(n),points,faces=faces)
    grid.matrix_world=Matrix.Translation((1,2,0))@Matrix.Rotation(.3,4,"Z")@Matrix.Diagonal((2,.5,1,1))
    bpy.context.view_layer.update()
    args=scope(grid)
    state=records();source=[tuple(v.co) for v in grid.data.vertices]
    bounds=[];connected={False:[],True:[]}
    for _ in range(3):
        start=time.perf_counter()
        assert proportional_move_block(grid,**args) is None
        bounds.append((time.perf_counter()-start)*1000)
        for flag in (False,True):
            start=time.perf_counter()
            result=proportional_preview(grid,{"ids":[n*n//2],"radius":.5,"connected":flag},**args)
            connected[flag].append((time.perf_counter()-start)*1000)
            assert result["vertexCount"]==n*n and result["weights"][n*n//2]==1
            assert all(0<=w<=1 for w in result["weights"])
            assert records()==state
    assert [tuple(v.co) for v in grid.data.vertices]==source
    print("MESH23 PRODUCT TIMING",n*n,"block median ms",round(statistics.median(bounds),3),
          "preview native median ms",{str(k):round(statistics.median(v),3) for k,v in connected.items()})
print("MESH23_PRODUCT_NATIVE_PASS",bpy.app.version_string)
