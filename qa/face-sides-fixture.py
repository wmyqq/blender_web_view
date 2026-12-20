import bpy, bmesh, json, math, sys
args=sys.argv[sys.argv.index("--")+1:]
if args[0]=="make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vertices,faces=[],[]
    for center,n in [(-4,3),(-2,4),(0,5),(2,6),(4,5)]:
        start=len(vertices)
        vertices.extend((center+.75*math.cos(2*math.pi*i/n),.75*math.sin(2*math.pi*i/n),0) for i in range(n))
        faces.append(list(range(start,start+n)))
    me=bpy.data.meshes.new("Side counts")
    me.from_pydata(vertices,[],faces)
    me.update()
    me.polygons[-1].hide=True
    obj=bpy.data.objects.new("Face sides QA",me)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    bpy.context.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode="EDIT")
    bm=bmesh.from_edit_mesh(bpy.context.edit_object.data)
    results={}
    for method in ("LESS","EQUAL","GREATER","NOTEQUAL"):
        bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.mesh.select_face_by_sides(number=4,type=method,extend=False)
        results[method]=[f.index for f in bm.faces if f.select]
    print("SIDE_RESULTS "+json.dumps(results))
