"""Independent Blender native oracle: no production-module imports."""
import bpy
import bmesh
import json
import sys
from pathlib import Path

POINTS=[(.1,0,0),(1.234567,0,0),(5.3,0,0),(12.2,2.3,0),(16.4,2.3,0),(30,0,0),(32,1,0),(40,0,0)]
EDGES=[(0,1),(1,2),(3,4),(5,6)]
CASES=[("Independent Wires",[0,1,2,3,4]),("Single Transformed Path",[0,1,2])]

def make(name,points=POINTS,edges=EDGES,faces=()):
    mesh=bpy.data.meshes.new(name+' Mesh');mesh.from_pydata(points,edges,faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(obj)
    return obj

def create(path):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for mesh in list(bpy.data.meshes):
        if mesh.users==0:bpy.data.meshes.remove(mesh)
    main=make(CASES[0][0])
    other=make(CASES[1][0]);other.location=(2,3,4);other.rotation_euler=(.2,-.3,.4);other.scale=(1.5,.75,2)
    make('Branch',[(0,0,0),(1,0,0),(2,1,0),(2,-1,0)],[(0,1),(1,2),(1,3)])
    make('Loop',[(0,0,0),(1,0,0),(1,1,0)],[(0,1),(1,2),(2,0)])
    make('Overlapping Boxes',[(0,0,0),(5,0,0),(2,0,0),(6,0,0)],[(0,1),(2,3)])
    make('Faced Triangle',[(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)])
    hidden=make('Hidden');hidden.data.vertices[1].hide=True;hidden.data.edges[0].hide=True
    marked=make('Marked');marked.data.edges[0].use_seam=True
    rich=make('Attribute');a=rich.data.attributes.new('unsupported','FLOAT','POINT');a.data[0].value=.75
    group=make('Vertex Group');group.vertex_groups.new(name='Unsupported').add([0],1.0,'REPLACE')
    material=make('Material');material.data.materials.append(bpy.data.materials.new('Unsupported material'))
    mirrored=make('Modifier');mirrored.modifiers.new('Mirror','MIRROR')
    # Native selection in archive deliberately differs from browser vertex intent.
    main.data.vertices[-1].select=True;main.data.edges[-1].select=True
    scene=bpy.context.scene
    scene.tool_settings.mesh_select_mode=(False,True,False)
    scene.tool_settings.use_mesh_automerge=False;scene.tool_settings.use_mesh_automerge_and_split=False
    scene.cursor.location=(1.25,2.5,3.75)
    marked.select_set(True);material.select_set(True);bpy.context.view_layer.objects.active=marked
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=path)

def coords(mesh):
    return [tuple(v.co) for v in mesh.vertices]

def attr_values(mesh):
    result=[]
    for a in mesh.attributes:
        if a.name.startswith('.select_'):continue
        vals=[]
        for v in a.data:
            field=next((n for n in ('value','vector','color','color_srgb') if hasattr(v,n)),None)
            assert field is not None,(a.name,a.data_type)
            x=getattr(v,field)
            vals.append(x if isinstance(x,(bool,int,float,str)) else list(x))
        result.append((a.name,a.domain,a.data_type,vals))
    return sorted(result,key=lambda a:a[0])

def summary(obj):
    mesh=obj.data;points=coords(mesh)
    return {'vertices':sorted(points),
            'edges':sorted(tuple(sorted(points[i] for i in e.vertices)) for e in mesh.edges),
            'faces':sorted(tuple(sorted(points[i] for i in p.vertices)) for p in mesh.polygons),
            'selected':sorted(points[v.index] for v in mesh.vertices if v.select),
            'selectedEdges':sorted(tuple(sorted(points[i] for i in e.vertices)) for e in mesh.edges if e.select),
            'selectedFaces':sorted(tuple(sorted(points[i] for i in p.vertices)) for p in mesh.polygons if p.select),
            'matrix':[[float(x) for x in row] for row in obj.matrix_world],
            'hiddenVertices':sorted(points[v.index] for v in mesh.vertices if v.hide),
            'hiddenEdges':sorted(tuple(sorted(points[i] for i in e.vertices)) for e in mesh.edges if e.hide),
            'seam':sorted(tuple(sorted(points[i] for i in e.vertices)) for e in mesh.edges if e.use_seam),
            'sharp':sorted(tuple(sorted(points[i] for i in e.vertices)) for e in mesh.edges if e.use_edge_sharp),
            'mods':[m.type for m in obj.modifiers],
            'materials':[m.name for m in mesh.materials],
            'attrs':attr_values(mesh),'attrActive':mesh.attributes.active.name if mesh.attributes.active else None,
            'uvActive':mesh.uv_layers.active_index}

def scene_state():
    ctx=bpy.context
    return {'objects':{o.name:summary(o) for o in ctx.scene.objects if o.type=='MESH'},
            'active':ctx.view_layer.objects.active.name if ctx.view_layer.objects.active else None,
            'selected':sorted(o.name for o in ctx.selected_objects),'cursor':list(ctx.scene.cursor.location),
            'mode':list(ctx.scene.tool_settings.mesh_select_mode),'frame':ctx.scene.frame_current,
            'scenes':sorted(s.name for s in bpy.data.scenes),'meshes':sorted(m.name for m in bpy.data.meshes)}

def direct(name,ids):
    # Independent direct native Blender oracle. No source certificates/production code.
    ctx=bpy.context;layer=ctx.view_layer;obj=layer.objects[name]
    saved=list(ctx.selected_objects);active=layer.objects.active
    for o in saved:o.select_set(False)
    obj.select_set(True);layer.objects.active=obj
    ctx.scene.tool_settings.mesh_select_mode=(True,False,False)
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    try:
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(obj.data);bm.verts.ensure_lookup_table()
        for i in ids:bm.verts[i].select_set(True)
        bm.select_flush_mode()
        bmesh.update_edit_mesh(obj.data,loop_triangles=False,destructive=False)
        assert bpy.ops.mesh.merge(type='COLLAPSE',uvs=False)=={'FINISHED'}
    finally:
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in ctx.selected_objects:o.select_set(False)
        for o in saved:o.select_set(True)
        layer.objects.active=active
    ctx.view_layer.update()

def oracle(path):
    before=scene_state();states=[]
    for name,ids in CASES:
        direct(name,ids)
        states.append(scene_state())
    assert len(states[0]['objects'][CASES[0][0]]['vertices'])==5
    assert len(states[0]['objects'][CASES[0][0]]['selected'])==2
    assert len(states[1]['objects'][CASES[1][0]]['vertices'])==6
    assert len(states[1]['objects'][CASES[1][0]]['selected'])==1
    for key in before['objects']:
        if key not in {n for n,_ in CASES}:assert states[1]['objects'][key]==before['objects'][key],key
    Path(path).write_text(json.dumps({'before':before,'states':states},ensure_ascii=False))

def check(path,idx):
    expect=json.loads(Path(path).read_text())['states'][int(idx)]
    # Round-trip JSON for native tuples and arrays.
    got=json.loads(json.dumps(scene_state(),ensure_ascii=False))
    assert got==expect,(got,expect)
    print('MESH43_NATIVE_ORACLE_ARCHIVE_PASS')

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':create(args[1])
elif args[0]=='oracle':oracle(args[1])
elif args[0]=='check':check(args[1],args[2])
else:raise ValueError(args)
