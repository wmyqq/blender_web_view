"""Independent native oracle. Constructs only test fixtures, not production geometry."""
import bpy
import bmesh
import json
import sys
from pathlib import Path

CASES=[('Bare Box',True),('Rich X Box',True)]
XY=[(-1.,-.75),(1.,-.75),(1.,.75),(-1.,.75)]
Z=[-1.,.25,2.]

def create_box(name,*,rich=False,axis=2,mutate=None):
    original=[(x,y,z)for z in Z for x,y in XY]
    coords=[p if axis==2 else (p[2],p[0],p[1]) if axis==0 else (p[1],p[2],p[0]) for p in original]
    faces=[(0,3,2,1),(8,9,10,11)]+[(k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i)for k in (0,4)for i in range(4)]
    if mutate=='Open':faces=faces[1:]
    if mutate=='Taper':coords[5]=(coords[5][0]+.1,coords[5][1],coords[5][2])
    if mutate=='Winding':faces[0]=faces[0][::-1]
    if mutate=='Extra':coords.append((7,7,7))
    m=bpy.data.meshes.new(name+' Mesh');m.from_pydata(coords,[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    if rich or mutate in ('UV','Material','Smooth','Mixed Rail'):
        # Same material/smooth per side pair, protected cap and side walls
        # deliberately different. Each panel UV map is independent affine.
        for matname in ('Cap Matte','Wall Matte','Wall Paint'):
            material=bpy.data.materials.get(matname)or bpy.data.materials.new(matname)
            m.materials.append(material)
        uv=m.uv_layers.new(name='UVMap')
        for f in m.polygons:
            if f.index<2:
                f.material_index=0
                for j,v in enumerate(f.vertices):
                    x,y,z=original[v];uv.data[f.loop_start+j].uv=(x*.25+.5,y*.25+.5)
            else:
                side=(f.index-2)%4;f.material_index=1+side%2;f.use_smooth=bool(side%2)
                left=side;right=(side+1)%4
                for j,v in enumerate(f.vertices):
                    k=v%4;z=original[v][2]
                    assert k in (left,right)
                    uv.data[f.loop_start+j].uv=(side*2+(1 if k==right else 0),(z+1)*.25)
        uv.active_render=True
        for e in m.edges:
            a,b=sorted(e.vertices)
            if (a,b)in ((0,4),(4,8)):
                e.use_seam=True;e.use_edge_sharp=True
        if mutate=='UV':
            uv.data[m.polygons[6].loop_start].uv.x+=.2
        if mutate=='Material':m.polygons[6].material_index=2
        if mutate=='Smooth':m.polygons[6].use_smooth=not m.polygons[6].use_smooth
        if mutate=='Mixed Rail':
            next(e for e in m.edges if set(e.vertices)=={4,8}).use_edge_sharp=False
    if mutate=='Hidden':m.vertices[4].hide=True
    if mutate=='Ring Seam':next(e for e in m.edges if set(e.vertices)=={4,5}).use_seam=True
    if mutate=='Attribute':
        a=m.attributes.new('Protected','FLOAT','POINT');a.data[0].value=.5
    if mutate=='Modifier':o.modifiers.new('Mirror','MIRROR')
    if mutate=='Nonmanifold':
        # Create a duplicate overlapping triangle by separate BMesh operation
        # is unnecessary; open/extra/winding tests already cover invalid shape.
        pass
    return o

def ids(m):return sorted(e.index for e in m.edges if set(e.vertices) in [{4,5},{5,6},{6,7},{7,4}])

def create(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bare=create_box('Bare Box')
    rich=create_box('Rich X Box',rich=True,axis=0)
    rich.location=(4,2,1);rich.rotation_euler=(.2,-.3,.1);rich.scale=(1.5,.75,2)
    for kind in ('Open','Taper','Winding','Extra','Hidden','Ring Seam','UV','Material','Smooth','Mixed Rail','Attribute','Modifier'):
        create_box(kind,mutate=kind)
    other=bpy.data.objects.new('Unrelated',bpy.data.meshes.new('Unrelated Mesh'))
    other.data.from_pydata([(20,0,0),(22,0,0),(20,2,0)],[],[(0,1,2)]);other.data.update()
    bpy.context.scene.collection.objects.link(other)
    a=other.data.attributes.new('Protected','FLOAT','POINT');a.data[0].value=.5
    # Existing native archive selected objects are deliberately unrelated;
    # source target element selection also differs from explicit browser ring.
    bare.data.edges[0].select=True;rich.data.polygons[0].select=True
    other.select_set(True);bpy.context.view_layer.objects.active=other
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.cursor.location=(1.25,2.5,3.75);bpy.context.view_layer.update()
    save(path)

def save(path):
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,relative_remap=True)

def direct(name,face_split):
    ctx=bpy.context;layer=ctx.view_layer;ob=layer.objects[name];m=ob.data
    selected=list(ctx.selected_objects);active=layer.objects.active;pick=ids(m)
    assert len(pick)==4
    for o in selected:o.select_set(False)
    ob.select_set(True);layer.objects.active=ob;ctx.scene.tool_settings.mesh_select_mode=(False,True,False)
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    try:
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(m);bm.edges.ensure_lookup_table()
        for i in pick:bm.edges[i].select_set(True)
        bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        assert bpy.ops.mesh.delete_edgeloop(use_face_split=face_split)=={'FINISHED'}
    finally:
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in ctx.selected_objects:o.select_set(False)
        for o in selected:o.select_set(True)
        layer.objects.active=active
    assert (len(m.vertices),len(m.edges),len(m.polygons))==(8,12,6),name
    ctx.view_layer.update()

def value(x):
    return x if type(x)in (str,int,float,bool) else list(x)

def summary():
    ctx=bpy.context;rows={}
    for o in sorted(ctx.scene.objects,key=lambda o:o.name):
        m=o.data
        rows[o.name]={'matrix':[list(r)for r in o.matrix_world],'selected':o.select_get(),
                     'verts':[list(v.co)for v in m.vertices],
                     'edges':[[list(e.vertices),e.use_seam,e.use_edge_sharp,e.select,e.hide]for e in m.edges],
                     'faces':[[list(f.vertices),f.material_index,f.use_smooth,f.select,f.hide]for f in m.polygons],
                     'selectedVertices':[v.index for v in m.vertices if v.select],
                     'selectedEdges':[e.index for e in m.edges if e.select],
                     'selectedFaces':[f.index for f in m.polygons if f.select],
                     'uv':[[u.name,u.active_render,[[x.uv[0],x.uv[1]]for x in u.data]]for u in m.uv_layers],
                     'uvActive':m.uv_layers.active_index,
                     'materialSlots':[slot.material.name if slot.material else None for slot in o.material_slots],
                     'custom':[d.value for d in m.attributes['Protected'].data]if 'Protected'in m.attributes else None,
                     'mods':[mod.type for mod in o.modifiers]}
    return {'rows':rows,'mode':list(ctx.scene.tool_settings.mesh_select_mode),
            'selectedObjects':sorted(o.name for o in ctx.selected_objects),
            'active':ctx.view_layer.objects.active.name if ctx.view_layer.objects.active else None,
            'cursor':list(ctx.scene.cursor.location),'frame':ctx.scene.frame_current}

def oracle(path):
    source=summary();states=[]
    for name,face_split in CASES:
        direct(name,face_split);states.append(summary())
    for n,data in source['rows'].items():
        if n not in [x[0]for x in CASES]:assert states[-1]['rows'][n]==data,n
    Path(path).write_text(json.dumps({'source':source,'states':states},ensure_ascii=False))

def check(path,index):
    wanted=json.loads(Path(path).read_text())['states'][int(index)]
    assert summary()==wanted
    print('MESH44_NATIVE_ORACLE_ARCHIVE_PASS')

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':create(args[1])
elif args[0]=='oracle':oracle(args[1])
elif args[0]=='check':check(args[1],args[2])
else:raise ValueError(args)
