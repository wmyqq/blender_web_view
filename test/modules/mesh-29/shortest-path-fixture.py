import bpy
import bmesh
import json
import sys

mode, output = sys.argv[sys.argv.index('--') + 1:]
if mode == 'create':
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)

    def mesh_object(name, vertices, edges, faces=()):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, edges, faces)
        mesh.update()
        ob = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(ob)
        return ob

    ob = mesh_object('Two routes',
                     [(0,0,0),(1.3,0,0),(2.7,0,0),(2,-5,0),(4,0,0),
                      (7,0,0),(8,0,0),(9,0,0),(10,0,0),(11,0,0)],
                     [(0,1),(1,2),(2,4),(0,3),(3,4),(5,6),(6,7),(8,9)])
    ob.data.vertices[9].hide = True
    ob.data.edges[7].hide = True
    for vertex in ob.data.vertices:
        vertex.select = vertex.index in (0, 5)
    for edge in ob.data.edges:
        edge.select = False
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    other = mesh_object('Hidden bridge', [(0,0,0),(1,0,0),(2,0,0)], [(0,1),(1,2)])
    other.data.edges[0].hide = True
    readonly = mesh_object('Locked object', [(0,0,0),(1,0,0),(2,0,0)], [(0,1),(1,2)])
    readonly.hide_select = True
    blocked = mesh_object('Hidden object', [(0,0,0),(1,0,0),(2,0,0)], [(0,1),(1,2)])
    blocked.hide_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=output)
elif mode == 'oracle':
    ob = bpy.data.objects['Two routes']
    cases = []
    for domain, pairs in (('v',[[0,4],[4,0],[0,1],[5,7],[0,5]]),
                          ('e',[[0,2],[2,0],[0,1],[0,5]])):
        for seeds in pairs:
            bpy.context.scene.tool_settings.mesh_select_mode = (domain=='v',domain=='e',False)
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='DESELECT')
            bm = bmesh.from_edit_mesh(ob.data)
            chosen = bm.verts if domain=='v' else bm.edges
            chosen.ensure_lookup_table()
            bm.select_history.clear()
            for index in seeds:
                chosen[index].select_set(True)
                bm.select_history.add(chosen[index])
            bm.select_flush_mode()
            assert bpy.ops.mesh.shortest_path_select() == {'FINISHED'}
            cases.append({'mode':domain,'seeds':seeds,'ids':sorted(x.index for x in chosen if x.select)})
            bpy.ops.object.mode_set(mode='OBJECT')
    with open(output,'w',encoding='utf-8') as f:
        json.dump(cases,f)
elif mode == 'read':
    with open(output,'w',encoding='utf-8') as f:
        json.dump({'objects': [o.name for o in bpy.context.scene.objects],
                   'active': bpy.context.view_layer.objects.active.name,
                   'selection': [(o.name, [v.index for v in o.data.vertices if v.select],
                                  [e.index for e in o.data.edges if e.select])
                                 for o in bpy.context.scene.objects if o.type=='MESH'],
                   'mode': list(bpy.context.scene.tool_settings.mesh_select_mode)},f)
