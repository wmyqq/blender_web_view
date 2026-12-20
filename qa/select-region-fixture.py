import bpy
import bmesh
import json
import sys

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='make':
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    verts=[(x-2,y-2,0) for y in range(5) for x in range(5)]
    verts.extend([(4,0,0),(5,0,0)])
    faces=[(i,i+1,i+6,i+5) for i in range(20) if i%5!=4]
    m=bpy.data.meshes.new('Grid and loose edge')
    m.from_pydata(verts,[(25,26)],faces)
    ob=bpy.data.objects.new('Region Grid',m)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    # A hidden corner face (without hiding all its vertices) must not be returned.
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(m)
    bm.faces.ensure_lookup_table()
    bm.faces[15].hide_set(True)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    ob=bpy.context.object
    out=[]
    specs=[('v','MORE',[12]),('v','MORE',[12,25]),('v','LESS',[6,7,8,11,12,13,16,17,18]),
           ('e','MORE',[0]),('e','LESS',list(range(8))),('f','MORE',[5]),('f','MORE',[10]),
           ('f','LESS',[0,1,2,4,5,6,8,9,10])]
    for mode,kind,seeds in specs:
        bpy.context.tool_settings.mesh_select_mode=tuple(m==mode for m in 'vef')
        bpy.ops.object.mode_set(mode='EDIT')
        bm=bmesh.from_edit_mesh(ob.data)
        lists=bm.verts,bm.edges,bm.faces
        for group in lists:
            group.ensure_lookup_table()
            group.index_update()
        items=lists['vef'.index(mode)]
        bpy.ops.mesh.select_all(action='DESELECT')
        for i in seeds:
            items[i].select_set(True)
        bm.select_flush_mode()
        run=bpy.ops.mesh.select_more if kind=='MORE' else bpy.ops.mesh.select_less
        assert run(use_face_step=True)=={'FINISHED'}
        out.append(dict(mode=mode,kind=kind,seeds=seeds,ids=[item.index for item in items if item.select and not item.hide]))
        bpy.ops.object.mode_set(mode='OBJECT')
    print('REGION '+json.dumps(out))
