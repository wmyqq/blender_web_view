import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
pts=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),(4,-1,0),(6,-1,0),(6,1,0),(4,1,0)]
mesh=bpy.data.meshes.new('Independent native bridge and quads regions');mesh.from_pydata(pts,[],[(3,2,1,0),(4,5,6,7),(8,9,10),(8,10,11)]);mesh.update()
ob=bpy.data.objects.new('Cube',mesh);bpy.context.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob
uv=mesh.uv_layers.new(name='UVMap')
for l in mesh.loops:uv.uv[l.index].vector=tuple((x+1)/10 for x in mesh.vertices[l.vertex_index].co[:2])
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
