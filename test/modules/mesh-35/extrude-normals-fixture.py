import bpy,bmesh,math,json,sys,contextlib
from pathlib import Path
from mathutils import Vector

def mkcase(case):
    if case.startswith('cube'):
        bpy.ops.mesh.primitive_cube_add(size=2)
        ob=bpy.context.object;ob.name=case
        return ob,[0,1] if case=='cube adjacent' else list(range(6)) if case=='cube all' else [0]
    if case=='single open':
        co=[(0,0,0),(2,0,0),(1.9,2,0),(0,1.6,0)];faces=[(0,1,2,3)];ids=[0]
    elif case in ('grid all','grid selected interior'):
        co=[(x,y,0)for y in range(5)for x in range(5)]
        faces=[(y*5+x,y*5+x+1,(y+1)*5+x+1,(y+1)*5+x)for y in range(4)for x in range(4)]
        ids=list(range(16)) if case=='grid all' else [5,6,9,10]
    elif case=='vertex touching':
        co=[(0,0,0),(1,0,0),(0,1,0),(-1,0,.6),(0,-1,0),(0,0,1)]
        faces=[(0,1,2),(0,3,4)];ids=[0,1]
    elif case=='folded open':
        co=[(0,0,0),(1,0,0),(2,0,.6),(0,1,0),(1,1,0),(2,1,.6),(0,2,.3),(1,2,.3),(2,2,.9)]
        faces=[(0,1,4,3),(1,2,5,4),(3,4,7,6),(4,5,8,7)];ids=[0,1]
    elif case=='separate regions':
        co=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(3,0,0),(4,0,.5),(4,1,.5),(3,1,0),
            (0,2,0),(1,2,0)]
        faces=[(0,1,2,3),(4,5,6,7),(3,2,9,8)];ids=[0,1]
    elif case=='closed nonorthogonal':
        co=[(0,0,0),(2,0,0),(2,1,0),(0,1,0),(.25,.2,1),(1.7,.1,.8),(1.7,.9,1),(.15,.9,.8)]
        faces=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)];ids=[1,5]
    elif case=='ngon open':
        co=[(math.cos(i*math.tau/5),math.sin(i*math.tau/5),0) for i in range(5)]
        faces=[tuple(range(5))];ids=[0]
    else:raise ValueError(case)
    m=bpy.data.meshes.new(case);m.from_pydata(co,[],faces);m.update()
    ob=bpy.data.objects.new(case,m);bpy.context.collection.objects.link(ob)
    for o in bpy.context.selected_objects:o.select_set(False)
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    return ob,ids

def addattrs(ob):
    m=ob.data
    for domain,n in [('POINT',len(m.vertices)),('EDGE',len(m.edges)),('FACE',len(m.polygons)),('CORNER',len(m.loops))]:
        for name,kind,vals in [('Origin '+domain,'INT',range(1,n+1)),('Authored '+domain,'FLOAT',[i*.13+1 for i in range(n)])]:
            a=m.attributes.new(name,kind,domain);a.data.foreach_set('value',list(vals))
    for i in range(3):m.materials.append(bpy.data.materials.new(ob.name+str(i)))
    for p in m.polygons:p.material_index=p.index%3;p.use_smooth=p.index%2==1
    for e in m.edges:e.use_seam=e.index%3==0;e.use_edge_sharp=e.index%5==0
    uv=m.uv_layers[0] if len(m.uv_layers) else m.uv_layers.new(name='UV')
    for k,row in enumerate(m.attributes[uv.name].data):row.vector=(math.sin(k)*.1+k*.03,math.cos(k)*.2+k*.015)
    pin=m.attributes.get('.pn.UV') or m.attributes.new('.pn.UV','BOOLEAN','CORNER')
    for k,p in enumerate(pin.data):p.value=k%5==0
    m.attributes.active=m.attributes['Authored POINT']

def snap(ob):
    m=ob.data
    return dict(co=[list(v.co)for v in m.vertices],edges=[list(e.vertices)for e in m.edges],
                faces=[list(p.vertices)for p in m.polygons],normals=[list(p.normal)for p in m.polygons],
                selected=[[x.index for x in seq if x.select]for seq in (m.vertices,m.edges,m.polygons)],
                attrs={a.name:[x.value for x in a.data]for a in m.attributes if a.name.startswith(('Origin ','Authored '))},
                edgeMeta=[(e.use_seam,e.use_edge_sharp)for e in m.edges],
                faceMeta=[(p.material_index,p.use_smooth)for p in m.polygons],
                uv=[list(v.vector)for v in m.attributes[m.uv_layers[0].name].data],
                role=m.attributes.active.name if m.attributes.active else None,
                uvRoles=[m.uv_layers.active_index,[(u.name,u.active_render,u.active_clone)for u in m.uv_layers]],
                schema=sorted((a.name,a.domain,a.data_type,len(a.data))for a in m.attributes),
                pins=[p.value for p in m.attributes['.pn.UV'].data] if '.pn.UV' in m.attributes else [])


action,out,*args=sys.argv[sys.argv.index('--')+1:]
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for case in ('cube adjacent','single open','folded open','separate regions','ngon open','grid selected interior','cube all'):
        ob,ids=mkcase(case);addattrs(ob);ob['native_ids']=ids
    hidden,ids=mkcase('single open');hidden.name='Hidden mesh';addattrs(hidden);hidden.data.vertices[0].hide=True
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
elif action=='oracle':
    target,sel,d,even=args
    o=bpy.data.objects[target];m=o.data
    for ob in bpy.context.selected_objects:ob.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    bm=bmesh.from_edit_mesh(m)
    for seq in (bm.faces,bm.edges,bm.verts):
        seq.ensure_lookup_table()
        for el in seq:el.select=False
    ids=json.loads(sel)
    for i in ids:bm.faces[i].select_set(True)
    bm.select_flush_mode();bm.select_history.clear();bm.faces.active=bm.faces[ids[-1]];bm.select_history.add(bm.faces[ids[-1]])
    bm.normal_update();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
    assert bpy.ops.mesh.extrude_region_shrink_fatten('EXEC_DEFAULT',
      MESH_OT_extrude_region=dict(use_normal_flip=False,use_dissolve_ortho_edges=False,mirror=False),
      TRANSFORM_OT_shrink_fatten=dict(value=float(d),use_even_offset=even=='true',mirror=False,use_proportional_edit=False,snap=False))=={'FINISHED'}
    assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'}
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
elif action=='inspect':
    target=args[0]
    Path(out).write_text(json.dumps(snap(bpy.data.objects[target])))
