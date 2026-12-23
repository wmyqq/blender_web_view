"""Direct native Grid Fill admission and bounded operation sizing probes."""
import bpy,sys,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"server/modules/mesh-25"))
from grid_fill import grid_fill_block,apply_grid_fill

bpy.ops.wm.read_factory_settings(use_empty=True)
def rectangle(n):
    return ([(-1+2*i/n,-1,0) for i in range(n)]+
            [(1,-1+2*i/n,0) for i in range(n)]+
            [(1-2*i/n,1,0) for i in range(n)]+
            [(-1,1-2*i/n,0) for i in range(n)])

def object_mesh(name,coords,edges,faces=()):
    m=bpy.data.meshes.new(name);m.from_pydata(coords,edges,faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    return o

def loop_edges(n):return [(i,(i+1)%n) for i in range(n)]
def args(o):
    return dict(editable=lambda x:x.data.users==1 and not x.data.shape_keys and x.library is None,
                selectable=o in bpy.context.selectable_objects,limit=30000)
control=object_mesh("Unchanged active",[(5,5,0)],[])
bpy.context.view_layer.objects.active=control;control.select_set(True)
for n in (8,16,32):
    coords=rectangle(n);e=loop_edges(len(coords));o=object_mesh("Native "+str(n),coords,e)
    data={"mode":"e","ids":list(range(len(coords))),"anchorVertex":0,"span":n,"offset":0,"simple":False}
    scope=args(o);start=time.perf_counter()
    result=apply_grid_fill(o,data,**scope)
    elapsed=(time.perf_counter()-start)*1000
    assert len(result["faces"])==n*n and len(result["vertices"])==(n-1)*(n-1)
    assert len(result["edges"])==2*n*n-2*n
    assert bpy.context.view_layer.objects.active==control and tuple(bpy.context.selected_objects)==(control,)
    print("MESH25 GRID BUDGET",4*n,"rim",n*n,"new quads",round(elapsed,2),"ms")
    bpy.data.objects.remove(o,do_unlink=True)

# Actual evaluated native object cannot pass selection guard even if a
# caller claims editable.
ev=control.evaluated_get(bpy.context.evaluated_depsgraph_get())
assert ev.is_evaluated
assert grid_fill_block(ev,editable=lambda _:True,selectable=True,limit=30000)
# Attribute types not proven by the native BMesh conversion are blocked.
pts=rectangle(2)
o=object_mesh("Unsupported generic",pts,loop_edges(8))
o.data.attributes.new("Unverified string","STRING","POINT")
reason=grid_fill_block(o,**args(o))
assert reason and "属性" in reason
# Native safety request on weak driver reference to mesh.
target=object_mesh("Weak owner target",pts,loop_edges(8))
observer=object_mesh("Weak driver owner",[(5,5,5)],[])
driver=observer.driver_add("location",0).driver
var=driver.variables.new();var.name="external";var.targets[0].id_type="MESH";var.targets[0].id=target.data
var.targets[0].data_path="use_mirror_x";driver.expression="external"
assert observer in bpy.data.user_map(subset={target.data}).get(target.data)
before=(len(target.data.vertices),len(target.data.edges),len(target.data.polygons))
try:apply_grid_fill(target,{"mode":"e","ids":list(range(8)),"anchorVertex":0,"span":2,"offset":0,"simple":False},**args(target))
except ValueError as ex:assert "外部引用" in str(ex)
else:raise AssertionError("external consumer accepted")
assert (len(target.data.vertices),len(target.data.edges),len(target.data.polygons))==before
print("MESH25_PRODUCT_NATIVE_PASS",bpy.app.version_string)
