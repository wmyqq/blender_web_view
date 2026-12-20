"""Coordinate mirrors, center-line vertex, and a hidden target."""
import bpy
import bmesh
import json
import math
import sys
action,*args=sys.argv[sys.argv.index('--')+1:]
if action in ('make','make-rotated','make-axes','make-axes-rotated'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new("Mirror pair")
    obj=bpy.data.objects.new("Mirror pair",mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    verts=[]
    faces=[]
    axes_demo=action.startswith('make-axes')
    for y in ((-1.5,1.5) if axes_demo else (0,3)):
        for side in (-1,1):
            n=len(verts)
            f=-1 if axes_demo and y>0 else 1
            verts += [(side*1.5,y-0.5*f,0),(side*2.5,y-0.5*f,0),(side*1.5,y+0.5*f,0)]
            faces.append((n,n+1,n+2) if side>0 else (n,n+2,n+1))
    verts += ([(0,0,-1),(0,0,1)] if axes_demo else [(0,0,0),(-4,-2,0)])
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    for v in bm.verts:
        if not axes_demo and v.co.x>0 and v.co.y>2:
            v.hide_set(True)
    bm.to_mesh(mesh);bm.free()
    if action.endswith('-rotated'):
        obj.location=(4,-2,8)
        obj.rotation_euler.z=math.radians(36)
        obj.scale=(1.7,0.8,1)
    bpy.ops.wm.save_as_mainfile(filepath=args[0])
else:
    obj=bpy.context.view_layer.objects.active
    rows=[]
    seeds={'v':[[0],[3],[12],[6],[13],[0,3]],'e':[[0]],'f':[[0],[2]]}
    for m in 'vef':
        bpy.context.tool_settings.mesh_select_mode=tuple(k==m for k in 'vef')
        bpy.ops.object.mode_set(mode='EDIT')
        bm=bmesh.from_edit_mesh(obj.data)
        items=(bm.verts,bm.edges,bm.faces)['vef'.index(m)]
        items.ensure_lookup_table();items.index_update()
        cases=[(chosen,['X'],False) for chosen in seeds[m]]
        if action=='compare-axes':
            cases=[([0],axes,extend) for axes in (['X'],['Y'],['X','Y'],['X','Y','Z']) for extend in (False,True)]
            if m=='v':
                cases += [([12],['Z'],False),([12],['Z'],True)]
        for chosen,axes,extend in cases:
            bpy.ops.mesh.select_all(action='DESELECT')
            for i in chosen:
                items[i].select_set(True)
            bm.select_flush_mode()
            result=bpy.ops.mesh.select_mirror(axis=set(axes),extend=extend)
            assert 'FINISHED' in result,result
            rows.append(dict(mode=m,seeds=chosen,axes=axes,extend=extend,ids=[el.index for el in items if el.select and not el.hide]))
        bpy.ops.object.mode_set(mode='OBJECT')
    print("MIRROR "+json.dumps(rows))
