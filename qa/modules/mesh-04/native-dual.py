"""Independent native Blender BMesh subdivide reference for this planar strip."""
import bpy, bmesh, sys

source, output=sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.open_mainfile(filepath=source)
ob=bpy.data.objects["Open_Quad_Strip"]
bm=bmesh.new()
try:
    bm.from_mesh(ob.data)
    vertical=[e for e in bm.edges if abs(e.verts[0].co.x-e.verts[1].co.x)<1e-7]
    assert len(vertical)==5
    bmesh.ops.subdivide_edges(bm,edges=vertical,cuts=2,use_grid_fill=True)
    bm.to_mesh(ob.data)
    ob.data.update()
finally:
    bm.free()
bpy.ops.wm.save_as_mainfile(filepath=output)
