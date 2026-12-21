import bpy
import bmesh
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3] / "server/modules/mesh-09"))
from connect_vertex_path import connect_vertex_path

def fixture(name, coords, polys):
    m=bpy.data.meshes.new(name)
    m.from_pydata(coords,[],polys)
    m.update()
    return m

def signature(m):
    points=[tuple(round(c,6) for c in v.co) for v in m.vertices]
    return (sorted(points), sorted([sorted(points[i] for i in e.vertices) for e in m.edges]), sorted([sorted(points[i] for i in f.vertices) for f in m.polygons]))

grid=[(x,y,0) for y in range(2) for x in range(3)]
quads=[(0,1,4,3),(1,2,5,4)]
cases=[
    ('single face',grid,quads[:1],(0,4)),
    ('across faces',grid,quads,(0,5)),
    ('adjacent',grid,quads,(0,1)),
    ('disconnected',[(x,y,0) for y in range(2) for x in range(4)],[(0,1,5,4),(2,3,7,6)],(0,7)),
]
for name,coords,faces,pair in cases:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=fixture('native',coords,faces)
    ob=bpy.data.objects.new('native',m)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    for domain in (m.vertices,m.edges,m.polygons):
        for e in domain: e.select=False
    bpy.context.tool_settings.mesh_select_mode=(True,False,False)
    bpy.ops.object.mode_set(mode='EDIT')
    live=bmesh.from_edit_mesh(m)
    live.verts.ensure_lookup_table()
    for i in pair:
        vert=live.verts[i]
        vert.select_set(True)
        live.select_history.add(vert)
    bmesh.update_edit_mesh(m)
    try:
        result=bpy.ops.mesh.vert_connect_path()
    except RuntimeError as exc:
        if 'Could not connect vertices' not in str(exc): raise
        result={'REJECTED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    test=fixture('bmesh',coords,faces)
    bm=bmesh.new()
    bm.from_mesh(test)
    bm.verts.ensure_lookup_table()
    try:
        endpoints=connect_vertex_path(bm,[bm.verts[i] for i in pair])
    except ValueError:
        assert name in ('adjacent','disconnected'), name
    else:
        assert name in ('single face','across faces'), name
        assert len(endpoints)==2
    bm.to_mesh(test)
    bm.free()
    print(name, sorted(result), (len(m.vertices),len(m.edges),len(m.polygons)), signature(m)==signature(test))
    assert signature(m)==signature(test),name
