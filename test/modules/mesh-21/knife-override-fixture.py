"""Reproduce genuinely linked/override Blender datablocks, not simulated flags."""
import bpy
from pathlib import Path
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
folder=Path(sys.argv[-1]).resolve().parent
library=folder/"knife-native-library.blend"
coords=((0,0,0),(0,1,0),(1,0,0),(1,1,0),(2,0,0),(2,1,0))
faces=((0,2,3,1),(2,4,5,3))
def geometry(name):
    m=bpy.data.meshes.new(name);m.from_pydata(coords,(),faces);m.update();return m
def attach(name,mesh,y):
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location.y=y
    return o

libmesh=geometry("Knife source Mesh")
libmesh_name=libmesh.name
libobject_mesh=geometry("Knife source Object geometry")
libobject=bpy.data.objects.new("Knife source Object",libobject_mesh)
libobject_name=libobject.name
bpy.data.libraries.write(str(library),{libmesh,libobject})
bpy.data.objects.remove(libobject,do_unlink=True)
bpy.data.meshes.remove(libmesh,do_unlink=False)
bpy.data.meshes.remove(libobject_mesh,do_unlink=False)
with bpy.data.libraries.load(str(library),link=True,relative=False) as (src,dst):
    dst.meshes=[libmesh_name];dst.objects=[libobject_name]
linked_mesh,linked_object=dst.meshes[0],dst.objects[0]
mesh_override=linked_mesh.override_create(remap_local_usages=False)
if bpy.app.version==(5,3,1):
    assert mesh_override is None
    bpy.context.collection.objects.link(linked_object)
else:
    override_owner=attach("Knife · 本地对象绑定覆写 Mesh",mesh_override,3)
    assert override_owner.library is None and override_owner.override_library is None
    assert mesh_override.library is None and mesh_override.override_library is not None
    assert mesh_override.is_editable and override_owner.is_editable and mesh_override.users==1
object_override=linked_object.override_create(remap_local_usages=False)
object_override.name="Knife · 覆写 Object"
if bpy.app.version==(5,3,1):
    object_override.data=linked_object.data.copy()
    assert object_override.data.library is None and object_override.data.override_library is None and object_override.data.users==1
bpy.context.collection.objects.link(object_override)
assert object_override.library is None and object_override.override_library is not None
attach("Knife · 本地对象绑定链接 Mesh",linked_mesh,9)
local_chord=attach("Knife · 普通单面",geometry("Knife local chord"),0)
attach("Knife · 普通跨面",geometry("Knife local path"),-3)
bpy.context.view_layer.objects.active=local_chord;local_chord.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
print("KNIFE_OVERRIDE_FIXTURE_REAL_NATIVE",bpy.app.version_string)
