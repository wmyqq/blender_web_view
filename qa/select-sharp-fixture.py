import bpy
import bmesh
import json
import sys

action,*args=sys.argv[sys.argv.index('--')+1:]
if action=='make':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new("Sharp fixture")
    obj=bpy.data.objects.new("Sharp fixture",mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=2)
    hidden=bmesh.ops.create_cube(bm,size=2)['verts']
    for v in hidden:
        v.co.x+=4
        v.hide_set(True)
    patch=bmesh.ops.create_grid(bm,x_segments=4,y_segments=4,size=1)['verts']
    for v in patch:
        v.co.y+=4
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    bpy.ops.wm.save_as_mainfile(filepath=args[0])
else:
    obj=bpy.context.view_layer.objects.active
    bpy.context.tool_settings.mesh_select_mode=(False,True,False)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bm=bmesh.from_edit_mesh(obj.data)
    if action=='seeded':
        edge=next(e for e in bm.edges if not e.hide and min(v.co.y for v in e.verts)>2)
        edge.select_set(True)
        bm.edges.index_update()
        print("SEED "+str(edge.index))
    assert 'FINISHED' in bpy.ops.mesh.edges_select_sharp()
    bm.edges.index_update()
    selected=[e.index for e in bm.edges if e.select and not e.hide]
    assert len(selected)==(13 if action=='seeded' else 12), selected
    print("SHARP "+json.dumps(selected))
