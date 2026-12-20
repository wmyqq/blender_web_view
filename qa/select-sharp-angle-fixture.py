"""Three independent folds with known face angles; Blender native oracle."""
import math
import sys
import json
import bpy
import bmesh
action,*args=sys.argv[sys.argv.index('--')+1:]
if action=='make':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new("Angle Bench")
    obj=bpy.data.objects.new("Angle Bench",mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    vertices=[]; faces=[]
    for i,angle in enumerate((20,60,90)):
        x=i*2.5
        y=math.cos(math.radians(angle))
        z=math.sin(math.radians(angle))
        n=len(vertices)
        vertices += [(x,0,0),(x+1,0,0),(x+1,1,0),(x,1,0),(x,-y,z),(x+1,-y,z)]
        faces += [(n,n+1,n+2,n+3),(n+1,n,n+4,n+5)]
    mesh.from_pydata(vertices,[],faces);mesh.update()
    bpy.ops.wm.save_as_mainfile(filepath=args[0])
else:
    obj=bpy.context.view_layer.objects.active
    bpy.context.tool_settings.mesh_select_mode=(False,True,False)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(obj.data)
    bm.edges.ensure_lookup_table()
    seeds=[e.index for e in bm.edges if e.is_boundary][:1]
    rows=[]
    for angle in (0.01,15,30,75,180):
        bpy.ops.mesh.select_all(action='DESELECT')
        for seed in seeds:
            bm.edges[seed].select_set(True)
        assert 'FINISHED' in bpy.ops.mesh.edges_select_sharp(sharpness=math.radians(angle))
        ids=[e.index for e in bm.edges if e.select and not e.hide]
        rows.append(dict(angle=angle,ids=ids))
    assert [len(r['ids']) for r in rows]==[4,4,3,2,1],rows
    print("ANGLE "+json.dumps(dict(seeds=seeds,rows=rows)))
