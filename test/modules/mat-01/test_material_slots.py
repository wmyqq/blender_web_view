"""Native Blender 4.3.2 conformance for the MAT-01 original slot metadata."""
from array import array
import json
import math
import os
from pathlib import Path
import sys
import tempfile
import time

import bmesh
import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(HERE), str(ROOT / "server" / "modules" / "mat-01")]
from material_slots import MAX_MATERIAL_SLOTS, material_slot_state


def mesh_object(label, faces=5):
    mesh = bpy.data.meshes.new(label)
    vs = [(3*i+x,y,0) for i in range(faces) for x,y in ((0,0),(1,0),(0,1))]
    mesh.from_pydata(vs, [], [(3*i,3*i+1,3*i+2) for i in range(faces)])
    mesh.update()
    o = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def material(label, rgba, *, nodes=False):
    m = bpy.data.materials.new(label)
    m.diffuse_color = rgba
    m.use_nodes = nodes
    if nodes:
        m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.95,.125,.25,1)
    return m


def fixture():
    o = mesh_object("Material Subject")
    base = material("Basic · 铜色", (.125,.25,.5,.75), nodes=True)
    bright = material("RGB HDR Override", (2,0,1.25,1.3))
    hidden = material("Underlying not effective", (0,.75,.5,1))
    broken = material("Non-finite Display", (float("nan"),.25,.5,.75))
    for m in (base,base,None,hidden,broken):
        o.data.materials.append(m)
    alias = bpy.data.objects.new("Shared mesh Alias", o.data)
    bpy.context.scene.collection.objects.link(alias)
    o.material_slots[1].link = "OBJECT"
    o.material_slots[1].material = bright
    o.material_slots[3].link = "OBJECT"
    o.material_slots[3].material = None
    o.active_material_index = 3
    alias.active_material_index = 1
    for index, p in zip([0,1,2,17,32767],o.data.polygons):
        p.material_index=index
    o.data.polygons[2].select=True
    return o, alias, base, bright, hidden, broken


def sig(object):
    return (
        object.active_material_index,
        tuple((s.slot_index,s.link,s.material.name if s.material else None) for s in object.material_slots),
        tuple(m.name if m else None for m in object.data.materials),
        tuple((p.material_index,p.hide,p.select) for p in object.data.polygons),
        tuple((v.hide,v.select) for v in object.data.vertices),
    )


def color_sig(materials):
    return tuple((m.name,m.use_nodes,m.users,array("f",m.diffuse_color).tobytes()) for m in materials)


def encoded(info):
    return json.dumps(info, ensure_ascii=False, allow_nan=False)


def scope_test():
    o, alias, base, bright, hidden, broken = fixture()
    o.hide_set(True)
    alias.select_set(True)
    bpy.context.view_layer.objects.active = alias
    assert not o.visible_get()
    before = sig(o), sig(alias), color_sig((base,bright,hidden,broken)), o.data.users
    assert o.active_material is None and alias.active_material == base
    shared = material_slot_state(alias)
    original = material_slot_state(o)
    assert original["block"] is None and shared["block"] is None
    assert original["activeIndex"] == 3 and shared["activeIndex"] == 1
    assert len(original["slots"]) == 5
    base_info = {"name":base.name,"diffuseColor":[.125,.25,.5,.75],"useNodes":True,"origin":"LOCAL"}
    assert original["slots"] == [
        {"index":0,"link":"DATA","material":base_info,"dataMaterialName":base.name},
        {"index":1,"link":"OBJECT","material":{"name":bright.name,"diffuseColor":list(bright.diffuse_color),
            "useNodes":False,"origin":"LOCAL"},"dataMaterialName":base.name},
        {"index":2,"link":"DATA","material":None,"dataMaterialName":None},
        {"index":3,"link":"OBJECT","material":None,"dataMaterialName":hidden.name},
        {"index":4,"link":"DATA","material":{"name":broken.name,"diffuseColor":None,
            "useNodes":False,"origin":"LOCAL"},"dataMaterialName":broken.name},
    ]
    assert shared["slots"][1]["material"] == base_info
    assert shared["slots"][3]["material"]["name"] == hidden.name
    assert original["slots"][0]["material"]["diffuseColor"] != list(
        base.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value)
    assert original["slots"][1]["material"]["diffuseColor"][0] == 2
    assert original["slots"][1]["material"]["diffuseColor"][3] > 1
    assert "NaN" not in encoded(original)
    assert "face" not in " ".join(original)
    assert before == (sig(o), sig(alias), color_sig((base,bright,hidden,broken)), o.data.users)
    assert bpy.context.view_layer.objects.active == alias and alias.select_get() and o.hide_get()
    empty = mesh_object("Empty Slots but Raw Index",1)
    empty.data.polygons[0].material_index = 4
    assert empty.active_material_index==0
    assert material_slot_state(empty)=={"slots":[],"activeIndex":None,"block":None}
    assert empty.data.polygons[0].material_index == 4
    assert material_slot_state(None)["block"]
    read_eval=alias.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert read_eval.is_evaluated and material_slot_state(read_eval)["block"]

    # Original edit-mode view can read the object-side slot table; the read
    # must not change mode/selection or update original mesh face material.
    original_hidden=o.hide_get()
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        bm=bmesh.from_edit_mesh(alias.data)
        pin=tuple((f.select,f.material_index) for f in bm.faces)
        assert material_slot_state(alias)==shared
        assert alias.mode=="EDIT"
        assert tuple((f.select,f.material_index) for f in bm.faces)==pin
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}
    assert o.hide_get()==original_hidden


def linked_test():
    with tempfile.TemporaryDirectory(prefix="mat01-linked-") as temp:
        filenames=[str(Path(temp)/f"source{i}.blend") for i in range(2)]
        identical=" Same Material · 链接 "
        for i,path in enumerate(filenames):
            provider=mesh_object(f"Provider{i}",1)
            m=material(identical,(i*.25,.5,.75,1),nodes=True)
            assert m.name==identical
            provider.data.materials.append(m)
            bpy.data.libraries.write(path,{provider})
            objmesh=provider.data
            bpy.data.objects.remove(provider,do_unlink=True)
            bpy.data.meshes.remove(objmesh)
            bpy.data.materials.remove(m)
        linked_objs=[]
        linked_materials=[]
        for i,path in enumerate(filenames):
            with bpy.data.libraries.load(path,link=True) as (f,t):
                assert f"Provider{i}" in f.objects
                t.objects=[f"Provider{i}"]
            provider=t.objects[0]
            bpy.context.scene.collection.objects.link(provider)
            m=provider.data.materials[0]
            assert provider.library is not None and not provider.is_editable and m.library is not None
            st=material_slot_state(provider)
            assert st["block"] is None and st["activeIndex"]==0
            assert st["slots"][0]["material"]=={
                "name":identical,"diffuseColor":[i*.25,.5,.75,1],"useNodes":True,"origin":"LINKED"
            }
            assert temp not in encoded(st)
            linked_objs.append(provider)
            linked_materials.append(m)
        a,b=linked_materials
        assert a!=b and a.name==b.name and a.library!=b.library
        local=mesh_object("All origins",1)
        local.data.materials.append(a)
        local.data.materials.append(b)
        m_override=a.override_create(remap_local_usages=False)
        assert m_override is not None and m_override.override_library is not None and m_override.library is None
        local.data.materials.append(m_override)
        stable = sig(local), *(sig(o) for o in linked_objs), color_sig((*linked_materials,m_override))
        st=material_slot_state(local)
        assert [s["material"]["origin"] for s in st["slots"]]==["LINKED","LINKED","OVERRIDE"]
        assert [s["material"]["name"] for s in st["slots"]]==[identical]*3
        assert st["slots"][0]["material"]["diffuseColor"]!=st["slots"][1]["material"]["diffuseColor"]
        assert all(s["dataMaterialName"]==identical for s in st["slots"])
        assert temp not in encoded(st)
        assert stable == (sig(local), *(sig(o) for o in linked_objs), color_sig((*linked_materials,m_override)))


def limits_test():
    o=mesh_object("Capacity",1)
    mat=material("Repeated 128 native slots",(.25,.5,.75,1))
    for _ in range(MAX_MATERIAL_SLOTS):
        o.data.materials.append(mat)
    o.active_material_index=127
    o.data.polygons[0].material_index=32123
    t=time.perf_counter()
    info=material_slot_state(o)
    elapsed=time.perf_counter()-t
    assert info["block"] is None and info["activeIndex"]==127
    assert [s["index"] for s in info["slots"]]==list(range(128))
    assert all(s["material"]["name"]==mat.name for s in info["slots"])
    print(f"128 original slots metadata {elapsed*1000:.3f} ms")
    o.data.materials.append(mat)
    info=material_slot_state(o)
    assert info["slots"]==[] and info["activeIndex"] is None and "超过 128" in info["block"]
    assert len(o.data.materials)==len(o.material_slots)==129
    assert o.active_material_index==127 and o.data.polygons[0].material_index==32123


def archive_test():
    obj, alias, base, bright, hidden, broken=fixture()
    key_obj,key_alias,key_broken=obj.name,alias.name,broken.name
    expected=material_slot_state(obj),material_slot_state(alias)
    # Some malformed authored face indices may be normalized by Blender on
    # archive load, not by this metadata query; compare within reopened state.
    with tempfile.TemporaryDirectory(prefix="mat01-source-") as temp:
        path=Path(temp)/"material-witness.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(path),copy=True)
        original=path.read_bytes()
        bpy.ops.wm.open_mainfile(filepath=str(path))
        o=bpy.data.objects[key_obj]
        a=bpy.data.objects[key_alias]
        before=sig(o),sig(a),color_sig(tuple(m for m in bpy.data.materials if m.users>0))
        assert o.data == a.data
        assert (material_slot_state(o),material_slot_state(a))==expected
        assert before==(sig(o),sig(a),color_sig(tuple(m for m in bpy.data.materials if m.users>0)))
        assert original==path.read_bytes()
        assert math.isnan(bpy.data.materials[key_broken].diffuse_color[0])


if __name__ == "__main__":
    case=os.environ["MAT_SLOT_TEST"]
    {"scope":scope_test,"linked":linked_test,"limits":limits_test,"archive":archive_test}[case]()
    print("MAT01_NATIVE PASS",case)
