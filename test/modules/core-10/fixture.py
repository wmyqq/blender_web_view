import bpy
import json
import sys
from pathlib import Path

LOCAL="Plain local source"
LINKED="Local object with actual linked Mesh"
MESH_OVERRIDE="Local object owning actual Mesh library override"
OBJECT_OVERRIDE="True library Object override"
NAMES=(LOCAL,LINKED,MESH_OVERRIDE,OBJECT_OVERRIDE)

def make(name,mesh):
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def create(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    lib=Path(out).with_name("reference-library.blend").resolve()
    mesh=bpy.data.meshes.new("Native shared source quad")
    mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)])
    mesh.update()
    donor=make("Source library object",mesh)
    bpy.data.libraries.write(str(lib),{donor},path_remap="ABSOLUTE",compress=True)
    bpy.data.objects.remove(donor,do_unlink=True)
    bpy.data.meshes.remove(mesh,do_unlink=True)
    with bpy.data.libraries.load(str(lib),link=True,relative=False) as (available,items):
        items.objects=["Source library object"]
        items.meshes=["Native shared source quad"]
    ref=items.meshes[0]
    with_obj=items.objects[0]
    assert ref.library and with_obj.library
    local=make(LOCAL,ref.copy())
    linked=make(LINKED,ref)
    ovmesh=ref.override_create(remap_local_usages=False)
    assert ovmesh and ovmesh.library is None and ovmesh.override_library
    ov=make(MESH_OVERRIDE,ovmesh)
    assert ov.data.users==1 and ov.is_editable and ov.data.is_editable and ov.override_library is None
    override=with_obj.override_create(remap_local_usages=False)
    override.name=OBJECT_OVERRIDE
    bpy.context.scene.collection.objects.link(override)
    assert override.override_library
    for i,ob in enumerate((local,linked,ov,override)):
        if ob.library is None:
            ob.location.x=i*3
    local.select_set(True)
    bpy.context.view_layer.objects.active=local
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True,relative_remap=False)


def source_info(ob):
    me=ob.data
    return {"objectLibrary":bool(ob.library),"objectOverride":bool(ob.override_library),
            "meshLibrary":bool(me.library),"meshOverride":bool(me.override_library),
            "objectEditable":bool(ob.is_editable),"meshEditable":bool(me.is_editable),
            "meshUsers":me.users,"location":list(ob.location),"counts":[len(me.vertices),len(me.edges),len(me.polygons)],
            "points":[list(v.co) for v in me.vertices],
            "faces":[list(p.vertices) for p in me.polygons]}
args=sys.argv[sys.argv.index("--")+1:]
if args[0]=="create":
    create(args[1])
elif args[0]=="inspect":
    print("CORE_OVERRIDE "+json.dumps({n:source_info(bpy.data.objects[n]) for n in NAMES},separators=(",",":")))
