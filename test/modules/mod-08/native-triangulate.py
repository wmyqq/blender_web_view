import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server/modules/mod-08"))
from triangulate import configure_triangulate, triangulate_preview_block

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Cage")
mesh.from_pydata([(0,0,0),(3,0,0),(2,1,0),(0,2,0),(5,0,0),(7,0,0),(8,1,0),(6,2,0),(5,1,0)],
                 [], [(0,1,2,3),(4,5,6,7,8)])
mesh.update()
obj = bpy.data.objects.new("Workpiece", mesh)
bpy.context.collection.objects.link(obj)

def fails(fn):
    try:
        fn()
    except ValueError:
        return
    raise AssertionError("expected ValueError")

def baked():
    bpy.context.view_layer.update()
    m = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    diag = {tuple(sorted(e.vertices)) for e in m.edges} & {(0,2),(1,3)}
    return len(m.vertices), len(m.edges), tuple(len(p.vertices) for p in m.polygons), diag

def edit(**settings):
    return configure_triangulate(obj, {"method":"update","modifier":mod.name,"settings":settings}, evaluate_limit=100)

fails(lambda: configure_triangulate(obj, {"method":"add"}, evaluate_limit=11))
assert len(obj.modifiers) == 0
mod = configure_triangulate(obj, {"method":"add"}, evaluate_limit=12)
assert (mod.quad_method, mod.ngon_method, mod.min_vertices, mod.show_render) == ("SHORTEST_DIAGONAL","BEAUTY",4,True)
fails(lambda: configure_triangulate(obj, {"method":"add"}))
assert baked()[:3] == (9,12,(3,3,3,3,3))
mod.show_render = False
edit(quadMethod="FIXED")
assert baked()[3] == {(0,2)}
edit(quadMethod="FIXED_ALTERNATE")
assert baked()[3] == {(1,3)}
edit(minVertices=5, ngonMethod="CLIP")
assert baked()[:2] == (9,11) and sorted(baked()[2]) == [3,3,3,4], baked()
fails(lambda: edit(minVertices=5))
fails(lambda: edit(minVertices=True, quadMethod="BEAUTY"))
fails(lambda: edit(showRender=True))
assert mod.quad_method == "FIXED_ALTERNATE" and not mod.show_render
array = obj.modifiers.new("Array", "ARRAY")
assert triangulate_preview_block(obj,100)
edit(showViewport=False)
assert triangulate_preview_block(obj,100) is None
fails(lambda: edit(showViewport=True))
assert not mod.show_viewport and not mod.show_render
obj.modifiers.remove(array)
assert baked()[:3] == (9,9,(4,5))
assert tuple(len(p.vertices) for p in obj.data.polygons) == (4,5)
print("NATIVE_TRIANGULATE_OK")
