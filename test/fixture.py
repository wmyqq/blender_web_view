"""Generate only synthetic QA inputs, or reopen and inspect the actual download."""
import bpy, bmesh, json, sys
arg=sys.argv[sys.argv.index('--')+1:]
if arg[0]=='inspect':
    ob=bpy.data.objects[arg[1]]
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    volume=bm.calc_volume(signed=False)
    bm.free()
    boolean=next((m for m in ob.modifiers if m.type=='BOOLEAN'), None)
    print('VERIFY '+json.dumps({"counts":[len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons)],
      "points":[list(v.co) for v in ob.data.vertices],"mirrors":[m.type for m in ob.modifiers], "volume":volume,
      "boolean":{"operand":boolean.object.name if boolean.object else None,"operation":boolean.operation} if boolean else None}))
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if len(arg)>1 and arg[1]=='strip':
        mesh=bpy.data.meshes.new('QA strip')
        mesh.from_pydata([(x,0,z) for z in (-1,1) for x in (-3,-1,1,3)], [],
                         [(0,1,5,4),(5,6,2,1),(2,3,7,6)])
        name='Loop Slide QA'
    elif len(arg)>1 and arg[1]=='mirror':
        mesh=bpy.data.meshes.new('QA half surface')
        mesh.from_pydata([(0,0,-1),(2,0,-1),(2,0,1),(0,0,1)], [],[(0,1,2,3)])
        name='Mirror Seam QA'
    elif len(arg)>1 and arg[1]=='pole':
        mesh=bpy.data.meshes.new('QA quad to pole')
        mesh.from_pydata([(-2,0,-1),(0,0,-1),(-2,0,1),(0,0,1),(2,0,0)], [],
                         [(0,1,3,2),(1,4,3)])
        name='Loop Slide QA'
    else:
        mesh=bpy.data.meshes.new('Joined quad mesh')
        mesh.from_pydata([(.3,0,-1),(1.3,0,-1),(2.3,0,-1),(.3,0,1),(1.3,0,1),(2.3,0,1)], [],
                         [(0,1,4,3),(1,2,5,4)])
        name='Joined quads'
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=arg[0])
