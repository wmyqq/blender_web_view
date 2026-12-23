"""Synthetic native edge rotation witnesses (not user geometry)."""
import json
import sys
import bpy
import bmesh

SHAPES = {
    "Triangles": ([(0,0),(2,0),(2,2),(0,2)], [(0,1,2),(0,2,3)], (0,2)),
    "Quads": ([(0,0),(1,0),(2,0),(2,1),(1,1),(0,1)], [(0,1,4,5),(1,2,3,4)], (1,4)),
}


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (name, (xy, faces, seam)) in enumerate(SHAPES.items()):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x,y,0) for x,y in xy], [], faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location.x = i*3
        uv = mesh.uv_layers.new(name="UVMap")
        for p in mesh.polygons:
            for l in p.loop_indices:
                uv.data[l].uv = xy[mesh.loops[l].vertex_index]
        for e in mesh.edges:
            e.select = tuple(sorted(e.vertices)) == seam
        if not i:
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)


def add_negatives():
    tri_xy, tri_faces, _ = SHAPES["Triangles"]
    for i, name in enumerate(("Degenerate", "Double Material", "UV Seam", "Duplicate Edge")):
        xy, faces = ([(0,0),(0,1),(-1,0),(1,0)],[(0,1,2),(1,0,3)]) if i==0 else (tri_xy, tri_faces)
        extra = [(1,3)] if name=="Duplicate Edge" else []
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(x,y,0) for x,y in xy],extra,faces)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.location=(3*i,5,0)
        if name=="Double Material":
            for mat in ("Witness A","Witness B"):
                mesh.materials.append(bpy.data.materials.new(mat))
            mesh.polygons[1].material_index=1
        if name=="UV Seam":
            tex=mesh.uv_layers.new(name="UVMap")
            for face in mesh.polygons:
                for corner in face.loop_indices:
                    x,y=xy[mesh.loops[corner].vertex_index]
                    tex.data[corner].uv=(x+face.index/2,y)


def inspect(name):
    mesh=bpy.data.objects[name].data
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        uv=bm.loops.layers.uv.active
        interior=sorted(tuple(sorted(v.index for v in e.verts)) for e in bm.edges if e.is_manifold)
        selected=sorted(tuple(sorted(v.index for v in e.verts)) for e in bm.edges if e.select)
        uv_ok=bool(uv) and all(tuple(l[uv].uv)==tuple(l.vert.co)[:2] for f in bm.faces for l in f.loops)
        print("MESH12",json.dumps({"interior":interior,"selected":selected,"uvOK":uv_ok,
                "faceSizes":sorted(len(f.verts) for f in bm.faces),
                "areas":sorted(f.calc_area() for f in bm.faces),
                "materials":sorted(f.material_index for f in bm.faces)}))
    finally:
        bm.free()


def probe():
    create()
    result = {}
    for name, (_, _, seam) in SHAPES.items():
        by_direction = []
        for ccw in (False,True):
            bm=bmesh.new()
            try:
                bm.from_mesh(bpy.data.objects[name].data)
                e=next(e for e in bm.edges if tuple(sorted(v.index for v in e.verts))==seam)
                rotated=bmesh.ops.rotate_edges(bm,edges=[e],use_ccw=ccw)["edges"]
                assert len(rotated)==1
                got=tuple(sorted(v.index for v in rotated[0].verts))
                assert got!=seam
                assert len(rotated[0].link_faces)==2
                uv=bm.loops.layers.uv.active
                assert all(tuple(l[uv].uv)==tuple(l.vert.co)[:2] for f in bm.faces for l in f.loops)
                by_direction.append(got)
            finally:
                bm.free()
        result[name]=by_direction
    assert result == {"Triangles":[(1,3),(1,3)], "Quads":[(0,3),(2,5)]}, result
    print("MESH12",json.dumps(result))


if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:]
    if args==["probe"]:
        probe()
    elif len(args)==2 and args[0]=="inspect":
        inspect(args[1])
    elif len(args)==2 and args[0]=="create":
        create()
        add_negatives()
        bpy.ops.wm.save_as_mainfile(filepath=args[1])
    else:
        raise ValueError(args)
