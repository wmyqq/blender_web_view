import bpy, bmesh, json, sys
args=sys.argv[sys.argv.index("--")+1:]
if args[0]=="make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new("Loose geometry cage")
    mesh.from_pydata([(-5,0,0),(-4,0,0),(-3,0,0),(-5,0,1),(-4,0,1),(-3,0,1),
                      (-2,0,0),(-1,0,0),(-1.5,0,1),(0,0,0),(1,0,.6),(2,0,0),
                      (3,0,.5),(4,0,.5),(5,0,0),(6,0,0),(5.5,0,1),(2,0,1)],
                     [(9,10),(12,13)],[(0,1,4,3),(1,2,5,4),(6,7,8),(14,15,16)])
    mesh.update()
    ob=bpy.data.objects.new("Loose geometry QA",mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    mesh.vertices[17].hide=True
    mesh.polygons[3].hide=True
    for e in mesh.edges:
        if all(v in (12,13,14,15,16) for v in e.vertices): e.hide=True
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    result={}
    ob=bpy.context.view_layer.objects.active
    for i,key in enumerate("vef"):
        bpy.context.tool_settings.mesh_select_mode=tuple(j==i for j in range(3))
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.select_loose()
        bm=bmesh.from_edit_mesh(ob.data)
        result[key]=[el.index for el in (bm.verts,bm.edges,bm.faces)[i] if el.select]
        bpy.ops.object.mode_set(mode="OBJECT")
    print("LOOSE_RESULTS "+json.dumps(result))
