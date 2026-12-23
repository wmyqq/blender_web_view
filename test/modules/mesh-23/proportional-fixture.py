"""Synthetic proportional movement fixtures, independent direct native oracle."""
import bpy,bmesh,sys,json,math
from pathlib import Path
from mathutils import Matrix

PRIMARY="Proportional primary"
SCALED="Proportional scaled"
CO=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(.5,.1,0),(3,3,0)]
FACES=[(0,1,2,3)]

def new(name,coords=CO,data=None):
    if data is None:
        data=bpy.data.meshes.new(name)
        data.from_pydata(coords,(),FACES)
        data.update()
    obj=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(obj)
    return obj

def authored(obj):
    m=obj.data
    for n in ("A","B"):m.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
    m.polygons[0].material_index=1
    uv=m.uv_layers.new(name="Author UV")
    for i in range(len(m.loops)):
        uv.uv[i].vector=(.13*i,.71*i)
        uv.pin[i].value=i==0
        uv.vertex_selection[i].value=i==1
    m.edges[0].use_seam=True
    m.edges[1].use_edge_sharp=True
    color=m.color_attributes.new(name="Author Color",type="FLOAT_COLOR",domain="POINT")
    for i,v in enumerate(color.data):v.color=(i*.1,.32,.07,1)
    focus=m.attributes.new("Author Focus","BOOLEAN","EDGE")
    focus.data[0].value=True
    m.attributes.active=focus
    m.attributes.new(".hide_poly","BOOLEAN","FACE") # explicit false retained
    for v in m.vertices:v.select=v.index in (2,3)
    for e in m.edges:e.select=e.index==0
    m.polygons[0].select=True
    m.attributes.active=focus

def metadata(obj):
    m=obj.data
    uv=m.uv_layers["Author UV"]
    return {
      "vertices":[[v.select,v.hide] for v in m.vertices],
      "edges":[[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in m.edges],
      "faces":[[list(p.vertices),p.select,p.hide,p.material_index] for p in m.polygons],
      "materials":[m.name for m in m.materials],
      "uv":[[list(v.vector),p.value,s.value] for v,p,s in zip(uv.uv,uv.pin,uv.vertex_selection)],
      "color":[list(v.color) for v in m.color_attributes["Author Color"].data],
      "focus": m.attributes.active.name,
      "edgeFlag":[v.value for v in m.attributes["Author Focus"].data],
      "explicitFalse":[v.value for v in m.attributes[".hide_poly"].data],
      "schema": sorted((a.name,a.domain,a.data_type) for a in m.attributes),
      "matrix":[list(row) for row in obj.matrix_world],
    }

def coords(obj):return [list(v.co) for v in obj.data.vertices]

action,*paths=sys.argv[sys.argv.index("--")+1:]
if action=="fixture":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a=new(PRIMARY);authored(a)
    b=new(SCALED);authored(b)
    # Native authored reverse endpoint direction must survive the
    # scratch reconstruction, not just the original edge sets.
    b.data.edges[0].vertices=tuple(reversed(tuple(b.data.edges[0].vertices)))
    b.data.update()
    b.matrix_world=Matrix.Translation((7,-2,4)) @ Matrix.Rotation(.6,4,"Y") @ Matrix.Diagonal((2,.5,1.5,1))
    hidden=new("Hidden vertex");hidden.data.vertices[2].hide=True
    near=new("Large coords",[(x+1000,y,z) for x,y,z in CO])
    large=new("Large world");large.location.x=9999.5
    negative=new("Negative scale");negative.scale.x=-1
    scaled=new("Tiny scale");scaled.scale.x=.01
    mod=new("Modifier");mod.modifiers.new("Disabled","MIRROR").show_viewport=False
    mirror=new("Mirror edit");mirror.data.use_mirror_x=True
    key=new("Shape");key.shape_key_add(name="Basis")
    shared=new("Shared 1");new("Shared 2",data=shared.data)
    lock=new("Collection locked")
    col=bpy.data.collections.new("Locked collection")
    bpy.context.scene.collection.children.link(col)
    col.objects.link(lock);bpy.context.scene.collection.objects.unlink(lock);col.hide_select=True
    # A true separately saved source library, not fake Python ID flags.
    lib=Path(paths[0]).with_name("external-mesh.blend")
    original_mesh=bpy.data.meshes.new("External Original Mesh")
    original_mesh.from_pydata(CO,(),FACES)
    original_name=original_mesh.name
    bpy.data.libraries.write(str(lib),{original_mesh})
    bpy.data.meshes.remove(original_mesh)
    with bpy.data.libraries.load(str(lib),link=True,relative=False) as (available,items):
        assert original_name in available.meshes
        items.meshes=[original_name]
    linked=items.meshes[0]
    ov=linked.override_create(remap_local_usages=False)
    assert ov.override_library and ov.library is None
    # Exactly the historical trap: old editable(ob) would return True.
    override_ob=new("Local object override Mesh",data=ov)
    assert override_ob.library is None and override_ob.override_library is None and ov.users==1
    new("Linked Mesh",data=linked)
    # Duplicate exact topology is a valid synthetic archive witness whose
    # source bitfields are never passed into native transform on a request.
    duplicate=bpy.data.meshes.new("Duplicate faces")
    duplicate.from_pydata(CO,(),[(0,1,2,3),(0,1,2,3)])
    new("Duplicate faces",data=duplicate)
    bpy.context.view_layer.objects.active=a
    a.select_set(True);b.select_set(True)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=paths[0],compress=True)
elif action=="oracle":
    original=bpy.data.objects[SCALED]
    # Real bpy.ops on the actual target, no product module calls.
    m=original.data
    override=bpy.data.objects["Local object override Mesh"]
    assert override.library is None and override.override_library is None
    assert override.data.library is None and override.data.override_library and override.data.users==1
    baseline={"primary":coords(bpy.data.objects[PRIMARY]),"scaled":coords(original),
              "override":coords(override),
              "metadata":metadata(original),"primaryMetadata":metadata(bpy.data.objects[PRIMARY]),
              "objectSelection":[o.name for o in bpy.context.view_layer.objects if o.select_get()],
              "activeObject":bpy.context.view_layer.objects.active.name,
              "objects":sorted(o.name for o in bpy.data.objects),
              "scenes":sorted(s.name for s in bpy.data.scenes)}
    for ob in bpy.context.selected_objects:ob.select_set(False)
    original.select_set(True);bpy.context.view_layer.objects.active=original
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table()
    for seq in (bm.faces,bm.edges,bm.verts):
        for elem in seq:elem.select=False
    bm.verts[0].select_set(True);bm.select_flush_mode();bmesh.update_edit_mesh(m)
    assert bpy.ops.transform.translate("EXEC_DEFAULT",value=(.24,-.33,.67),
        orient_type='GLOBAL',mirror=False,use_proportional_edit=True,proportional_edit_falloff="SMOOTH",
        proportional_size=2.,use_proportional_connected=True,use_proportional_projected=False,
        snap=False,use_snap_project=False,use_automerge_and_split=False)=={"FINISHED"}
    bpy.ops.object.mode_set(mode="OBJECT")
    baseline["native"]=coords(original)
    with open(paths[0],"w",encoding="utf-8") as file:json.dump(baseline,file)
elif action=="check":
    with open(paths[0],encoding="utf-8") as f:base=json.load(f)
    a=bpy.data.objects[PRIMARY];b=bpy.data.objects[SCALED]
    override=bpy.data.objects["Local object override Mesh"]
    assert override.data.override_library and coords(override)==base["override"]
    assert coords(a)==base["primary"]
    assert all(math.dist(a,b)<1e-6 for a,b in zip(coords(b),base["native"]))
    def canon(value):return json.loads(json.dumps(value))
    assert canon(metadata(a))==base["primaryMetadata"]
    assert canon(metadata(b))==base["metadata"]
    assert [o.name for o in bpy.context.view_layer.objects if o.select_get()]==base["objectSelection"]
    assert bpy.context.view_layer.objects.active.name==base["activeObject"]
    assert sorted(o.name for o in bpy.data.objects)==base["objects"]
    assert sorted(s.name for s in bpy.data.scenes)==base["scenes"]
    print("MESH23_NATIVE_ORACLE_ARCHIVE_PASS",bpy.app.version_string)
