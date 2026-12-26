import bpy,bmesh,sys,json,hashlib,os
a=sys.argv[sys.argv.index('--')+1:]
def mat(name,w,h):
    m=bpy.data.materials.new(name);m.use_nodes=True
    t=m.node_tree;n=t.nodes.new('ShaderNodeTexImage')
    n.image=bpy.data.images.new(name,width=w,height=h)
    n.image.generated_color=(.3,.6,.9,1)
    image=n.image;image.filepath_raw=os.path.join(os.path.dirname(a[1]),name+'.png');image.file_format='PNG';image.save()
    n.image=bpy.data.images.load(image.filepath_raw,check_existing=False);n.image.pack();bpy.data.images.remove(image)
    n.select=True;t.nodes.active=n;t.links.new(n.outputs['Color'],t.nodes.get('Principled BSDF').inputs['Base Color'])
    return m
if a[0]=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add()
    o=bpy.context.object;o.name='Packed cube'
    o.data.materials.append(mat('Square',128,128));o.data.materials.append(mat('Wide',512,128))
    for f in o.data.polygons:f.material_index=1 if f.index>=2 else 0
    o.material_slots[1].link='OBJECT';o.material_slots[1].material=mat('Tall',128,512)
    o.active_material_index=1;o.data.polygons.active=3
    o.data.uv_layers.new(name='Other');o.data.uv_layers.active_index=0
    for i,u in enumerate(o.data.uv_layers['Other'].uv):u.vector=(i*.17,i*.03)
    bpy.ops.wm.save_as_mainfile(filepath=a[1])
    sys.exit(0)
o=bpy.data.objects['Packed cube'];m=o.data
if a[0].startswith('oracle'):
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.tool_settings.use_uv_select_sync=True
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bm=bmesh.from_edit_mesh(m);bm.faces.ensure_lookup_table();bm.faces.active=bm.faces[3]
    bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
    assert bpy.ops.uv.smart_project(correct_aspect=a[0]=='oracle-aspect')=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
print('PACKED '+json.dumps(dict(uv={u.name:[list(v.vector) for v in u.uv] for u in m.uv_layers},active=m.uv_layers.active.name,face_active=m.polygons.active,mesh=[[list(v.co) for v in m.vertices],[list(e.vertices) for e in m.edges],[[list(f.vertices),f.material_index] for f in m.polygons]],materials=[[s.link,s.material.name] for s in o.material_slots],images=[[i.name,list(i.size),hashlib.sha256(i.packed_file.data).hexdigest()] for i in sorted(bpy.data.images,key=lambda i:i.name) if i.packed_file])))
