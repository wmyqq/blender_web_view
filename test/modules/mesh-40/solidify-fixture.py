import bpy,bmesh,sys,json
from mathutils import Matrix
action,output,*args=sys.argv[sys.argv.index("--")+1:]
def add(name,coords,faces,edges=(),uv_enabled=True):
    m=bpy.data.meshes.new(name);m.from_pydata(coords,edges,faces);m.update()
    ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
    if uv_enabled:
        uv=m.uv_layers.new(name="Original UV")
        for loop in m.loops:
            co=m.vertices[loop.vertex_index].co;uv.uv[loop.index].vector=(co.x/4+.5,co.y/4+.5)
    for i in range(2):m.materials.append(bpy.data.materials.new(name+" Mat "+str(i)))
    for p in m.polygons:p.material_index=p.index%2
    m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
    return ob
def canon(obj):
    m=obj.data
    def pkey(i):return tuple(round(x,6) for x in m.vertices[i].co)
    def cycle(seq):
        return min(seq[i:]+seq[:i] for i in range(len(seq)))
    uv=m.uv_layers.active
    rows=[]
    for p in m.polygons:
        pts=tuple((pkey(m.loops[i].vertex_index),tuple(round(v,6) for v in uv.uv[i].vector)if uv else ())for i in p.loop_indices)
        rows.append((cycle(pts),p.material_index,p.use_smooth,p.select))
    bm=bmesh.new();bm.from_mesh(m);vol=bm.calc_volume(signed=True);manifold=all(e.is_manifold and e.is_contiguous for e in bm.edges);bm.free()
    return dict(vertices=sorted(pkey(v.index)for v in m.vertices),
                edges=sorted((sorted(pkey(i)for i in e.vertices),e.use_seam,e.use_edge_sharp)for e in m.edges),
                faces=sorted(rows),vol=round(vol,6),manifold=manifold,
                attrs=[(a.name,a.domain,a.data_type)for a in m.attributes if not a.name.startswith(".")],
                uv=[(u.name,u.active_render,u.active_clone)for u in m.uv_layers],
                mats=[x.name if x else None for x in m.materials],
                pointData=sorted((pkey(i),x.value)for i,x in enumerate(m.attributes["Authored point weight"].data))if m.attributes.get("Authored point weight") else None,
                faceData=sorted((cycle(tuple(pkey(i)for i in p.vertices)),m.attributes["Authored face tag"].data[p.index].value)for p in m.polygons)if m.attributes.get("Authored face tag") else None,
                cursor=list(bpy.context.scene.cursor.location),matrix=[list(row)for row in obj.matrix_world])
if action=="make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p=[(-2,-1,0),(0,-1,0),(2,-1,0),(-2,1,0),(0,1,0),(2,1,0)]
    faces=[(0,1,4,3),(1,2,5,4)]
    disc=add("Disc",p,faces)
    weights=disc.data.attributes.new("Authored point weight","FLOAT","POINT")
    for i,x in enumerate(weights.data):x.value=i*.25
    tags=disc.data.attributes.new("Authored face tag","INT","FACE")
    for i,x in enumerate(tags.data):x.value=40+i
    tri=add("Triangle",[(-1,-1,0),(1,-1,0),(0,1,0)],[(0,1,2)],uv_enabled=False)
    grid=add("Grid",[(x,y,0)for y in (-1,0,1)for x in (-1,0,1)],
        [(i,i+1,i+4,i+3) for i in (0,1,3,4)])
    rev=add("Reverse",p,[tuple(reversed(f))for f in faces])
    rev.matrix_world=Matrix.Translation((3,2,1))@Matrix.Rotation(.7,4,"X")@Matrix.Scale(2,4)
    add("Disconnected",p+[(5,-1,0),(6,-1,0),(6,1,0),(5,1,0)],faces+[(6,7,8,9)])
    add("Folded",p[:5]+[(2,1,.25)],faces)
    add("Loose",p+[(3,3,0)],faces)
    add("Closed",[(0,0,0),(1,0,0),(0,1,0),(0,0,1)],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)])
    add("Nonconvex",[(0,0,0),(2,0,0),(1,.5,0),(2,2,0),(0,2,0)],[(0,1,2,3,4)])
    hide=add("Hidden",p,faces);hide.data.vertices[1].hide=True
    mod=add("Modifier",p,faces);mod.modifiers.new("Original Solidify","SOLIDIFY")
    for ob in bpy.context.scene.objects:ob.select_set(False)
    disc.select_set(True);bpy.context.view_layer.objects.active=disc
    bpy.context.scene.cursor.location=(.25,.5,0)
    bpy.ops.wm.save_as_mainfile(filepath=output)
elif action=="oracle":
    rows=[]
    for name,t in [("Disc",.25),("Triangle",.1),("Grid",.1),("Reverse",.25)]:
        ob=bpy.data.objects[name]
        for o in bpy.context.scene.objects:o.select_set(o==ob)
        bpy.context.view_layer.objects.active=ob
        bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
        bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT")
        assert bpy.ops.mesh.solidify(thickness=t)=={"FINISHED"}
        bpy.ops.object.mode_set(mode="OBJECT")
        rows.append(dict(name=name,thickness=t,expected=canon(ob)))
    with open(output,"w")as f:json.dump(rows,f)
elif action=="stamp":
    with open(output,"w")as f:json.dump(canon(bpy.data.objects[args[0]]),f)
