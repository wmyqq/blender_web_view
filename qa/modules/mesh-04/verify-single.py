import bpy,sys,math
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
mesh=bpy.data.objects['Open_Quad_Strip'].data
assert (len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) == (15,22,8)
assert all(len(f.vertices)==4 for f in mesh.polygons)
ys=sorted(set(round(v.co.y,6) for v in mesh.vertices))
assert len(ys)==3 and abs(ys[1])==.5,ys
for f in mesh.polygons:
    cx=sum(mesh.vertices[i].co.x for i in f.vertices)/4
    assert f.material_index == math.floor(cx+2)%2
    for i in f.loop_indices:
        x,y,_=mesh.vertices[mesh.loops[i].vertex_index].co
        u,v=mesh.uv_layers['FixtureUV'].data[i].uv
        assert abs(u-(x+2)/4)<1e-6 and abs(v-(y+1)/2)<1e-6, ((u,v),(x,y))
print("verified",ys)
