import bpy,bmesh,math,sys,json
from pathlib import Path
action,path,*rest=sys.argv[sys.argv.index('--')+1:]
IS53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def state(o):
    m=o.data
    return dict(co=[list(v.co)for v in m.vertices],edges=[sorted(e.vertices)for e in m.edges],faces=[list(p.vertices)for p in m.polygons],
      material=[p.material_index for p in m.polygons],smooth=[p.use_smooth for p in m.polygons],
      seam=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],
      uv=[list(x.vector)for x in m.uv_layers[0].uv],pin=[x.value for x in m.attributes['.pn.UV'].data],
      pointValues=[x.value for x in m.attributes['Point label'].data],
      cornerValues=[x.value for x in m.attributes['Corner label'].data],
      roles=[m.uv_layers.active.name,m.uv_layers[0].active_render,m.attributes.active.name],
      schema=sorted([a.name,a.domain,a.data_type,len(a.data)]for a in m.attributes),
      **({'sharedUV':{k:None if (a:=m.attributes.get(k)) is None else [a.domain,a.data_type,[x.value for x in a.data]]for k in SHARED}} if IS53 else {}),
      selection=[p.index for p in m.polygons if p.select])
def choose(name):
    o=bpy.data.objects[name]
    for other in bpy.context.selected_objects:other.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    return o
def create_shared(m,faces,partial=False):
    for k,d in SHARED.items():
        if m.attributes.get(k):m.attributes.remove(m.attributes[k])
        if partial and k=='.uv_select_edge':continue
        a=m.attributes.new(k,'BOOLEAN',d)
        chosen=faces if d=='FACE' else {i for p in m.polygons if p.index in faces for i in p.loop_indices}
        for i,x in enumerate(a.data):x.value=i in chosen
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('Mask');m.from_pydata([(-1,-1,0),(1,-1,0),(1,1,.35),(-1,1,0),
      (4,-1,0),(6,-1,0),(6,1,0),(4,1,0),(9,-1,0),(11,-1,0),(11,1,.5),(9,1,0)],[],[(1,2,3,0),(4,5,6,7),(8,9,10,11)])
    o=bpy.data.objects.new('Mask',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    for i in range(3):
        m.materials.append(bpy.data.materials.new('Mat%d'%i));m.polygons[i].material_index=i;m.polygons[i].use_smooth=(i==1)
    m.uv_layers.new(name='UV')
    for i,l in enumerate(m.loops):m.attributes['UV'].data[i].vector=((l.vertex_index%4)*.2,i*.125)
    for name,kind,domain in (('.pn.UV','BOOLEAN','CORNER'),('Point label','FLOAT','POINT'),('Corner label','FLOAT','CORNER')):
        a=m.attributes.new(name,kind,domain);assert a.name==name and a.domain==domain and a.data_type==kind
        for i,x in enumerate(a.data):x.value=(i%3==0) if kind=='BOOLEAN' else i*.125
    m.edges[0].use_seam=True;m.edges[1].use_edge_sharp=True
    m.edges[-1].use_seam=True;m.edges[-2].use_edge_sharp=True
    m.attributes.active=m.attributes['Point label']
    if IS53:
        # Source without the native shared selector trio. The three clones
        # exercise actual authored shared selection and legacy partial flags.
        for k in SHARED:
            if m.attributes.get(k):m.attributes.remove(m.attributes[k])
        for label,selected,partial in [('Mask UV protected',{1,2},False),('Mask UV split selected',{0},False),('Mask UV partial',{0,2},True)]:
            other=o.copy();other.data=m.copy();other.name=label;bpy.context.collection.objects.link(other)
            create_shared(other.data,selected,partial)
            other.data.attributes.active=other.data.attributes['Point label']
        m.attributes.active=m.attributes['Point label']
        assert all(m.attributes.get(k) is None for k in SHARED)
        choose('Mask')
    # Expanded native fixtures: two adjacent warped quads and a single
    # concave non-planar polygon. Distinct authored face/corner data witnesses.
    for name,vertices,faces in [
        ('Adjacent',[(0,0,0),(1,0,0),(2,0,.5),(0,1,0),(1,1,.7),(2,1,0)],[(0,1,4,3),(1,2,5,4)]),
        ('Concave',[(0,0,0),(3,0,.2),(3,3,-.2),(1.5,1.2,.65),(0,3,0)],[(0,1,2,3,4)])]:
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
        other=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(other)
        for i,face in enumerate(mesh.polygons):
            mesh.materials.append(bpy.data.materials.new(name+' Mat'+str(i)));face.material_index=i;face.use_smooth=bool(i%2)
        mesh.uv_layers.new(name='UV')
        for i,loop in enumerate(mesh.loops):mesh.attributes['UV'].data[i].vector=(i*.123,i*.125)
        for label,kind,domain in (('.pn.UV','BOOLEAN','CORNER'),('Point label','FLOAT','POINT'),('Corner label','FLOAT','CORNER')):
            a=mesh.attributes.new(label,kind,domain)
            for i,x in enumerate(a.data):x.value=(i%3==0) if kind=='BOOLEAN' else i*.125
        for i,e in enumerate(mesh.edges):e.use_seam=i%2==0;e.use_edge_sharp=i%3==0
        if IS53:
            for key in SHARED:
                if mesh.attributes.get(key):mesh.attributes.remove(mesh.attributes[key])
        mesh.attributes.active=mesh.attributes['Point label']
    choose('Mask')
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
elif action=='oracle':
    o=choose(rest[0] if rest else 'Mask');m=o.data
    role=m.attributes.active.name
    original_material=m.attributes.get('material_index')
    original_default_layer=(original_material is not None and original_material.domain=='FACE' and
      original_material.data_type=='INT' and all(x.value==0 for x in original_material.data))
    bpy.context.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(m)
    for seq in (bm.faces,bm.edges,bm.verts):
        for x in seq:x.select=False
    bm.faces.ensure_lookup_table()
    for i in (json.loads(rest[1]) if len(rest)>1 else (0,1)):bm.faces[i].select_set(True)
    bm.select_flush_mode();bmesh.update_edit_mesh(m)
    assert bpy.ops.mesh.vert_connect_nonplanar('EXEC_DEFAULT',angle_limit=math.radians(5))=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    # Native may shift generic active index while inserting a topology layer;
    # preserve that role by name, just as the archive contract requires.
    if original_default_layer and m.attributes.get('material_index') is None:
        # Native BMesh conversion elides a default layer. Verify its material
        # semantics, then restore the explicitly present source schema.
        assert all(p.material_index==0 for p in m.polygons)
        a=m.attributes.new('material_index','INT','FACE')
        assert a.name=='material_index' and all(x.value==0 for x in a.data)
    m.attributes.active=m.attributes[role]
    result=state(o)
    if o.name.startswith('Mask'):assert [1,3] in result['edges'] and len(result['faces'])==4
    Path(path).write_text(json.dumps(result))
elif action=='check':
    assert state(bpy.data.objects[rest[0] if rest else 'Mask'])==json.loads(Path(path).read_text())
    print('SPLIT_NONPLANAR_NATIVE_ARCHIVE_PASS')
elif action=='inspect':
    Path(path).write_text(json.dumps(state(bpy.data.objects[rest[0] if rest else 'Mask'])))
