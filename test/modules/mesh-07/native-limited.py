import bmesh
import bpy
from pathlib import Path
import sys
import math

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/mesh-07"))
from limited_dissolve import dissolve_faces

def make(material=False):
    bm=bmesh.new()
    vs=[bm.verts.new((x,y,z)) for x,z in ((0,0),(1,0),(2,0),(3,1)) for y in (0,1)]
    for i in range(3):
        f=bm.faces.new([vs[2*i],vs[2*i+2],vs[2*i+3],vs[2*i+1]])
        f.material_index=int(material and i==1)
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.index_update()
        seq.ensure_lookup_table()
    bm.normal_update()
    return bm

def counts(bm):
    return len(bm.verts),len(bm.edges),len(bm.faces)

if '--' in sys.argv:
    path=sys.argv[sys.argv.index('--')+1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh=bpy.data.meshes.new('Fold Strip')
    bm=make()
    if 'material' in sys.argv[sys.argv.index('--')+2:]:
        for name in ('Copper','Steel'):
            mesh.materials.append(bpy.data.materials.new(name))
        for f in bm.faces:
            f.material_index=int(f.index>0)
    bm.to_mesh(mesh)
    bm.free()
    ob=bpy.data.objects.new('Fold Strip',mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=path)
else:
    for angle,expected in [(5,(6,7,2)),(60,(4,4,1))]:
        bm=make()
        native=bm.copy()
        bmesh.ops.dissolve_limit(native,angle_limit=math.radians(angle),use_dissolve_boundaries=False,
            verts=list(native.verts),edges=list(native.edges),delimit={'NORMAL','MATERIAL','SEAM','SHARP','UV'})
        dissolve_faces(bm,list(bm.faces),angle)
        assert counts(bm)==counts(native)==expected, (angle,counts(bm),counts(native))
        def geometry(mesh):
            return sorted(tuple(sorted(tuple(v.co) for v in face.verts)) for face in mesh.faces)
        assert geometry(bm)==geometry(native)
        bm.free()
        native.free()
    for material,mode in [(True,'protected'),(False,'fold'),(False,'bad-angle')]:
        bm=make(material)
        try:
            dissolve_faces(bm,list(bm.faces)[1:] if mode=='fold' else list(bm.faces),181 if mode=='bad-angle' else 60 if material else 5)
        except ValueError:
            assert counts(bm)==(8,10,3)
        else:
            raise AssertionError(mode)
        bm.free()
    bm=make()
    third=list(bm.faces)[2]
    before=tuple(tuple(v.co) for v in third.verts)
    dissolve_faces(bm,list(bm.faces)[:2],60)
    assert third.is_valid and tuple(tuple(v.co) for v in third.verts)==before
    bm.free()
    for mode in ('seam','sharp','uv'):
        bm=make()
        left,right=list(bm.faces)[:2]
        inner=next(e for e in left.edges if right in e.link_faces)
        if mode=='seam':
            inner.seam=True
        elif mode=='sharp':
            inner.smooth=False
        else:
            uv=bm.loops.layers.uv.new()
            for f in (left,right):
                for loop in f.loops:
                    x,y,_=loop.vert.co
                    loop[uv].uv=(x+int(f==right)*2,y)
        try:
            dissolve_faces(bm,[left,right],5)
        except ValueError:
            assert counts(bm)==(8,10,3) and inner.is_valid
        else:
            raise AssertionError(mode)
        bm.free()
    print('MESH-07 native checks: 9 passed')
