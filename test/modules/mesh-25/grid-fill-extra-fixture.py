import bpy,bmesh,math,json,sys
from mathutils import Matrix,Vector

A="Four arbitrary planar corners"
B="Six convex irregular ring"
C="Twelve oblique asymmetric ellipse"
D="Twelve same ellipse, distinct native anchor"
E="Oblique cap from native boundary with original attributes"
F="Unrelated far original loose edge"
G="Unrelated component reversed original wire"
NAMES=[A,B,C,D,E,F,G]
def planar(x,y):
    m=Matrix.Rotation(.8,3,'X')@Matrix.Rotation(.47,3,'Y')
    return tuple(m@Vector((x,y,0))+Vector((11,-2,7)))

def ell(n):
    return [planar(2.25*math.cos(i*math.tau/n)+.17*math.sin(2*i*math.tau/n),1.1*math.sin(i*math.tau/n)) for i in range(n)]

def ring(name,coords,extra=(),faces=(),extra_edges=()):
    m=bpy.data.meshes.new(name)
    n=len(coords);edges=[(i,(i+1)%n) for i in range(n)]
    m.from_pydata(list(coords)+list(extra),edges+list(extra_edges),faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    o.location=(3,1,.2);o.rotation_euler=(.1,.3,.5);o.scale=(1.25,2.1,.8)
    o["ring"]=n
    return o

def fixture(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    ring(A,[planar(x,y) for x,y in [(0,0),(2,0),(2.4,1.8),(-.4,1.1)]])
    ring(B,[planar(x,y) for x,y in [(-2,0),(-1.4,-1.1),(.8,-1.4),(2.2,-.6),(1.4,1.3),(-.6,1.55)]])
    ring(C,ell(12));ring(D,ell(12))
    coords=ell(12)
    outer=[planar(1.6*(2.25*math.cos(i*math.tau/12)+.17*math.sin(2*i*math.tau/12)),1.6*1.1*math.sin(i*math.tau/12)) for i in range(12)]
    faces=[(i,12+i,12+(i+1)%12,(i+1)%12) for i in range(12)]
    e=ring(E,coords,extra=outer,faces=faces)
    # Additional native generic attribute kinds and active generic focus.
    m=e.data
    for name,kind,domain,attribute,values in [
      ('Review corner integer','INT','CORNER','value',lambda i:(i*31)%127-51),
      ('Review raw edge byte','INT8','EDGE','value',lambda i:(i*7)%127-64),
      ('Review point vector','FLOAT_VECTOR','POINT','vector',lambda i:(i*.13,-i*.2,2)),
      ('Review face scalar','FLOAT','FACE','value',lambda i:(i-5)*.125),
    ]:
       a=m.attributes.new(name,kind,domain)
       for i,x in enumerate(a.data):setattr(x,attribute,values(i))
    m.attributes.active=m.attributes['Review corner integer']
    # Native geometry has an extra unrelated vertex on the boundary of an
    # unselected component but lies far out of the plane/footprint.
    ring(F,ell(8),extra=[(0,0,-1),(0,0,2)],extra_edges=[(8,9)])
    g=ring(G,ell(8),extra=[(0,0,2),(0,1,2)],extra_edges=[(8,9)])
    if len(g.data.edges)>8:g.data.edges[8].vertices=tuple(reversed(tuple(g.data.edges[8].vertices)))
    ctl=bpy.data.objects.new("Unrelated originally selected active",None)
    bpy.context.scene.collection.objects.link(ctl);ctl.select_set(True)
    bpy.context.view_layer.objects.active=ctl
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)

def snapshot(o):
    m=o.data;fields={'INT':'value','INT8':'value','FLOAT':'value','BOOLEAN':'value','INT32_2D':'value','FLOAT_VECTOR':'vector'}
    def val(x):return x if isinstance(x,(int,float,bool)) else list(x)
    attrs={a.name:[a.domain,a.data_type,[val(getattr(x,fields[a.data_type])) for x in a.data]] for a in m.attributes
       if a.data_type in fields and not a.name.startswith('.select_')}
    return {'coords':[list(v.co) for v in m.vertices],'edges':[list(e.vertices) for e in m.edges],
      'faces':[list(p.vertices) for p in m.polygons],'loops':[[l.vertex_index,l.edge_index] for l in m.loops],
      'attrs':attrs,'focus':m.attributes.active.name if m.attributes.active else None,
      'selectedFaces':[p.index for p in m.polygons if p.select],
      'selectedEdges':[e.index for e in m.edges if e.select],'selectedVerts':[v.index for v in m.vertices if v.select],
      'mode':list(bpy.context.scene.tool_settings.mesh_select_mode),
      'active':bpy.context.view_layer.objects.active.name,
      'objectsSelected':[x.name for x in bpy.context.selected_objects]}

def native(o,anchor,span,offset,simple):
    before=snapshot(o)
    n=o["ring"]; ids=[e.index for e in o.data.edges if set(e.vertices) in [{i,(i+1)%n} for i in range(n)]]
    assert len(ids)==n
    for ob in bpy.context.selected_objects:ob.select_set(False)
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(o.data)
    for seq in (bm.verts,bm.edges,bm.faces):seq.ensure_lookup_table()
    for seq in (bm.faces,bm.edges,bm.verts):
        for el in seq:el.select=False
    bm.select_history.clear()
    for i in ids:bm.edges[i].select_set(True)
    bm.select_flush_mode();bm.select_history.add(bm.verts[anchor])
    bmesh.update_edit_mesh(o.data,loop_triangles=False,destructive=False)
    res=bpy.ops.mesh.fill_grid('EXEC_DEFAULT',span=span,offset=offset,use_interp_simple=simple)
    bpy.ops.object.mode_set(mode='OBJECT')
    after=snapshot(o)
    return {'before':before,'after':after,'result':sorted(res),'params':[anchor,span,offset,simple]}

mode,*args=sys.argv[sys.argv.index('--')+1:]
if mode=='create':fixture(args[0])
elif mode=='inspect':print('M25_EXTRA '+json.dumps({n:snapshot(bpy.data.objects[n]) for n in NAMES}))
elif mode=='oracle':print('M25_EXTRA '+json.dumps(native(bpy.data.objects[args[0]],int(args[1]),int(args[2]),int(args[3]),args[4]=='1')))
