import bpy,bmesh,math,sys,json
from pathlib import Path
action,path,*rest=sys.argv[sys.argv.index('--')+1:]
def state(o):
    m=o.data
    return dict(co=[list(v.co)for v in m.vertices],edges=[sorted(e.vertices)for e in m.edges],faces=[list(p.vertices)for p in m.polygons],
      material=[p.material_index for p in m.polygons],uv=[list(x.vector)for x in m.uv_layers[0].uv],
      selection=[p.index for p in m.polygons if p.select])
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('Mask');m.from_pydata([(-1,-1,0),(1,-1,0),(1,1,.35),(-1,1,0),
      (4,-1,0),(6,-1,0),(6,1,0),(4,1,0),(9,-1,0),(11,-1,0),(11,1,.5),(9,1,0)],[],[(1,2,3,0),(4,5,6,7),(8,9,10,11)])
    o=bpy.data.objects.new('Mask',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    for i in range(3):m.materials.append(bpy.data.materials.new('Mat%d'%i));m.polygons[i].material_index=i
    uv=m.uv_layers.new(name='UV')
    for i,l in enumerate(m.loops):uv.uv[i].vector=((l.vertex_index%4)*.2,i*.125)
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
elif action=='oracle':
    o=bpy.data.objects['Mask'];m=o.data
    bpy.context.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(m)
    for seq in (bm.faces,bm.edges,bm.verts):
        for x in seq:x.select=False
    bm.faces.ensure_lookup_table()
    for i in (0,1):bm.faces[i].select_set(True)
    bm.select_flush_mode();bmesh.update_edit_mesh(m)
    assert bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(5))=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    result=state(o)
    assert [1,3] in result['edges'] and len(result['faces'])==4
    Path(path).write_text(json.dumps(result))
elif action=='check':
    assert state(bpy.data.objects['Mask'])==json.loads(Path(path).read_text())
    print('SPLIT_NONPLANAR_NATIVE_ARCHIVE_PASS')
