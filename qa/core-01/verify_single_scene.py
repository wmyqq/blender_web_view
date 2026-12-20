"""Compare synthetic start, browser-saved and browser-reopened single-hole board."""
import sys
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

assert bpy.app.background and bpy.app.version == (5, 3, 1)
assert bpy.app.build_hash == b"6dba84d904e6"
start, saved, reopened = map(Path, sys.argv[sys.argv.index("--") + 1 :])
assert saved.read_bytes() == reopened.read_bytes(), "Import must preserve the downloaded input bytes"
def load(file):
    assert bpy.ops.wm.open_mainfile(filepath=str(file.resolve()), use_scripts=False) == {"FINISHED"}
    return tuple(bpy.data.objects[name] for name in ("Open_Base", "Plain_Cutter"))
def coords(obj):
    return tuple(tuple(v.co) for v in obj.data.vertices)

board, cutter = load(start)
base = coords(board)
cutter_initial = coords(cutter), tuple(cutter.location)
assert len(base) == 8 and not board.modifiers
for file in (saved, reopened):
    board, cutter = load(file)
    assert (len(board.data.vertices), len(board.data.edges), len(board.data.polygons)) == (12, 20, 9)
    assert all(len(p.vertices) == 4 for p in board.data.polygons)
    diff = [(i, Vector(end) - Vector(begin)) for i, (begin, end) in enumerate(zip(base, coords(board))) if begin != end]
    assert len(diff) == 1 and diff[0][0] == 7 and (diff[0][1] - Vector((0.1, 0, 0))).length < 1e-6, diff
    assert [m.type for m in board.modifiers] == ["MIRROR", "BOOLEAN"]
    mirror, boolean = board.modifiers
    assert tuple(mirror.use_axis) == (True, False, False) and mirror.use_mirror_merge
    assert boolean.operation == "DIFFERENCE" and boolean.solver == "EXACT" and boolean.object == cutter
    assert (coords(cutter), tuple(cutter.location)) == cutter_initial and cutter.hide_get() and cutter.hide_render
    evaluated = board.evaluated_get(bpy.context.evaluated_depsgraph_get())
    for mesh, raw in ((board.data, True), (evaluated.data, False)):
        bm = bmesh.new()
        try:
            bm.from_mesh(mesh)
            if raw:
                seam = [edge for edge in bm.edges if edge.is_boundary]
                assert len(seam) == 4 and all(abs(v.co.x) < 1e-7 for e in seam for v in e.verts)
            else:
                assert (len(bm.verts), len(bm.edges), len(bm.faces)) == (32, 54, 22)
                assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
                assert all(v.is_manifold and not v.is_wire for v in bm.verts)
        finally:
            bm.free()
    for x,y,z,dz,hit in ((.55,0,4,-1,False),(.55,0,-4,1,False),(-.55,0,4,-1,True),(.55,.55,4,-1,True)):
        assert evaluated.ray_cast(Vector((x,y,z)), Vector((0,0,dz)))[0] == hit
    print("PASS", file.name, "raw 12/20/9, closed evaluated 32/54/22, both directions through-hole")
