import bpy,bmesh,sys,json
from pathlib import Path
p=sys.argv.index('--');action,path,*rest=sys.argv[p+1:]
if action=='create':
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.mesh.primitive_cube_add();o=bpy.context.object;o.name='CubeTest';m=o.data
 for i in range(6):
  mat=bpy.data.materials.new('Material '+str(i));m.materials.append(mat);m.polygons[i].material_index=i
 for p in m.polygons:p.use_smooth=False
 uv=m.uv_layers[0]
 for l in m.loops:uv.uv[l.index].vector=(l.index*.03,l.index*.02)
 edge=m.attributes.new('test_edge','FLOAT','EDGE')
 for e in m.edges:e.use_seam=(e.index%3==0);edge.data[e.index].value=e.index*.1
 point=m.attributes.new('test_point','FLOAT','POINT')
 for v in m.vertices:point.data[v.index].value=v.index*.2
 m.attributes.active=edge
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
elif action=='check':
 o=bpy.data.objects['CubeTest'];m=o.data
 bm=bmesh.new();bm.from_mesh(m)
 assert (len(m.vertices),len(m.edges),len(m.polygons))==(14,24,12)
 assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
 assert abs(bm.calc_volume(signed=True)-9.422254)<2e-6
 assert len(m.uv_layers)==1
 caps=[p for p in m.polygons if p.select]
 assert sorted(p.material_index for p in caps)==[1,5]
 assert len([v for v in m.vertices if v.select])==6
 assert len([e for e in m.edges if e.select])==7
 print("MESH35_ARCHIVE_PASS",bm.calc_volume(signed=True))
 bm.free()
