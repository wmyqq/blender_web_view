"""Synthetic mixed and sharp face-shading witness."""
import bpy, json, sys

def wedge(name, x=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(0,0,0),(2,0,0),(0,2,0),(0,0,2),(0,3,2)], [],
                     [(0,1,2),(1,0,3),(0,2,4)])
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    ob.location.x=x
    for label in ('Neutral','Contrast'):
        mesh.materials.append(bpy.data.materials.get(label) or bpy.data.materials.new(label))
    mesh.polygons[2].material_index=1
    for edge in mesh.edges:
        key=tuple(sorted(edge.vertices))
        edge.use_edge_sharp=key==(0,2) or name=='Sharp wedge' and key==(0,1)
        edge.use_seam=key==(1,2)
    for i,loop in enumerate(mesh.uv_layers.new(name='Witness UV').data):
        loop.uv=(i/16,(i+1)/16)
    return ob

def normals(mesh):
    mesh.calc_loop_triangles()
    return [[list(mesh.corner_normals[i].vector) for i in tri.loops] for tri in mesh.loop_triangles]

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='inspect':
    ob=bpy.data.objects[args[1]]
    m=ob.data
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    print('MESH16 '+json.dumps(dict(
        coords=[list(v.co) for v in m.vertices],
        edges=sorted(sorted(e.vertices) for e in m.edges),
        faces=[list(p.vertices) for p in m.polygons],
        material=[p.material_index for p in m.polygons],
        slots=[mat.name for mat in m.materials],
        uv=[list(loop.uv) for loop in m.uv_layers.active.data],
        sharp=sorted(sorted(e.vertices) for e in m.edges if e.use_edge_sharp),
        seams=sorted(sorted(e.vertices) for e in m.edges if e.use_seam),
        smooth=[p.use_smooth for p in m.polygons],
        selected=[p.index for p in m.polygons if p.select],
        normals=normals(m),evaluatedNormals=normals(ev),
        modifiers=[[mod.name,mod.type,mod.count] for mod in ob.modifiers],
        custom=m.has_custom_normals)))
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob=wedge('Shading wedge')
    ob.modifiers.new('Inspection Array','ARRAY').count=2
    wedge('Hidden face',6).data.polygons[1].hide=True
    wedge('Sharp wedge',12)
    custom=wedge('Custom wedge',18)
    custom.data.normals_split_custom_set([(0,0,1)]*len(custom.data.loops))
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    for elem in (*ob.data.vertices,*ob.data.edges,*ob.data.polygons):elem.select=False
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
