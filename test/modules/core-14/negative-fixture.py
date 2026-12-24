"""Native negative material policies; no production imports."""
import bpy
import sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
assert not out.exists()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
c=bpy.data.collections.new('Collection');scene.collection.children.link(c)

def make(name,mat=None):
    mesh=bpy.data.meshes.new(name+'Cage')
    mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)]);mesh.update()
    obj=bpy.data.objects.new(name,mesh);c.objects.link(obj)
    if mat is None:
        mat=bpy.data.materials.new(name+'Mat');mat.use_nodes=True
    mesh.materials.append(mat)
    return obj,mat

shared,sm=make('Shared');make('Carrier',sm)
fake,fm=make('FakeUser');fm.use_fake_user=True
multiple,mm=make('SecondSlot');multiple.data.materials.append(mm)
override,om=make('ObjectLink');override.material_slots[0].link='OBJECT';override.material_slots[0].material=om
group,gm=make('Group');gm.node_tree.nodes.new('ShaderNodeGroup').node_tree=bpy.data.node_groups.new('External','ShaderNodeTree')
image,im=make('Image');im.node_tree.nodes.new('ShaderNodeTexImage').image=bpy.data.images.new('ExternalImage',2,2)
custom,cm=make('CustomID');cm['custom']=3
asset,am=make('Asset');am.asset_mark()
animated,nm=make('Animated');nm.keyframe_insert(data_path='diffuse_color',frame=1)
linked,lm=make('LinkedMesh')
copy=linked.copy();copy.name='LinkedCopy';c.objects.link(copy)
empty,em=make('EmptySlot');empty.data.materials[0]=None
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
assert bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)=={'FINISHED'}
