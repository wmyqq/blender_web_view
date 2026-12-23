"""Independent Blender 4.3.2 native material-slot move witness."""
from pathlib import Path
import sys
import tempfile

import bpy
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE.parents[2]/"test"/"modules"/"mat-10"),
               str(HERE.parent.parent/"mat10-draft"/"native")]
from probe_remove import mat,mesh_obj,raw,bind,topo,add_metadata

def native_move(o, direction):
    with bpy.context.temp_override(object=o,active_object=o):
        assert bpy.ops.object.material_slot_move.poll()
        return bpy.ops.object.material_slot_move(direction=direction)

def names_active(o):
    f=o.data.attributes.active
    return (f.name if f else None,o.data.attributes.active_index)

def original_face_occupants(o):
    return tuple(o.material_slots[p.material_index].material for p in o.data.polygons)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a,b,c,d=[mat(n) for n in ("Native red","Native blue","Native sand","Native blue override")]
    o=mesh_obj("Mixed Native Swap")
    for m in (a,b,b,c):
        o.data.materials.append(m)
    o.material_slots[1].link="OBJECT"
    o.material_slots[1].material=d
    o.material_slots[3].link="OBJECT"
    o.material_slots[3].material=None
    raw(o,[1,2,3])
    add_metadata(o)
    initial=topo(o),bind(o),original_face_occupants(o),{v:v.users for v in bpy.data.materials}
    o.active_material_index=2
    assert native_move(o,"UP")=={"FINISHED"}
    assert [p.material_index for p in o.data.polygons]==[2,1,3] and o.active_material_index==1
    assert bind(o)==((0,"DATA",a.name,a.name),(1,"DATA",b.name,b.name),
                     (2,"OBJECT",b.name,d.name),(3,"OBJECT",c.name,None))
    assert topo(o)==initial[0] and original_face_occupants(o)==initial[2]
    assert {v:v.users for v in bpy.data.materials}==initial[3]
    assert native_move(o,"DOWN")=={"FINISHED"}
    assert o.active_material_index==2 and [p.material_index for p in o.data.polygons]==[1,2,3]
    assert topo(o)==initial[0] and bind(o)==initial[1]
    o.active_material_index=0
    assert native_move(o,"UP")=={"CANCELLED"}
    o.active_material_index=3
    assert native_move(o,"DOWN")=={"CANCELLED"}
    print("MAT14_NATIVE_PROBE original raw [1,2,3]↔[2,1,3], visible binding/order/focus/users kept with native mixed role swaps")
    for n,active,expected,faces in (
       ("Original implicit zero moves with slot0",0,[1,1,1],3),
       ("Original implicit zero unaffected by swap of 1 and 2",1,[0,0,0],3),
       ("No original faces still builds FACE INT shape",0,[],0),
    ):
        o=mesh_obj(n,faces)
        for m in (a,b,c):o.data.materials.append(m)
        add_metadata(o)
        m=o.data
        uv=m.uv_layers.new(name="Actual focused UV identity")
        m.attributes.active=m.attributes.get(uv.name)
        assert not m.attributes.get("material_index")
        before=topo(o)
        saved_focus=names_active(o)
        o.active_material_index=active
        assert native_move(o,"DOWN")=={"FINISHED"}
        print("MAT14_NATIVE_PROBE implicit",n,"active attr before/after",saved_focus,names_active(o),
              "material_index",[(p.index,p.material_index) for p in m.polygons])
        assert m.attributes.get("material_index") and [p.material_index for p in m.polygons]==expected
        assert tuple(row for row in topo(o)[-2] if row[0]!="material_index")==before[-2]
        m.attributes.active=m.attributes.get(saved_focus[0])
        assert names_active(o)[0]==saved_focus[0]
        assert topo(o)[:-2]==before[:-2]
        print("MAT14_NATIVE_PROBE generic identity re-established via exact original name, no other values touched")
    o=mesh_obj("Absent material index and no generic active",3)
    for m in (a,b,c):o.data.materials.append(m)
    o.data.attributes.active=None
    old_focus=names_active(o)
    assert old_focus[0] is None
    o.active_material_index=0
    assert native_move(o,"DOWN")=={"FINISHED"}
    print("MAT14_NATIVE_PROBE no generic active before/after",old_focus,names_active(o))
    o.data.attributes.active=None
    assert names_active(o)[0] is None
    print("MAT14_NATIVE_PROBE setting absent focus back to None preserved identity",names_active(o))
    # None focus may be normalized on re-opening a native archive; compare how
    # it behaves in a pre-move and post-move witness, rather than guess.
    tmp_obj=mesh_obj("Original focus none saved witness",3)
    for m in (a,b,c):tmp_obj.data.materials.append(m)
    tmp_obj.data.attributes.active=None
    with tempfile.TemporaryDirectory(prefix="mat14-probe-") as d:
        path=Path(d)/"verify.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(path),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(path))
        loaded=bpy.data.objects["Absent material index and no generic active"]
        witness=bpy.data.objects["Original focus none saved witness"]
        assert names_active(loaded)[0] is None and names_active(witness)[0] is None
        assert [p.material_index for p in loaded.data.polygons]==[1,1,1]
        print("MAT14_NATIVE_PROBE native reopen both before-like/after focus None, mapped raw maintained")

if __name__=="__main__":main()
