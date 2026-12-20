import bpy, bmesh, json
# Ordinary edit-mode switching (no Shift/Ctrl) on adjacent quads.
# The topology and selections are independent of screen coordinates.
cfg={
 "vert_pair_edge":("VERT","EDGE","verts",[0,1]),
 "vert_partial_face":("VERT","FACE","verts",[0,1,2]),
 "vert_full_face":("VERT","FACE","verts",[0,1,2,3]),
 "edge_partial_face":("EDGE","FACE","edges",[0,1,2]),
 "edge_full_face":("EDGE","FACE","edges",[0,1,2,3]),
 "edge_to_vert":("EDGE","VERT","edges",[0,1]),
 "face_to_vert":("FACE","VERT","faces",[0]),
 "face_to_edge":("FACE","EDGE","faces",[0]),
}
me=bpy.data.meshes.new("selection")
me.from_pydata([(i%3,i//3,0) for i in range(6)],[(0,1),(1,4),(4,3),(3,0),(1,2),(2,5),(5,4)],[(0,1,4,3),(1,2,5,4)])
# Set stable topological ids by matching endpoint groups, not by relying on Mesh.from_pydata sorting.
def bm():
 b=bmesh.from_edit_mesh(me)
 for s in (b.verts,b.edges,b.faces):s.ensure_lookup_table()
 return b
ob=bpy.data.objects.new("selection",me)
bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
bpy.ops.object.mode_set(mode='EDIT')
expected={
 "vert_pair_edge":([0,1],[[0,1]],[]),
 "vert_partial_face":([],[],[]),
 "vert_full_face":([0,1,3,4],[[0,1],[0,3],[1,4],[3,4]],[0]),
 "edge_partial_face":([],[],[]),
 "edge_full_face":([0,1,3,4],[[0,1],[0,3],[1,4],[3,4]],[0]),
 "edge_to_vert":([0,1,4],[[0,1],[1,4]],[]),
 "face_to_vert":([0,1,3,4],[[0,1],[0,3],[1,4],[3,4]],[0]),
 "face_to_edge":([0,1,3,4],[[0,1],[0,3],[1,4],[3,4]],[0]),
}
for name,(frm,to,domain,ids) in cfg.items():
 bpy.ops.mesh.select_mode(type=frm)
 bpy.ops.mesh.select_all(action='DESELECT')
 b=bm()
 seq=getattr(b,domain)
 if name.startswith('vert_') and name.endswith('face'):ids=[0,1,4] if 'partial' in name else [0,1,4,3]
 if name.startswith('edge_') and name.endswith('face'):
  seq=list(b.faces[0].edges);ids=list(range(3 if 'partial' in name else 4))
 for i in ids:
  seq[i].select_set(True)
  b.select_history.add(seq[i])
 b.select_flush_mode()
 bmesh.update_edit_mesh(me,loop_triangles=False,destructive=False)
 before=[(type(x).__name__,x.index) for x in [b.select_history.active] if x is not None]
 assert before, name
 bpy.ops.mesh.select_mode(type=to)
 b=bm()
 selected=(
     [v.index for v in b.verts if v.select],
     sorted(sorted(v.index for v in e.verts) for e in b.edges if e.select),
     [f.index for f in b.faces if f.select],
 )
 assert selected == expected[name], (name,selected)
 assert b.select_history.active is None, name
 print("MESH02",json.dumps([name,before,*selected]))

# Hide only the upper-left vertex before switching; leaving the adjacent
# quad intact distinguishes hidden filtering from an empty conversion.
bpy.ops.mesh.select_mode(type='VERT')
bpy.ops.mesh.select_all(action='DESELECT')
b=bm()
b.verts[3].select_set(True)
bmesh.update_edit_mesh(me, loop_triangles=False, destructive=False)
bpy.ops.mesh.hide(unselected=False)
bpy.ops.mesh.select_all(action='SELECT')
b=bm()
hidden=(
    [v.index for v in b.verts if v.hide],
    sorted(sorted(v.index for v in e.verts) for e in b.edges if e.hide),
    [f.index for f in b.faces if f.hide],
)
bpy.ops.mesh.select_mode(type='FACE')
b=bm()
assert [f.index for f in b.faces if f.select] == [1]
assert hidden == ([3], [[0,3],[3,4]], [0]), hidden
assert b.select_history.active is None
print("MESH02_HIDDEN",json.dumps(hidden))
