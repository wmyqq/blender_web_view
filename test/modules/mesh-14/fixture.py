"""Minimal asymmetric fan and mixed selection guard fixtures."""
import json
import sys
import bpy

COORDS=[(0,0,0),(4,0,0),(4,3,0),(0,3,0),(1.2,1,1.6),(5,1,0)]
FACES=[(0,1,4),(1,2,4),(2,3,4),(3,0,4)]


def make(name, offset=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(x,y+offset,z) for x,y,z in COORDS],[],FACES)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(bpy.data.materials.new("Fan"))
    uv=mesh.uv_layers.new(name="UVMap")
    for i,loop in enumerate(mesh.loops):
        uv.data[i].uv=(i/16,loop.vertex_index/8)
    return ob


args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob=make('Asymmetric fan')
    if len(args)>2:
        h=make('Hidden neighbour',5)
        next(e for e in h.data.edges if set(e.vertices)=={0,4}).hide=True
        m=make('Mirror clipped',10)
        m.modifiers.new("Clipped mirror",'MIRROR').use_clip=True
        make('Mesh symmetry',15).data.use_mirror_x=True
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    mesh=bpy.data.objects['Asymmetric fan'].data
    result=dict(counts=[len(x) for x in (mesh.vertices,mesh.edges,mesh.polygons)],
                positions=[list(v.co) for v in mesh.vertices],
                faces=[list(p.vertices) for p in mesh.polygons],
                attrs=[(l.vertex_index,list(mesh.uv_layers.active.data[i].uv)) for i,l in enumerate(mesh.loops)],
                selected=[v.index for v in mesh.vertices if v.select])
    print('MESH14 '+json.dumps(result))
