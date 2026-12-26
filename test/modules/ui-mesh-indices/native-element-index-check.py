import os,sys,bpy,bmesh
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'../../../server/modules/ui-edge-measure'))
from native_element_indices import native_element_indices
m=bpy.data.meshes.new('IndexOriginalTest')
m.from_pydata([(-2,0,-1),(2,0,-1),(2,.2,1),(0,0,.1),(-2,0,1),(3,0,0),(4,0,0),(3,0,1),(5,0,0),(6,0,1),(7,0,1)],
 [(8,9)],[(0,1,2,3,4),(5,6,7)])
m.update()
m.polygons[1].hide=True
for v in (5,6,7):m.vertices[v].hide=True
for e in m.edges:
    if all(v in (5,6,7) for v in e.vertices):e.hide=True
before=[tuple(v.co) for v in m.vertices],[tuple(e.vertices) for e in m.edges],[tuple(p.vertices) for p in m.polygons]
meta=native_element_indices(m)
assert meta['block'] is None and len(meta['vertices'])==11
assert [i for i,v in enumerate(meta['vertices']) if v is None]==[5,6,7]
assert meta['vertices'][10]==list(m.vertices[10].co) # isolated vertex remains valid
wire=next(e for e in m.edges if set(e.vertices)=={8,9})
assert meta['edges'][wire.index]==list(wire.vertices)
assert meta['faces'][1] is None
bm=bmesh.new();bm.from_mesh(m);bm.verts.index_update();bm.edges.index_update();bm.faces.index_update()
bm.faces.ensure_lookup_table()
f=bm.faces[0]
assert meta['faces'][0]==[list(m.polygons[0].vertices),list(f.calc_center_median())]
assert list(f.calc_center_median())!=list(f.calc_center_bounds())
assert all(e.index==i for i,e in enumerate(bm.edges))
assert before==([tuple(v.co) for v in m.vertices],[tuple(e.vertices) for e in m.edges],[tuple(p.vertices) for p in m.polygons])
bm.free()
print('NATIVE INDEX PASS original BMesh order, median and source coordinates, hidden faces/edges/vertices, visible wire and isolated vertex, no mutation',meta)
