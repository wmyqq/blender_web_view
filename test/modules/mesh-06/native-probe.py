import bpy, bmesh, json
checks=[]
bpy.ops.wm.read_factory_settings(use_empty=True)
for fixture in ('ring','open-chain','cube','off-center','two-islands','nested','hidden'):
    for bigger in (False, True):
        if bpy.context.object: bpy.data.objects.remove(bpy.context.object, do_unlink=True)
        if fixture=='cube': bpy.ops.mesh.primitive_cube_add(size=2)
        else: bpy.ops.mesh.primitive_grid_add(x_subdivisions=(5 if fixture in ('two-islands','nested') else 3),y_subdivisions=(5 if fixture in ('two-islands','nested') else 3),size=(5 if fixture in ('two-islands','nested') else 3))
        me=bpy.context.object.data
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_mode(type='EDGE')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(me)
        ring=sorted((e for e in bm.edges if all((v.co.z>0 if fixture=='cube' else max(abs(v.co.x),abs(v.co.y))<1.01) for v in e.verts)),key=lambda e:e.index)
        if fixture in ('off-center','two-islands'):
            limits=[(0.5,1.5,0.5,1.5)] if fixture=='off-center' else [(-3,-1,-1,1),(1,3,-1,1)]
            ring=[e for e in bm.edges if any(all(x0-1e-4<=v.co.x<=x1+1e-4 and y0-1e-4<=v.co.y<=y1+1e-4 for v in e.verts) for x0,x1,y0,y1 in limits)]
        if fixture=='nested':
            ring=[e for e in bm.edges if any(all(abs(v.co[axis]-bound)<1e-4 and abs(v.co[1-axis])<=abs(bound)+1e-4 for v in e.verts) for axis in (0,1) for bound in (-2.5,-0.5,0.5,2.5))]
        if fixture=='hidden':
            next(f for f in bm.faces if f.index==0).hide_set(True)
        for e in (ring[:3] if fixture=='open-chain' else ring):
            if not e.hide:e.select_set(True)
        snapshot=dict(vertices=[list(v.co) for v in bm.verts],edges=[[v.index for v in e.verts] for e in bm.edges], faces=[[v.index for v in f.verts] for f in bm.faces],hidden=dict(v=[v.index for v in bm.verts if v.hide],e=[e.index for e in bm.edges if e.hide],f=[f.index for f in bm.faces if f.hide]))
        selected=[e.index for e in bm.edges if e.select]
        assert selected, fixture
        bmesh.update_edit_mesh(me)
        result=bpy.ops.mesh.loop_to_region(select_bigger=bigger)
        bm=bmesh.from_edit_mesh(me)
        print('PROBE', fixture, bigger, sorted(result), sorted(bm.select_mode), tuple(bpy.context.tool_settings.mesh_select_mode), [f.index for f in bm.faces if f.select], [e.index for e in bm.edges if e.select])
        checks.append(dict(fixture=fixture, bigger=bigger, mesh=snapshot, selected=selected, expected=[e.index for e in bm.edges if e.select]))
        bpy.ops.object.mode_set(mode='OBJECT')
print('JSON',json.dumps(checks,separators=(',',':')))
