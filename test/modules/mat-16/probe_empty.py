"""Independent Blender 4.3.2 empty slot preferences, backing and display witness."""
from pathlib import Path
import sys
import bpy
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE.parents[2]/"test"/"modules"/"mat-10"),
             str(HERE.parent.parent/"mat10-draft"/"native")]
from probe_remove import mat,mesh_obj,raw,bind,topo,add_metadata

def native_add(o):
    with bpy.context.temp_override(object=o,active_object=o):
        assert bpy.ops.object.material_slot_add.poll()
        assert bpy.ops.object.material_slot_add()=={"FINISHED"}

def direct_users(o):
    return tuple((m.name,m.users,o.user_of_id(m)) for m in bpy.data.materials)

def witnesses():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a,b,c=[mat(n) for n in ("Original DATA source","Original OBJECT override","Original empty OBJECT DATA backing")]
    prefs=bpy.context.preferences.edit
    original=prefs.material_link
    try:
        for pref in ("OBDATA","OBJECT"):
            prefs.material_link=pref
            for index,kind in ((None,"No original slot"),(0,"Old active DATA"),(1,"Old active OBJECT"),(2,"Old active empty OBJECT")):
                o=mesh_obj(pref+" "+kind)
                if index is not None:
                    for m in (a,b,c):o.data.materials.append(m)
                    o.material_slots[1].link="OBJECT"
                    o.material_slots[1].material=b
                    o.material_slots[2].link="OBJECT"
                    o.material_slots[2].material=None
                    o.active_material_index=index
                    raw(o,[0,1,2])
                add_metadata(o)
                data=o.data
                before=topo(o),bind(o),tuple(p.material_index for p in data.polygons),direct_users(o)
                n=len(o.material_slots)
                native_add(o)
                assert o.data==data and o.active_material_index==n
                found=o.material_slots[n]
                role=found.link
                expect=("DATA" if pref=="OBDATA" else "OBJECT") if index is None else ("DATA" if index==0 else "OBJECT")
                assert role==expect and found.material is None and data.materials[n] is None
                assert bind(o)[:-1]==before[1] and topo(o)==before[0] and tuple(p.material_index for p in data.polygons)==before[2]
                assert direct_users(o)==before[3]
                assert bind(o)==before[1]+((n,role,None,None),) and direct_users(o)==before[3]
                assert prefs.material_link==pref and o.active_material_index==n
                print(f"MAT16_NATIVE_PROBE pref {pref} active {kind} native added {role}; real empty tail, mesh / MAT users unchanged")
        o=mesh_obj("No original faces and explicit empty FACE INT",0)
        raw(o,[])
        add_metadata(o)
        before=topo(o)
        native_add(o)
        assert topo(o)==before and o.data.attributes.get("material_index") is not None
        print("MAT16_NATIVE_PROBE zero-face native typed empty layer remains exact")
    finally:
        prefs.material_link=original

def render_default_pair(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    # Both panels share identical local original topology, but not the Mesh ID.
    def panel(name,x):
        o=mesh_obj(name,1)
        o.location=(x,0,0)
        return o
    left=panel("No Material slot witness",-2.5)
    middle=panel("Native + Empty first DATA slot",-.5)
    right=panel("Native + Empty first OBJECT slot",1.5)
    prefs=bpy.context.preferences.edit
    orig=prefs.material_link
    try:
        prefs.material_link="OBDATA"
        native_add(middle)
        prefs.material_link="OBJECT"
        native_add(right)
    finally:
        prefs.material_link=orig
    assert len(left.material_slots)==0
    assert bind(middle)==((0,"DATA",None,None),)
    assert bind(right)==((0,"OBJECT",None,None),)
    for panel_object in (left,middle,right):
        assert [p.material_index for p in panel_object.data.polygons]==[0]
        assert panel_object.data.attributes.get("material_index") is None
    cam_data=bpy.data.cameras.new("Native material camera")
    cam=bpy.data.objects.new("Native material camera",cam_data)
    scene.collection.objects.link(cam)
    cam.location=(0,.5,20)
    cam_data.type="ORTHO"
    cam_data.ortho_scale=6
    scene.camera=cam
    scene.render.engine="BLENDER_WORKBENCH"
    scene.render.resolution_x=600
    scene.render.resolution_y=200
    scene.render.resolution_percentage=100
    scene.render.dither_intensity=0
    scene.view_settings.view_transform="Standard"
    scene.display.render_aa="OFF"
    shading=scene.display.shading
    shading.light="FLAT"
    shading.color_type="MATERIAL"
    shading.show_cavity=False
    shading.show_shadows=False
    shading.show_object_outline=False
    scene.render.filepath=str(Path(out).absolute())
    bpy.ops.render.render(write_still=True)
    print("MAT16_NATIVE_PROBE Workbench source no slots vs real empty native DATA vs real empty native OBJECT")

if __name__=="__main__":
    if "--" in sys.argv:
        render_default_pair(sys.argv[-1])
    else:
        witnesses()
