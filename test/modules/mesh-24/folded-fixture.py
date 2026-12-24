"""Native fixture with camera-derived *test* fractions; no camera in API."""
import bpy,bmesh,math,json,pathlib,sys,os
from types import SimpleNamespace
from mathutils import Vector
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b,strict=True))
k=SimpleNamespace(mix=mix)
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'mesh-21'))
import knife_uv53_fixture as compat
bpy.ops.wm.read_factory_settings(use_empty=True)
materials=[bpy.data.materials.new(n) for n in ("Fold blue","Fold amber","Fold cyan")]
for m,c in zip(materials,((.07,.23,.59,1),(.65,.34,.1,1),(.08,.57,.65,1))):m.diffuse_color=c
def strip(name,angles,*,offset=0):
    x=z=0.
    verts=[(x,0,z),(x,2,z)]
    for theta in angles:
        x+=2*math.cos(math.radians(theta));z+=2*math.sin(math.radians(theta))
        verts.extend(((x,0,z),(x,2,z)))
    faces=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(angles))]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,(),faces)
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.location.y=offset
    for m in materials:me.materials.append(m)
    attrib=me.attributes.new('fold_source','INT','FACE')
    for i,p in enumerate(me.polygons):p.material_index=i%3;p.use_smooth=False;attrib.data[i].value=100+i
    for nm in ("Fold UV","Fold seam UV"):me.uv_layers.new(name=nm)
    me.uv_layers.active_index=1;me.uv_layers[0].active_render=True
    for li,name in enumerate(tuple(u.name for u in me.uv_layers)):
        uv=me.uv_layers[name]
        if compat.IS_53:compat.pin(me,name)
        for f in me.polygons:
            off=3*f.index+2*li
            for i in f.loop_indices:
                vi=me.loops[i].vertex_index;x,y,z=me.vertices[vi].co
                coord=(off+.23*x+.17*z+.11*y,-off+.27*y-.04*x+.07*z)
                if compat.IS_53:
                    me.attributes[name].data[i].vector=coord
                    me.attributes['.pn.'+name].data[i].value=vi%3==2
                else:
                    uv.uv[i].vector=coord
                    uv.pin[i].value=vi%3==2
    if compat.IS_53:compat.clear(me)
    pc=me.color_attributes.new(name='Fold Point',type='FLOAT_COLOR',domain='POINT')
    cc=me.color_attributes.new(name='Fold Corner',type='BYTE_COLOR',domain='CORNER')
    for i,v in enumerate(me.vertices):
        x,y,z=v.co;pc.data[i].color=(.23+.03*x,.11+.13*y,.29+.03*z,.8)
    for f in me.polygons:
        for i in f.loop_indices:cc.data[i].color_srgb=(.10+.08*f.index,.24,.45,.7)
    me.color_attributes.active_color=cc
    me.color_attributes.render_color_index=next(i for i,c in enumerate(me.color_attributes) if c.name==pc.name)
    me.color_attributes.default_color_name=pc.name
    me.polygons[0].select=True
    focus=me.attributes.new('Fold focus','FLOAT','EDGE');me.attributes.active=focus
    for e in me.edges:
        if len(e.vertices)==2:
            a,b=(me.vertices[i].co for i in e.vertices)
            if abs(a.y-b.y)>1.9 and a.x>1e-6 and a.x<x-1e-6:
                e.use_seam=True;e.use_edge_sharp=True
    return ob


def load(ob):
    b=bmesh.new();b.from_mesh(ob.data)
    for seq in (b.verts,b.edges,b.faces):seq.ensure_lookup_table();seq.index_update()
    return b

def edge(b,a,c):return b.edges.get((b.verts[a],b.verts[c])).index
def on(b,a,c,t):return {"e":edge(b,a,c),"from":a,"t":float(t)}

def counts(b):return (len(b.verts),len(b.edges),len(b.faces),sum(len(f.verts) for f in b.faces))


two=strip("Fold · 两面",(0,35))
visual=os.getenv("MESH24_VISUAL_ONLY")=="two"
if not visual:
    three=strip("Fold · 三面与邻面",(-25,14,-16,32,48),offset=4)
    if compat.IS_53:compat.shared(three.data,'empty')
bpy.context.view_layer.objects.active=two;two.select_set(True)
scene=bpy.context.scene
scene.render.resolution_x=800;scene.render.resolution_y=600
camera_data=bpy.data.cameras.new("Native camera projection witness")
camera=bpy.data.objects.new("Native camera projection witness",camera_data)
bpy.context.collection.objects.link(camera)
camera.location=(5,-7,13)
camera.rotation_euler=(Vector((4,3,0))-camera.location).to_track_quat("-Z","Y").to_euler()
camera_data.lens=45
scene.camera=camera
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
pm=camera.calc_matrix_camera(dg,x=800,y=600,scale_x=1,scale_y=1)@camera.matrix_world.inverted()

def project(ob,p):
    q=pm@(ob.matrix_world@Vector((*p,1)))
    assert q.w>0
    return (q.x/q.w,q.y/q.w,q.z/q.w,q.w)

def sub2(a,b):return (a[0]-b[0],a[1]-b[1])
def cross2(a,b):return a[0]*b[1]-a[1]*b[0]

def derive_perspective(ob,bm,begin,end,columns):
    # Actual Blender camera projection generates the browser-style inputs.
    # Native validate_folded has no access to this camera or screen data.
    first=on(bm,2*columns[0],2*columns[0]+1,begin)
    last=on(bm,2*columns[-1],2*columns[-1]+1,end)
    local=lambda u,v,t:k.mix(tuple(bm.verts[u].co),tuple(bm.verts[v].co),t)
    p=project(ob,local(2*columns[0],2*columns[0]+1,begin))
    q=project(ob,local(2*columns[-1],2*columns[-1]+1,end))
    U=sub2(q,p);progress=0.
    pins=[first];tests=[]
    for c in columns[1:-1]:
        a=project(ob,bm.verts[2*c].co);b=project(ob,bm.verts[2*c+1].co)
        ed=sub2(b,a);w=sub2(a,p);den=cross2(U,ed)
        s=cross2(w,U)/den
        u=cross2(w,ed)/den
        assert progress<u<1 and 0<s<1
        progress=u
        t=(s/b[3])/((1-s)/a[3]+s/b[3])
        pins.append(on(bm,2*c,2*c+1,t))
        ureal=project(ob,local(2*c,2*c+1,t))
        same=abs(cross2(sub2(ureal,p),U))/math.hypot(*U)
        # If naïve 2D t is sent to native it is not the cut point.
        wrong=project(ob,local(2*c,2*c+1,s))
        delta=abs(cross2(sub2(wrong,p),U))/math.hypot(*U)
        assert same<2e-6
        tests.append((c,round(t,8),round(s,8),round(same,9),round(delta,8)))
    pins.append(last)
    assert all(abs(v)<1 for pnt in (p,q) for v in pnt[:3])
    assert max(n[4] for n in tests)>1e-5
    return pins,tests



folder=pathlib.Path(sys.argv[-1]).resolve().parent
cases=[(two,[0,1],[0,1,2])]
if not visual:cases.append((three,[1,2,3],[1,2,3,4]))
oracle={}
for ob,faces,cols in cases:
    b=load(ob);pins,test=derive_perspective(ob,b,.2,.7,cols)
    actual=[]
    for row in pins:
        e=b.edges[row["e"]]
        a=next(v for v in e.verts if v.index==row["from"])
        q=e.other_vert(a)
        actual.append(list(mix(tuple(a.co),tuple(q.co),row["t"])))
    b.free()
    oracle[ob.name]={"faces":faces,"points":pins,"positions":actual,
        "sourceCounts":[len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons),len(ob.data.loops)],
        "screenProof":test}
if not visual:
    a=strip("Fold · 共面旧刀切",(0,0),offset=8)
    a=strip("Fold · 过陡",(0,70),offset=12)
    a=strip("Fold · 翘曲",(0,10),offset=16);a.data.vertices[1].co.z=.1
    a=strip("Fold · 折返",(0,50),offset=20)
    a=strip("Fold · 隐面",(0,30),offset=24);a.data.polygons[1].hide=True
    a=strip("Fold · 隐邻点",(0,15,30,10),offset=28);a.data.vertices[0].hide=True
    a=strip("Fold · 超面数",tuple(range(9)),offset=32)
    a=strip("Fold · 原始材质异常",(0,15,30),offset=36);a.data.attributes["material_index"].data[2].value=65536
    a=strip("Fold · 自定义角法线",(0,25),offset=40)
    a.data.normals_split_custom_set([(.1,.1,math.sqrt(.98)) for _ in a.data.loops])
    a=strip("Fold · 修改器",(0,25),offset=44);a.modifiers.new("Mirror","MIRROR")
    nm=bpy.data.meshes.new("Fold nonmanifold")
    nm.from_pydata(((0,0,0),(0,2,0),(2,0,0),(2,2,0),(4,0,.4),(4,2,.4),(1,1,1)),(),
        ((0,2,3,1),(2,4,5,3),(2,3,6)))
    a=bpy.data.objects.new("Fold · 非流形",nm);bpy.context.collection.objects.link(a);a.location.y=48
    if compat.IS_53:
        compat.clone_variants(two,'Fold53 · ')
        nouv=strip('Fold53 · no UV',(0,35),offset=60)
        while nouv.data.uv_layers:nouv.data.uv_layers.remove(nouv.data.uv_layers[0])
        compat.clear(nouv.data)
    # Real linked mesh->native library override. This historically passed
    # the legacy editable() predicate, yet edits could vanish on reopening.
    library=folder/"fold-native-library.blend"
    ls=strip("Fold source library mesh",(0,25))
    lm=ls.data;source_name=lm.name;object_name=ls.name
    bpy.data.libraries.write(str(library),{lm,ls}if compat.IS_53 else {lm})
    bpy.data.objects.remove(ls,do_unlink=True);bpy.data.meshes.remove(lm,do_unlink=False)
    with bpy.data.libraries.load(str(library),link=True,relative=False) as (src,dst):
        dst.meshes=[source_name]
        if compat.IS_53:dst.objects=[object_name]
    linked=dst.meshes[0]
    override=linked.override_create(remap_local_usages=False)
    if compat.IS_53:
        assert override is None
        ref=dst.objects[0];bpy.context.collection.objects.link(ref)
        local=ref.override_create(remap_local_usages=False)
        assert local and local.library is None and local.override_library
        local.name="Fold · 真实覆写 Object";local.data=linked.copy()
        bpy.context.collection.objects.link(local);local.location.y=52
        assert local.data.library is None and local.data.override_library is None and local.data.users==1
    else:
        local=bpy.data.objects.new("Fold · 真实覆写 Mesh",override)
        bpy.context.collection.objects.link(local);local.location.y=52
        assert local.library is None and local.override_library is None and override.library is None and override.override_library
        assert override.is_editable and override.users==1
    other=bpy.data.objects.new("Fold · 链接 Mesh",linked)
    bpy.context.collection.objects.link(other);other.location.y=56
bpy.context.view_layer.objects.active=two;two.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
(folder/"folded-oracle.json").write_text(json.dumps(oracle),encoding="utf8")
print("MESH24 REAL NATIVE FIXTURE PASS",bpy.app.version_string)
