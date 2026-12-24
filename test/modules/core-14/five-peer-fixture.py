"""Test-only independent project eligible for all five native proof paths.

No production imports; no fabricated previews. One direct local collection, no
factory-origin material, no unknown survivor ID refs, bounded original cages.
"""
import bpy
import sys
from pathlib import Path

out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
assert not out.exists()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
collection=bpy.data.collections.new('Collection')
scene.collection.children.link(collection)

def mesh(name,verts,edges=(),faces=()):
    data=bpy.data.meshes.new(name+' Cage')
    data.from_pydata(verts,edges,faces);data.update()
    obj=bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    return obj

wire=mesh('Bare Wires',
    [(-3.,0.,0.),(-1.,0.,0.),(2.,1.,0.),(4.,3.,1.),(10.,0.,0.),(11.,1.,0.),(12.,0.,0.),(18.,3.,2.)],
    [(0,1),(2,3),(4,5),(5,6)])
xy=[(-1.,-.75),(1.,-.75),(1.,.75),(-1.,.75)]
ring=mesh('Ring Peer',[(x,y,z) for z in (-1.,.25,2.) for x,y in xy],(),
    [(0,3,2,1),(8,9,10,11)]+[(k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i) for k in (0,4) for i in range(4)])
ring.location.y=5
donor=mesh('Exclusive Donor',[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],(),[(0,1,2,3)])
donor.location.y=10
mat=bpy.data.materials.new('Five Peer Material')
mat.use_nodes=True
mat.diffuse_color=(.18,.28,.64,1)
mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.21,.35,.72,1)
mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.371
donor.data.materials.append(mat)
assert getattr(mat,'library_weak_reference',None) is None
assert mat.users==1 and not mat.use_fake_user and bpy.data.user_map(subset={mat})[mat]=={donor.data}
ordinary=mesh('Ordinary Delete',[(0,0,0),(1,0,0),(0,1,0)],(),[(0,1,2)])
ordinary.location.y=15
assert len(ordinary.data.materials)==0
for obj in scene.objects:obj.select_set(obj==ring)
bpy.context.view_layer.objects.active=ring
bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
assert bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)=={'FINISHED'}
