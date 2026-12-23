"""Trusted synthetic browser acceptance fixture: joined folded faces with protected witness."""
import json
import sys
import bpy
from mathutils import Vector

NAME = 'UI06 Shading Witness'

def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata([(-2,0,0),(2,0,0),(0,2,1),(0,-2,-0.5),(3,0,0.25),(4,0,0.25),(3.5,1,0.25)],
                     [], [(0,1,2),(1,0,3),(4,5,6)])
    mesh.update()
    ob = bpy.data.objects.new(NAME, mesh)
    bpy.context.collection.objects.link(ob)
    ob.location = (1.25,-0.75,0.5)
    for label in ('Face group','Protected witness'):
        mesh.materials.append(bpy.data.materials.new(label))
    mesh.polygons[2].material_index = 1
    mesh.polygons[2].use_smooth = True
    for e in mesh.edges:
        key = tuple(sorted(e.vertices))
        e.use_seam = key in {(0,1),(4,5)}
        e.use_edge_sharp = key == (0,2)
    for label, quantum in (('crease_edge',.125),('bevel_weight_edge',.0625)):
        for i, item in enumerate(mesh.attributes.new(label,'FLOAT','EDGE').data):
            item.value = (i + 1) * quantum
    for i, item in enumerate(mesh.uv_layers.new(name='Witness UV').data):
        item.uv = ((i+1)/16, (i+2)/16)
    for domain in (mesh.vertices,mesh.edges,mesh.polygons):
        for item in domain: item.select = False
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination,compress=True)

def inspect():
    ob=bpy.data.objects[NAME]
    mesh=ob.data
    key=lambda e: sorted(e.vertices)
    return dict(
      version=bpy.app.version_string, build=bpy.app.build_hash.decode(),
      object=ob.name,
      bounds=[list(ob.matrix_world@Vector(p)) for p in ob.bound_box], world=[list(ob.matrix_world@v.co) for v in mesh.vertices],
      vertices=[list(v.co) for v in mesh.vertices], edges=[key(e) for e in mesh.edges], faces=[list(f.vertices) for f in mesh.polygons],
      smooth=[f.use_smooth for f in mesh.polygons],
      sharp=sorted(key(e) for e in mesh.edges if e.use_edge_sharp),
      uv=[list(x.uv) for x in mesh.uv_layers.active.data], material=[f.material_index for f in mesh.polygons],
      slots=[m.name for m in mesh.materials], seam=sorted(key(e) for e in mesh.edges if e.use_seam),
      crease=[x.value for x in mesh.attributes['crease_edge'].data], bevel=[x.value for x in mesh.attributes['bevel_weight_edge'].data],
      customNormals=mesh.has_custom_normals, normal=[list(x.vector) for x in mesh.corner_normals],
      vertexHidden=[v.hide for v in mesh.vertices], edgeHidden=[e.hide for e in mesh.edges], faceHidden=[f.hide for f in mesh.polygons],
      modifiers=[(m.name,m.type) for m in ob.modifiers],
      objectNames=sorted(o.name for o in bpy.context.scene.objects),
    )

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create': create(args[1])
elif args[0]=='inspect': print('UI06_EDGE_NATIVE '+json.dumps(inspect(),allow_nan=False))
else: raise ValueError(args[0])
