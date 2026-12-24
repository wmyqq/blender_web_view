"""Independent E-region native macro oracle; test-only mesh construction."""
import bpy
import bmesh
import json
import sys
from pathlib import Path
from mathutils import Vector

CASES=[('Single Point',0,'X',1.25),('Fractional Endpoint',2,'Z',-.75)]
BASE=[(.11,.13,.17),(1.13,.8,.29),(2.63,.23,.37),(10.2,1.2,0.),(20.,2.,0.),(21.,3.,0.)]
EDGES=[(0,1),(1,2),(4,5)]

def make(name,coords,edges,faces=()):
    m=bpy.data.meshes.new(name+' Mesh');m.from_pydata(coords,edges,faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o);return o

def create(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    first=make('Single Point',[(.1,.2,.3)],[])
    second=make('Fractional Endpoint',BASE,EDGES)
    second.location=(4.1,2.3,1.7);second.rotation_euler=(.2,-.3,.1);second.scale=(1.5,.75,2.)
    for name in ['Hidden','Seam','Sharp','Attribute','Material','Modifier','Shared','Coincident','Mirrored']:
        pts=list(BASE)
        if name=='Coincident':pts[1]=pts[0]
        o=make(name,pts,EDGES);m=o.data
        if name=='Hidden':m.vertices[0].hide=True
        if name=='Seam':m.edges[0].use_seam=True
        if name=='Sharp':m.edges[0].use_edge_sharp=True
        if name=='Attribute':a=m.attributes.new('Protected','FLOAT','POINT');a.data[0].value=.5
        if name=='Material':m.materials.append(bpy.data.materials.new('Kept Material'))
        if name=='Modifier':o.modifiers.new('Mirror','MIRROR')
        if name=='Shared':
            peer=bpy.data.objects.new('Shared Peer',m);bpy.context.scene.collection.objects.link(peer)
        if name=='Mirrored':o.scale.x=-1
    make('Branch',BASE[:4],[(0,1),(0,2),(0,3)])
    make('Closed Wire',BASE[:3],[(0,1),(1,2),(2,0)])
    make('Face',BASE[:3],[],[(0,1,2)])
    make('Vertex Collision',[(0.,0.,0.),(1.,0.,0.)],[])
    make('Edge Collision',[(0.,0.,0.),(1.,-1.,0.),(1.,1.,0.)],[(1,2)])
    make('Incident Overlap',[(0.,0.,0.),(2.,0.,0.)],[(0,1)])
    xy=[(-1.,-.75),(1.,-.75),(1.,.75),(-1.,.75)]
    coords=[(x,y,z)for z in (-1.,.25,2.)for x,y in xy]
    faces=[(0,3,2,1),(8,9,10,11)]+[(k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i)for k in (0,4)for i in range(4)]
    make('Ring Peer',coords,[],faces)
    other=make('Unrelated',[(30,0,0),(32,0,0),(30,2,0)],[],[(0,1,2)])
    a=other.data.attributes.new('Protected','FLOAT','POINT');a.data[0].value=.75
    uv=other.data.uv_layers.new(name='UVMap')
    for i,l in enumerate(uv.data):l.uv=(.25*i,.5)
    first.data.vertices[0].select=True;second.data.vertices[-1].select=True
    other.select_set(True);bpy.context.view_layer.objects.active=other
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.context.scene.cursor.location=(1.25,2.5,3.75);bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True,relative_remap=True)

def direct(name,source,axis,distance):
    ctx=bpy.context;layer=ctx.view_layer;ob=layer.objects[name];m=ob.data
    selected=list(ctx.selected_objects);active=layer.objects.active
    before=(len(m.vertices),len(m.edges))
    # Independent E-region macro oracle, different operator entry from production
    # extrude_vertices_move. Official source routes the single-point E region
    # case to the same native individual-vertex helper, then numeric translate.
    world=ob.matrix_world.to_3x3()@Vector(tuple(distance if a==axis else 0. for a in 'XYZ'))
    for o in selected:o.select_set(False)
    ob.select_set(True);layer.objects.active=ob;ctx.scene.tool_settings.mesh_select_mode=(True,False,False)
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    try:
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table()
        bm.verts[source].select_set(True);bm.select_history.add(bm.verts[source])
        bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
        assert bpy.ops.mesh.extrude_region_move('EXEC_DEFAULT',TRANSFORM_OT_translate={
            'value':tuple(world),'orient_type':'GLOBAL','constraint_axis':(False,False,False),
            'mirror':False,'use_proportional_edit':False,'snap':False,'use_automerge_and_split':False})=={'FINISHED'}
    finally:
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in ctx.selected_objects:o.select_set(False)
        for o in selected:o.select_set(True)
        layer.objects.active=active
    assert (len(m.vertices),len(m.edges),len(m.polygons))==(before[0]+1,before[1]+1,0),name
    ctx.view_layer.update()

def summary():
    ctx=bpy.context;rows={}
    for o in sorted(ctx.scene.objects,key=lambda o:o.name):
        m=o.data
        rows[o.name]={'matrix':[list(r)for r in o.matrix_world],'selected':o.select_get(),
         'mesh':m.name,'users':m.users,
         'verts':[[list(v.co),v.select,v.hide]for v in m.vertices],
         'edges':[[list(e.vertices),e.use_seam,e.use_edge_sharp,e.select,e.hide]for e in m.edges],
         'faces':[[list(f.vertices),f.material_index,f.use_smooth,f.select,f.hide]for f in m.polygons],
         'selectedVertices':[v.index for v in m.vertices if v.select],
         'selectedEdges':[e.index for e in m.edges if e.select],
         'selectedFaces':[f.index for f in m.polygons if f.select],
         'uv':[[u.name,u.active_render,[[x.uv[0],x.uv[1]]for x in u.data]]for u in m.uv_layers],
         'material':[s.material.name if s.material else None for s in o.material_slots],
         'custom':[d.value for d in m.attributes['Protected'].data]if 'Protected'in m.attributes else None,
         'attrs':sorted([a.name,a.domain,a.data_type]for a in m.attributes),
         'mods':[mod.type for mod in o.modifiers]}
    return {'rows':rows,'mode':list(ctx.scene.tool_settings.mesh_select_mode),
            'selectedObjects':sorted(o.name for o in ctx.selected_objects),
            'active':ctx.view_layer.objects.active.name if ctx.view_layer.objects.active else None,
            'cursor':list(ctx.scene.cursor.location),'frame':ctx.scene.frame_current}

def oracle(path):
    before=summary();states=[]
    for case in CASES:
        direct(*case);states.append(summary())
    for name,row in before['rows'].items():
        if name not in [c[0]for c in CASES]:assert states[-1]['rows'][name]==row,name
    Path(path).write_text(json.dumps({'source':before,'states':states},ensure_ascii=False))

def check(path,index):
    expected=json.loads(Path(path).read_text())['states'][int(index)]
    assert summary()==expected
    print('MESH46_NATIVE_ORACLE_ARCHIVE_PASS')

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':create(args[1])
elif args[0]=='oracle':oracle(args[1])
elif args[0]=='check':check(args[1],args[2])
else:raise ValueError(args)
