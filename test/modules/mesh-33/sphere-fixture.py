import bpy,bmesh,sys,json
from mathutils import Matrix,Vector
action,output,*args=sys.argv[sys.argv.index("--")+1:]
def add(name,points,faces):
    m=bpy.data.meshes.new(name);m.from_pydata(points,[],faces);m.update()
    ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
    uv=m.uv_layers.new(name="Original UV")
    for i in range(len(m.loops)):uv.uv[i].vector=(i/16,i/32)
    m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
    ma=bpy.data.materials.new(name+" material");m.materials.append(ma)
    m.vertices[0].select=True
    return ob
def stamp(ob):
    m=ob.data
    return {"coords":[list(v.co) for v in m.vertices],"select":[v.select for v in m.vertices],
        "edge":[[list(e.vertices),e.use_seam,e.use_edge_sharp,e.select] for e in m.edges],
        "faces":[[list(p.vertices),p.material_index,p.select] for p in m.polygons],
        "uv":[list(x.vector) for x in m.uv_layers[0].uv],
        "matrix":[list(x) for x in ob.matrix_world],"cursor":list(bpy.context.scene.cursor.location),
        "objectSelection":[o.name for o in bpy.context.selected_objects]}
if action=="make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p=[(2,0,0),(0,1,0),(-2,0,0),(0,-1,0)]
    diamond=add("Diamond",p,[(0,1,2,3)])
    shell=add("Shell",p+[(0,0,1.25),(0,0,-1.25)],
        [(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)])
    moved=add("Moved",p,[(0,1,2,3)])
    moved.matrix_world=Matrix.Translation((3,2,0))@Matrix.Rotation(.7,4,"Z")@Matrix.Scale(2,4)
    bpy.context.view_layer.update()
    bpy.context.scene.cursor.location=moved.matrix_world@Vector((.25,0,0))
    concave=add("Concave",[(2,0,0),(0,.2,0),(0,1,0),(-2,0,0),(0,-1,0)],[(0,1,2,3,4)])
    hide=add("Hidden",p,[(0,1,2,3)]);hide.data.vertices[1].hide=True
    nonuni=add("Nonuniform",p,[(0,1,2,3)]);nonuni.scale=(2,1,1)
    equal=add("Equal",[(1,0,0),(0,1,0),(-1,0,0),(0,-1,0)],[(0,1,2,3)])
    for ob in bpy.context.scene.objects:ob.select_set(False)
    diamond.select_set(True)
    bpy.context.view_layer.objects.active=diamond
    bpy.ops.wm.save_as_mainfile(filepath=output)
elif action=="oracle":
    rows=[]
    for name,pivot,f in [("Diamond","MEDIAN_POINT",1),("Diamond","MEDIAN_POINT",.5),("Moved","MEDIAN_POINT",1),
                         ("Moved","CURSOR",.5),("Moved","CURSOR",1),("Shell","MEDIAN_POINT",1)]:
        ob=bpy.data.objects[name]
        bpy.context.view_layer.objects.active=ob
        for o in bpy.context.scene.objects:o.select_set(o==ob)
        original=[v.co.copy() for v in ob.data.vertices]
        bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
        center=bpy.context.scene.cursor.location.copy() if pivot=="CURSOR" else ob.matrix_world @ (sum(original,Vector())/len(original))
        bpy.context.scene.tool_settings.transform_pivot_point=pivot
        bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT")
        assert bpy.ops.transform.tosphere(value=f,center_override=tuple(center),mirror=False,use_proportional_edit=False,snap=False)=={"FINISHED"}
        bpy.ops.object.mode_set(mode="OBJECT")
        rows.append(dict(name=name,pivot=pivot,factor=f,coords=[list(v.co) for v in ob.data.vertices]))
        for v,c in zip(ob.data.vertices,original):v.co=c
    with open(output,"w") as f:json.dump(rows,f)
elif action=="stamp":
    with open(output,"w") as f:json.dump(stamp(bpy.data.objects[args[0]]),f)
