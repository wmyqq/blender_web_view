"""Three coplanar quads, including an asymmetric face and untouched neighbor."""
import json
import sys
import bmesh
import bpy

XY = [(0,0),(1,0),(3,0),(4,0),(0,1),(1,2),(3,1),(4,1)]
FACES = [(0,1,5,4),(1,2,6,5),(2,3,7,6)]


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new("Three panels")
    mesh.from_pydata([(x,y,0) for x,y in XY],[],FACES)
    mesh.update()
    obj=bpy.data.objects.new("Three panels",mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    uv=mesh.uv_layers.new(name="Panel UV")
    for i,face in enumerate(mesh.polygons):
        mesh.materials.append(bpy.data.materials.new("Paint "+str(i)))
        face.material_index=i
        face.select=i<2
        for j in face.loop_indices:
            x,y=XY[mesh.loops[j].vertex_index]
            uv.data[j].uv=(x/4+i,y/2)


def probe():
    create()
    bm=bmesh.new()
    try:
        bm.from_mesh(bpy.context.object.data)
        bm.faces.ensure_lookup_table()
        bm.verts.ensure_lookup_table()
        a,b,c=list(bm.faces)
        shared=bm.edges.get(tuple(bm.verts[i] for i in (1,5)))
        outside=bm.edges.get(tuple(bm.verts[i] for i in (2,6)))
        mode=bm.loops.layers.uv.active
        originals={(f.material_index,l.vert):tuple(l[mode].uv) for f in bm.faces for l in f.loops}
        result=bmesh.ops.poke(bm,faces=[a,b],offset=0,center_mode="MEAN_WEIGHTED",use_relative_offset=False)
        assert [len(bm.verts),len(bm.edges),len(bm.faces)]==[10,18,9]
        assert len(result["verts"])==2 and len(result["faces"])==8
        assert c.is_valid and c.material_index==2 and len(c.verts)==4
        assert shared.is_valid and sorted(f.material_index for f in shared.link_faces)==[0,1]
        assert outside.is_valid and sorted(f.material_index for f in outside.link_faces)==[1,2]
        assert all(tuple(l[mode].uv)==originals[f.material_index,l.vert] for f in bm.faces for l in f.loops
                   if l.vert not in result["verts"])
        assert sorted(f.material_index for f in result["faces"])==[0]*4+[1]*4
        centers=[list(v.co) for v in result["verts"]]
        center_uvs=[sorted(set(tuple(l[mode].uv) for l in v.link_loops)) for v in result["verts"]]
        assert all(len(values)==1 for values in center_uvs)
        print("MESH13",json.dumps({"counts":[10,18,9],"centers":centers,"centerUVs":center_uvs,
                                    "shared":len(shared.link_faces),"untouched":list(l.vert.index for l in c.loops)}))
    finally:
        bm.free()


def inspect():
    bm=bmesh.new()
    try:
        bm.from_mesh(bpy.data.objects["Three panels"].data)
        bm.verts.ensure_lookup_table()
        uv=bm.loops.layers.uv.active
        attrs_ok=True
        by_mat=[0,0,0]
        center_uvs=[set(),set()]
        for f in bm.faces:
            i=f.material_index
            by_mat[i]+=1
            for lp in f.loops:
                x,y,z=lp.vert.co
                u,v=lp[uv].uv
                attrs_ok &= abs(u-(x/4+i))<2e-6 and abs(v-y/2)<2e-6 and z==0
                if lp.vert.index>=8 and i<2:
                    center_uvs[i].add((u,v))
        seam=bm.edges.get((bm.verts[1],bm.verts[5]))
        seam_uvs=sorted((lp.vert.index,round(lp[uv].uv[0],6))
                        for f in seam.link_faces for lp in f.loops if lp.vert.index in (1,5))
        untouched=[f for f in bm.faces if f.material_index==2][0]
        print("MESH13",json.dumps({
            "counts":[len(bm.verts),len(bm.edges),len(bm.faces)],
            "centers":sorted(list(v.co) for v in bm.verts if v.index>=8),
            "outer":[list(v.co) for v in bm.verts if v.index<8],
            "selected":sorted(f.index for f in bm.faces if f.select),
            "fanIds":sorted(f.index for f in bm.faces if f.material_index<2),
            "materials":by_mat,"attrsOK":attrs_ok,"seamUVs":seam_uvs,
            "centerUVCounts":list(map(len,center_uvs)),
            "untouched":[lp.vert.index for lp in untouched.loops],
        }))
    finally:
        bm.free()


if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:]
    if args==["probe"]:
        probe()
    elif args==["inspect"]:
        inspect()
    elif len(args)==2 and args[0]=="create":
        create()
        bad=bpy.context.object.copy()
        bad.data=bad.data.copy()
        bad.name="Mixed planar and nonplanar"
        bad.data.vertices[7].co.z=0.5
        bad.location.y=4
        bpy.context.collection.objects.link(bad)
        bpy.ops.wm.save_as_mainfile(filepath=args[1])
    else:
        raise ValueError(args)
