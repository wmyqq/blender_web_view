import bpy,bmesh,sys,os,json
d=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
p=[(x,y,z)for z in (-1,.25,2)for x,y in [(-1,-.75),(1,-.75),(1,.75),(-1,.75)]]
f=[(0,3,2,1),(8,9,10,11)]+[(k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i) for k in (0,4) for i in range(4)]
m=bpy.data.meshes.new('Bare Box');m.from_pydata(p,[],f);m.update()
o=bpy.data.objects.new('Bare Box',m);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
ids=sorted(e.index for e in m.edges if set(e.vertices) in [{4,5},{5,6},{6,7},{7,4}]);assert len(ids)==4
json.dump(ids,open(os.path.join(d,'ring-ids.json'),'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'source.blend'))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
bm=bmesh.from_edit_mesh(m);bm.edges.ensure_lookup_table()
for i in ids:bm.edges[i].select_set(True)
bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
assert bpy.ops.mesh.delete_edgeloop(use_face_split=True)=={'FINISHED'}
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d,'oracle.blend'))
