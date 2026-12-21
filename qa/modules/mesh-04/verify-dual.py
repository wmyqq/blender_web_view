"""Verify a saved two-cut strip, including corner-domain seams; read only."""
import bpy, sys

bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
mesh=bpy.data.objects["Open_Quad_Strip"].data
assert (len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) == (20,31,12)
assert all(len(f.vertices)==4 for f in mesh.polygons)
rows=(-1.,-1/3,1/3,1.)
near=lambda a,b: abs(a-b)<1e-6
assert all(sum(near(v.co.y,y) for v in mesh.vertices)==5 for y in rows)
verts={tuple(v.co) for v in mesh.vertices}
assert len(verts)==20
def index(coords):
    x,y,z=coords
    assert near(z,0) and near(x,round(x)) and -2<=round(x)<=2
    return round(x), next(i for i,t in enumerate(rows) if near(y,t))
tiles=set()
for face in mesh.polygons:
    corners={(index(mesh.vertices[i].co)) for i in face.vertices}
    col=min(x for x,_ in corners)+2
    band=min(y for _,y in corners)
    assert corners == {(col-2+x,band+y) for x in (0,1) for y in (0,1)}
    tiles.add((col,band))
    assert face.material_index==col%2
    for loop in face.loop_indices:
        x,y,_=mesh.vertices[mesh.loops[loop].vertex_index].co
        u,v=mesh.uv_layers["FixtureUV"].data[loop].uv
        assert near(u,(col+.1+.8*(x-(col-2)))/4)
        assert near(v,(1-y)/2 if col%2 else (y+1)/2)
assert tiles=={(x,y) for x in range(4) for y in range(3)}
print("Verified two rows, 12 source tiles, corner UV seams and face materials.")
