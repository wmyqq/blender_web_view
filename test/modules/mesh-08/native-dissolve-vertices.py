import bpy
import bmesh
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3] / "server/modules/mesh-08"))
from dissolve_vertices import dissolve_vertices
cases = [
 ("boundary",[(0,0,0),(1,0,0),(2,0,0),(2,1,0),(0,1,0)],[],[(0,1,2,3,4)],[1]),
 ("two-quads",[(x,y,0) for y in (0,1) for x in (0,1,2)],[],[(0,1,4,3),(1,2,5,4)],[1]),
 ("wire",[(0,0,0),(1,0,0),(2,0,0)],[(0,1),(1,2)],[],[1]),
 ("isolated",[(0,0,0),(1,0,0)],[],[],[0]),
 ("triangle",[(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)],[1]),
]
def sig(m):
 vs=[tuple(v.co) for v in m.vertices]
 return sorted(vs), sorted(tuple(sorted(vs[i] for i in e.vertices)) for e in m.edges),sorted(tuple(sorted(vs[i] for i in f.vertices)) for f in m.polygons)
for name,vs,es,faces,ids in cases:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 def new(s):
  m=bpy.data.meshes.new(s);m.from_pydata(vs,es,faces);m.update();return m
 m=new('native')
 obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj);obj.select_set(True);bpy.context.view_layer.objects.active=obj
 for e in m.edges:e.select=False
 for f in m.polygons:f.select=False
 for v in m.vertices:v.select=v.index in ids
 bpy.context.tool_settings.mesh_select_mode=(True,False,False)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.dissolve_verts();bpy.ops.object.mode_set(mode='OBJECT')
 candidate=new('bmesh');bm=bmesh.new();bm.from_mesh(candidate);bm.verts.ensure_lookup_table()
 dissolve_vertices(bm,[bm.verts[i] for i in ids])
 bm.to_mesh(candidate);bm.free()
 assert sig(candidate)==sig(m),name
 print(name, (len(m.vertices),len(m.edges),len(m.polygons)))
