"""Independent native Blender Grid Fill fixture, direct oracle, archive checks."""
import bpy,bmesh,math,sys,json
from pathlib import Path

IS_53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def clear_shared(m):
    for name in SHARED:
        if a:=m.attributes.get(name):m.attributes.remove(a)
def shared(m,variant):
    clear_shared(m)
    for name,domain in SHARED.items():
        if variant=='partial' and name=='.uv_select_edge':continue
        kind='INT' if variant=='wrong type' and name=='.uv_select_edge' else 'BOOLEAN'
        a=m.attributes.new(name,kind,domain)
        if variant=='authored' and len(a.data):a.data[-1].value=True
def shared_rows(m):
    return {name:[a.domain,a.data_type,[row.value for row in a.data]]
            for name in SHARED if (a:=m.attributes.get(name)) is not None}
def pin_rows(m,name):
    a=m.attributes.get('.pn.'+name)
    return None if a is None else [a.domain,a.data_type,[row.value for row in a.data]]
def uvrows53(m,name):
    values=m.attributes[name]
    assert (values.domain,values.data_type)==('CORNER','FLOAT2')
    return [list(row.vector)for row in values.data]

EXTRA_53=("GridFill shared empty","GridFill shared authored","GridFill shared partial",
          "GridFill shared malformed","GridFill no UV with shared")
REFUSE_53=EXTRA_53[1:]

RIM="GridFill authored annulus"
WIRE="GridFill wire"
CONTROL="GridFill unrelated active"
CIRCLE="GridFill circular target"
SQUARE=[(-1,-1,0),(0,-1,0),(1,-1,0),(1,0,0),(1,1,0),(0,1,0),(-1,1,0),(-1,0,0)]
def pairs(n):return [(i,(i+1)%n) for i in range(n)]

def new(name,ring=SQUARE,faces=(),extra=(),extra_edges=(),data=None):
    if data is None:
        data=bpy.data.meshes.new(name)
        data.from_pydata(list(ring)+list(extra),pairs(len(ring))+list(extra_edges),faces)
        data.update()
    o=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(o)
    return o

def ring_ids(mesh,n=8):
    edges={frozenset(e) for e in pairs(n)}
    ids=[e.index for e in mesh.edges if frozenset(e.vertices) in edges]
    assert len(ids)==n
    return ids

def rich(o):
    m=o.data
    names=("Rim A","Fill chosen","Rim B")
    for name in names:m.materials.append(bpy.data.materials.get(name) or bpy.data.materials.new(name))
    o.active_material_index=1
    for p in m.polygons:
        p.material_index=0 if p.index%2==0 else 2
        p.use_smooth=p.index%3!=0
    uv0=m.uv_layers.new(name="Author UV");uv1=m.uv_layers.new(name="Other UV")
    m.uv_layers.active=uv1;uv0.active_render=True;uv0.active_clone=True
    if IS_53:
        for j,name in enumerate(tuple(u.name for u in m.uv_layers)):
            pin=m.attributes.new('.pn.'+name,'BOOLEAN','CORNER')
            assert pin.name=='.pn.'+name
            for p in m.polygons:
                for i in p.loop_indices:
                    co=m.vertices[m.loops[i].vertex_index].co
                    m.attributes[name].data[i].vector=(co.x*.4+j*p.index*.31,co.y*.2+j*p.index*.17)
                    m.attributes['.pn.'+name].data[i].value=i%3==0
        clear_shared(m)
    else:
        for j,uv in enumerate(m.uv_layers):
            for p in m.polygons:
                for i in p.loop_indices:
                    co=m.vertices[m.loops[i].vertex_index].co
                    uv.uv[i].vector=(co.x*.4+j*p.index*.31,co.y*.2+j*p.index*.17)
                    uv.pin[i].value=i%3==0;uv.vertex_selection[i].value=i%2==0;uv.edge_selection[i].value=i%5==0
    a=m.color_attributes.new(name="Author corners",type="BYTE_COLOR",domain="CORNER")
    b=m.color_attributes.new(name="Author points",type="FLOAT_COLOR",domain="POINT")
    for i,v in enumerate(a.data):v.color_srgb=((i%7)/6,.2,.7,.8)
    for i,v in enumerate(b.data):v.color=(i*.07,.3,.9,.4)
    m.color_attributes.active_color=a;m.color_attributes.render_color_index=m.color_attributes.find(b.name)
    m.color_attributes.default_color_name=b.name
    pv=m.attributes.new("Point scalar","FLOAT","POINT")
    for i,v in enumerate(pv.data):v.value=i*.125
    focus=m.attributes.new("Edge focus","BOOLEAN","EDGE");focus.data[0].value=True
    for p in m.polygons:p.select=p.index==0
    m.attributes.active=focus
    ids=ring_ids(m)
    m.edges[ids[0]].use_seam=True;m.edges[ids[1]].use_edge_sharp=True
    # Native original edge directions also matter for exact native loop IDs.
    m.edges[ids[0]].vertices=tuple(reversed(tuple(m.edges[ids[0]].vertices)))
    m.update()

def native_data(obj):
    m=obj.data
    return {"coords":[list(v.co) for v in m.vertices],
        "edges":[[list(e.vertices),e.use_seam,e.use_edge_sharp,e.hide] for e in m.edges],
        "faces":[[list(p.vertices),p.material_index,p.use_smooth,p.hide] for p in m.polygons],
        "loops":[[l.vertex_index,l.edge_index] for l in m.loops],
        "uv":({u.name:[uvrows53(m,u.name),pin_rows(m,u.name)]for u in m.uv_layers}if IS_53 else
              {u.name:[[list(v.vector),p.value,s.value,e.value] for v,p,s,e in zip(u.uv,u.pin,u.vertex_selection,u.edge_selection)] for u in m.uv_layers}),
        "sharedUV":shared_rows(m)if IS_53 else {},
        "uvRoles":[m.uv_layers.active_index,[[u.name,u.active_render,u.active_clone] for u in m.uv_layers]],
        "materials":[a.name if a else None for a in m.materials],"activeSlot":obj.active_material_index,
        "colorCorners":[list(c.color_srgb) for c in m.color_attributes["Author corners"].data] if m.color_attributes.get("Author corners") else [],
        "colorPoints":[list(c.color) for c in m.color_attributes["Author points"].data] if m.color_attributes.get("Author points") else [],
        "edgeFlags":[x.value for x in m.attributes["Edge focus"].data] if m.attributes.get("Edge focus") else [],
        "pointScalar":[x.value for x in m.attributes["Point scalar"].data] if m.attributes.get("Point scalar") else [],
        "focus":m.attributes.active.name if m.attributes.active else None,
        "colorRoles":[m.color_attributes.active_color.name if m.color_attributes.active_color else None,
          m.color_attributes[m.color_attributes.render_color_index].name if 0<=m.color_attributes.render_color_index<len(m.color_attributes) else None,
          m.color_attributes.default_color_name],
        "selectedFaces":[p.index for p in m.polygons if p.select],
        "selectedEdges":[e.index for e in m.edges if e.select],
        "selectedVertices":[v.index for v in m.vertices if v.select]}

def scene_data():
    return {"names":sorted(x.name for x in bpy.data.objects),
        "selected":[x.name for x in bpy.context.selected_objects],
        "active":bpy.context.view_layer.objects.active.name,
        "materials":sorted([m.name,m.users] for m in bpy.data.materials)}

def run_native(o,n,span=2,offset=0,simple=False,anchor=0):
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    ids=ring_ids(o.data,n)
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    bm=bmesh.from_edit_mesh(o.data)
    for seq in bm.verts,bm.edges,bm.faces:seq.ensure_lookup_table()
    for seq in bm.faces,bm.edges,bm.verts:
        for elem in seq:elem.select=False
    bm.select_history.clear()
    for i in ids:bm.edges[i].select_set(True)
    bm.select_flush_mode();bm.select_history.add(bm.verts[anchor])
    bmesh.update_edit_mesh(o.data)
    assert bpy.ops.mesh.fill_grid("EXEC_DEFAULT",span=span,offset=offset,use_interp_simple=simple)=={"FINISHED"}
    assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}

action,*paths=sys.argv[sys.argv.index("--")+1:]
if action=="create":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    outer=[(x*1.7,y*1.7,z) for x,y,z in SQUARE]
    ringfaces=[(i,8+i,8+(i+1)%8,(i+1)%8) for i in range(8)]
    ann=new(RIM,faces=ringfaces+[(16,17,18)],extra=outer+[(7,0,0),(8,0,0),(7,1,0)])
    rich(ann)
    wire=new(WIRE)
    circle=[(math.cos(i*math.tau/10),math.sin(i*math.tau/10),0.) for i in range(10)]
    circ=new(CIRCLE,ring=circle)
    circ.data.materials.append(bpy.data.materials["Rim A"]);circ.data.materials.append(None);circ.active_material_index=1
    # Valid open cylinder: all side faces meet cap boundary, none cross interior.
    cylinder=new("GridFill cylinder cap",faces=ringfaces,extra=[(x,y,-.7) for x,y,z in SQUARE])
    if IS_53:
        for name,variant in zip(EXTRA_53,('empty','authored','partial','wrong type','empty')):
            clone=new(name,data=(cylinder if name==EXTRA_53[-1]else ann).data.copy())
            if name!=EXTRA_53[-1]:
                clone.active_material_index=ann.active_material_index
            shared(clone.data,variant)
    print('MESH25_VERSION '+'.'.join(map(str,bpy.app.version)))
    new(CONTROL,ring=SQUARE).location.x=8
    odd=[(math.cos(i*math.tau/7),math.sin(i*math.tau/7),0.) for i in range(7)]
    new("Odd rim",ring=odd)
    concave=list(SQUARE);concave[4]=(.1,0,0);new("Concave rim",ring=concave)
    warped=[(x,y,.09*x*y) for x,y,z in SQUARE];new("Warped rim",ring=warped)
    new("Unselected chord",extra_edges=[(0,4),(2,6)])
    new("Branch",extra=[(4,0,0)],extra_edges=[(0,8)])
    new("Occupied old disk",faces=[tuple(range(8))])
    new("Overlapping triangle",faces=[(8,9,10)],extra=[(.2,.2,0),(.8,.2,0),(.2,.8,0)])
    new("Crossing face",faces=[(8,9,10)],extra=[(-3,0,-1),(3,0,-1),(0,0,1)])
    new("Crossing wire",extra=[(0,0,-1),(0,0,1)],extra_edges=[(8,9)])
    new("Interior point",extra=[(.1,.1,0)])
    new("Coincident boundary wire",extra=[(-2,-1,0),(2,-1,0)],extra_edges=[(8,9)])
    latent=new("Latent material pointer")
    latent.data.materials.append(bpy.data.materials["Rim A"])
    latent.material_slots[0].link="OBJECT"
    latent.material_slots[0].material=bpy.data.materials["Rim B"]
    latent.material_slots[0].link="DATA"
    assert latent.user_of_id(bpy.data.materials["Rim B"])>0

    new("Nonmanifold",faces=[(0,1,8),(1,0,9),(0,1,10)],extra=[(-1,-2,0),(-1,-2,1),(-1,-2,-1)])
    hidden=new("Hidden vertex");hidden.data.vertices[0].hide=True
    explicit=new("Explicit false layer",faces=ringfaces,extra=outer)
    explicit.data.attributes.new(".hide_poly","BOOLEAN","FACE")
    assert explicit.data.attributes.get(".hide_poly") is not None
    shade=new("Custom normals",faces=ringfaces,extra=outer)
    shade.data.normals_split_custom_set([(0,0,1)]*len(shade.data.loops))
    raw=new("Invalid raw material",faces=ringfaces,extra=outer)
    raw.data.materials.append(bpy.data.materials["Rim A"])
    a=raw.data.attributes.new("material_index","INT","FACE");a.data[-1].value=40000
    shared=new("Shared target");new("Shared peer",data=shared.data)
    modified=new("Disabled modifier");modified.modifiers.new("Mirror","MIRROR").show_viewport=False
    mirrored=new("Mirror edit");mirrored.data.use_mirror_x=True
    keyed=new("Shape keys");keyed.shape_key_add(name="Basis")
    lock=new("Collection restricted")
    col=bpy.data.collections.new("Restricted Grid");bpy.context.scene.collection.children.link(col)
    col.objects.link(lock);bpy.context.scene.collection.objects.unlink(lock);col.hide_select=True
    lib=Path(paths[0]).with_name("grid-fill-external.blend")
    external=bpy.data.meshes.new("External wire")
    external.from_pydata(SQUARE,pairs(8),[]);external_name=external.name
    external_object_mesh=bpy.data.meshes.new("External object wire mesh")
    external_object_mesh.from_pydata(SQUARE,pairs(8),[])
    external_object=bpy.data.objects.new("Real linked object",external_object_mesh)
    external_object_name=external_object.name
    bpy.data.libraries.write(str(lib),{external,external_object})
    bpy.data.objects.remove(external_object,do_unlink=True)
    bpy.data.meshes.remove(external_object_mesh)
    bpy.data.meshes.remove(external)
    with bpy.data.libraries.load(str(lib),link=True,relative=False) as (_src,to):
        to.meshes=[external_name]
        to.objects=[external_object_name]
    linked_object=to.objects[0]
    bpy.context.scene.collection.objects.link(linked_object)
    object_override=linked_object.override_create(remap_local_usages=False)
    object_override.name="Real Object override"
    bpy.context.scene.collection.objects.link(object_override)
    assert object_override.override_library is not None
    linked=to.meshes[0];override=linked.override_create(remap_local_usages=False)
    if IS_53:
        # Actual 5.3.1 no longer creates standalone Mesh overrides. Keep the
        # real local Object override on local single-user Mesh, and retain the
        # independently linked Mesh/Object refusals; never create fake IDs.
        assert override is None
        assert object_override and object_override.library is None and object_override.override_library
        object_override.data=linked.copy()
        assert object_override.data.library is None and object_override.data.override_library is None and object_override.data.users==1
    else:
        override_ob=new("Local Object Mesh override",data=override)
        assert override_ob.library is None and override_ob.override_library is None and override.library is None and override.override_library and override.users==1
    new("Linked Mesh",data=linked)
    control=bpy.data.objects[CONTROL];control.select_set(True);wire.select_set(True);bpy.context.view_layer.objects.active=control
    bpy.context.view_layer.update()
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=paths[0],compress=True)
elif action=="oracle":
    if IS_53:
        obj=bpy.data.objects["Real Object override"]
        assert obj.library is None and obj.override_library
        assert bpy.data.objects["Linked Mesh"].data.library
        assert bpy.data.objects["Real linked object"].library
    names=(RIM,WIRE,CIRCLE,"GridFill cylinder cap","Explicit false layer")+(EXTRA_53 if IS_53 else ())
    old={name:native_data(bpy.data.objects[name]) for name in names}
    # Native oracle on actual original fixture, with separate command
    # process and not the product's function or postvalidation.
    result={"old":old,"scene":scene_data()}
    cases=((RIM,8,2,0,False),(WIRE,8,2,0,False),(CIRCLE,10,2,-1,True),("GridFill cylinder cap",8,2,0,False))
    if IS_53:cases+=((EXTRA_53[0],8,2,0,False),)
    for name,n,span,offset,simple in cases:
        o=bpy.data.objects[name]
        run_native(o,n,span,offset,simple)
        result[name]=native_data(o)
    with open(paths[0],"w",encoding="utf-8") as f:json.dump(result,f)
elif action=="check":
    with open(paths[0],encoding="utf-8") as f:expected=json.load(f)
    updated=set(paths[1:])
    for name in (RIM,WIRE,CIRCLE,"GridFill cylinder cap","Explicit false layer")+(EXTRA_53 if IS_53 else ()):
        actual=native_data(bpy.data.objects[name])
        if name not in updated:
            assert actual==expected["old"][name],name
            continue
        old=expected["old"][name];oracle=expected[name]
        for key in ("coords","edges","faces","loops","uv","uvRoles","materials","activeSlot","colorCorners",
                    "colorPoints","edgeFlags","pointScalar","colorRoles","sharedUV"):
            assert actual[key]==oracle[key],(name,key)
        assert actual["focus"]==old["focus"],(name,actual["focus"],old["focus"])
        selected=list(range(len(old["faces"]),len(actual["faces"])))
        assert actual["selectedFaces"]==selected
        mesh=bpy.data.objects[name].data
        assert actual["selectedEdges"]==sorted({mesh.loops[i].edge_index for k in selected for i in mesh.polygons[k].loop_indices})
        assert actual["selectedVertices"]==sorted({i for k in selected for i in mesh.polygons[k].vertices})
    assert tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,False,True)
    assert scene_data()==expected["scene"],(scene_data(),expected["scene"])
    print("MESH25_NATIVE_ORACLE_ARCHIVE_PASS",bpy.app.version_string)
else:raise AssertionError(action)
