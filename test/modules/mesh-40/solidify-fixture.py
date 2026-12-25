import bpy,bmesh,sys,json
from mathutils import Matrix
action,output,*args=sys.argv[sys.argv.index("--")+1:]
IS53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def flags(mesh,selected):
    loops={i for f in mesh.polygons if f.index in selected for i in f.loop_indices}
    for key,domain in SHARED.items():
        a=mesh.attributes.get(key) or mesh.attributes.new(key,'BOOLEAN',domain)
        assert a.domain==domain and a.data_type=='BOOLEAN'
        for i,x in enumerate(a.data):x.value=i in (selected if domain=='FACE' else loops)
def uv_at(mesh,uv,i):
    if IS53:return tuple(mesh.attributes[uv.name].data[i].vector)
    return tuple(uv.uv[i].vector)
def uv_flag(mesh,name,i):
    a=mesh.attributes.get(name)
    if a is None:return False
    return a.data[i].value
def pin_at(mesh,uv,i):
    if IS53:return uv_flag(mesh,'.pn.'+uv.name,i)
    return uv.pin[i].value
def add(name,coords,faces,edges=(),uv_enabled=True):
    m=bpy.data.meshes.new(name);m.from_pydata(coords,edges,faces);m.update()
    ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
    if uv_enabled:
        uv=m.uv_layers.new(name="Original UV")
        for loop in m.loops:
            co=m.vertices[loop.vertex_index].co
            if IS53:m.attributes[uv.name].data[loop.index].vector=(co.x/4+.5,co.y/4+.5)
            else:uv.uv[loop.index].vector=(co.x/4+.5,co.y/4+.5)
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
        pts=tuple((pkey(m.loops[i].vertex_index),tuple(round(v,6) for v in uv_at(m,uv,i))if uv else ())for i in p.loop_indices)
        rows.append((cycle(pts),p.material_index,p.use_smooth,p.select))
    bm=bmesh.new();bm.from_mesh(m);vol=bm.calc_volume(signed=True);manifold=all(e.is_manifold and e.is_contiguous for e in bm.edges);bm.free()
    exact_coords=[tuple(v.co)for v in m.vertices]
    ekeys=[tuple(sorted(exact_coords[i]for i in e.vertices))for e in m.edges]
    fkeys=[cycle(tuple(exact_coords[i]for i in p.vertices))for p in m.polygons]
    corners=[None]*len(m.loops)
    for p in m.polygons:
        for i in p.loop_indices:corners[i]=(fkeys[p.index],exact_coords[m.loops[i].vertex_index])
    domains={"POINT":exact_coords,"EDGE":ekeys,"FACE":fkeys,"CORNER":corners}
    attrs={}
    fields={"BOOLEAN":"value","FLOAT":"value","INT":"value","INT8":"value","FLOAT2":"vector","FLOAT_VECTOR":"vector","FLOAT_COLOR":"color","BYTE_COLOR":"color_srgb","INT32_2D":"value"}
    for a in m.attributes:
        if a.name in ("position",".edge_verts",".corner_vert",".corner_edge"):continue
        values=[]
        for key,v in zip(domains[a.domain],a.data):
            raw=getattr(v,fields[a.data_type])
            values.append((key,list(raw) if hasattr(raw,'__len__') else raw))
        attrs[a.name]=[a.domain,a.data_type,sorted(values)]
    side_uv=[]
    if uv:
        for p in m.polygons:
            if len({round(m.vertices[v].co.z,6) for v in p.vertices})<=1:continue
            pts=[uv_at(m,uv,i)for i in p.loop_indices]
            area=abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(pts,pts[1:]+pts[:1]))/2)
            side_uv.append((fkeys[p.index],area))
    return dict(exactCoords=sorted(exact_coords),exactAttrs=attrs,
                selectedVertices=sorted(exact_coords[v.index]for v in m.vertices if v.select),
                selectedEdges=sorted(ekeys[e.index]for e in m.edges if e.select),
                sideUVAreas=sorted(side_uv),
                attrRole=m.attributes.active.name if m.attributes.active else None,
                vertices=sorted(pkey(v.index)for v in m.vertices),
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
    if IS53:
        # Add an explicitly authored false group, and a true old source
        # selection that native solidify must never silently erase.
        false_disc=add("False shared",p,faces);flags(false_disc.data,set())
        true_disc=add("Selected UV source",p,faces);flags(true_disc.data,{0,1})
        for ob in (disc,false_disc,true_disc):
            u=ob.data.uv_layers[0].name
            pin=ob.data.attributes.new('.pn.'+u,'BOOLEAN','CORNER')
            assert pin.name=='.pn.'+u
            for i,v in enumerate(pin.data):v.value=i%3==0
        assert all(k not in disc.data.attributes for k in SHARED)
    rev.matrix_world=Matrix.Translation((3,2,1))@Matrix.Rotation(.7,4,"X")@Matrix.Scale(2,4)
    add("Disconnected",p+[(5,-1,0),(6,-1,0),(6,1,0),(5,1,0)],faces+[(6,7,8,9)])
    add("Folded",p[:5]+[(2,1,.25)],faces)
    add("Loose",p+[(3,3,0)],faces)
    for name in ("Closed","Closed full"):add(name,[(0,0,0),(1,0,0),(0,1,0),(0,0,1)],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)])
    add("Nonconvex",[(0,0,0),(2,0,0),(1,.5,0),(2,2,0),(0,2,0)],[(0,1,2,3,4)])
    large=add("Large subset",[(x,y,0) for y in range(4) for x in range(5)],
              [(i,i+1,i+6,i+5) for i in range(14) if i%5!=4])
    # Different donor values at each face corner, including unselected neighbors.
    for domain in ("POINT","EDGE","FACE","CORNER"):
        attr=large.data.attributes.new("Authored "+domain,"INT",domain)
        for i,v in enumerate(attr.data):v.value=i+20
    u=large.data.uv_layers[0]
    if not IS53:
        for i,d in enumerate(u.uv):d.vector=(i/64,i/32);u.pin[i].value=i%3==0
    hide=add("Hidden",p,faces);hide.data.vertices[1].hide=True
    mod=add("Modifier",p,faces);mod.modifiers.new("Original Solidify","SOLIDIFY")
    for ob in bpy.context.scene.objects:ob.select_set(False)
    disc.select_set(True);bpy.context.view_layer.objects.active=disc
    bpy.context.scene.cursor.location=(.25,.5,0)
    bpy.ops.wm.save_as_mainfile(filepath=output)
elif action=="oracle":
    rows=[]
    cases=[("Disc",.25,None),("Triangle",.1,None),("Grid",.1,None),("Reverse",.25,None),
           ("Large subset",.1,[4,5]),("Folded",-.15,[0,1]),("Nonconvex",-.2,[0]),
           ("Disconnected",.1,[0,2]),("Closed",.1,[0]),("Closed full",.1,None),("Loose",.1,[0])]
    if IS53:cases.extend([("False shared",.25,None),("Selected UV source",.25,None)])
    for name,t,ids in cases:
        ob=bpy.data.objects[name]
        for o in bpy.context.scene.objects:o.select_set(o==ob)
        bpy.context.view_layer.objects.active=ob
        before_attr=ob.data.attributes.active.name if ob.data.attributes.active else None
        before_shared={k:sum(r.value for r in ob.data.attributes[k].data) if k in ob.data.attributes else None for k in SHARED} if IS53 else None
        bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
        ids=list(range(len(ob.data.polygons))) if ids is None else ids
        bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.object.mode_set(mode="OBJECT")
        for poly in ob.data.polygons:poly.select=poly.index in ids
        bpy.ops.object.mode_set(mode="EDIT")
        assert bpy.ops.mesh.solidify(thickness=t)=={"FINISHED"}
        bpy.ops.object.mode_set(mode="OBJECT")
        ob.data.attributes.active=ob.data.attributes.get(before_attr) if before_attr else None
        row=dict(name=name,thickness=t,ids=ids,expected=canon(ob))
        if IS53:
            row["version"]=list(bpy.app.version)
            row["sharedBefore"]=before_shared
            row["sharedAfter"]={k:sum(r.value for r in ob.data.attributes[k].data) if k in ob.data.attributes else None for k in SHARED}
        rows.append(row)
    with open(output,"w")as f:json.dump(rows,f)
elif action=="stamp":
    with open(output,"w")as f:json.dump(canon(bpy.data.objects[args[0]]),f)
