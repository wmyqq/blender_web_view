"""Make or audit an edge fixture using Blender's Select Non-Manifold operator."""
import bpy, bmesh, json, sys
args = sys.argv[sys.argv.index("--")+1:]
if args[0] == "make":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Two quads with matching winding, two same-winding triangles on their
    # shared edge, three faces around another edge, and two loose wires.
    v=[(-5,0,0),(-4,0,0),(-3,0,0),(-5,0,1),(-4,0,1),(-3,0,1),
       (-2,0,0),(-1,0,0),(-1.4,0,1),(-1.6,0,-1),
       (0,0,0),(1,0,0),(.5,0,1),(.5,0,-1),(.5,1,.4),
       (2,0,0),(3,0,0),(4,0,0),(5,0,0)]
    me=bpy.data.meshes.new("Diagnostic cage")
    me.from_pydata(v,[(15,16),(17,18)],[(0,1,4,3),(1,2,5,4),(6,7,8),(6,7,9),
                                      (10,11,12),(11,10,13),(10,11,14)])
    me.update()
    ob=bpy.data.objects.new("Diagnostics",me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    me.attributes.new(".hide_edge","BOOLEAN","EDGE")
    for e in me.edges:
        if set(e.vertices)=={17,18}: e.hide=True
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    ob=bpy.context.view_layer.objects.active
    bpy.context.tool_settings.mesh_select_mode=(False,True,False)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.mesh.select_non_manifold(extend=True,use_verts=False)
    bm=bmesh.from_edit_mesh(ob.data)
    print("EDGE_RESULTS "+json.dumps(sorted(sorted(v.index for v in e.verts) for e in bm.edges if e.select)))
