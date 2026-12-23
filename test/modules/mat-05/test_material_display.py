"""Native Blender 4.3.2 readback and isolation for original Solid Material RGB."""
from pathlib import Path
from types import SimpleNamespace as NS
import json
import os
import sys
import tempfile
import time

import bpy

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / "server" / "modules" / "mat-05")]
from material_display import DEFAULT_EMPTY_RGB, original_material_colors

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgba):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgba
    return m

def mesh_faces(name, count=7):
    m = bpy.data.meshes.new(name)
    m.from_pydata([(0,0,0),(1,0,0),(0,1,0)], [], [(0,1,2)]*count)
    m.update()
    return m

def obj(name, mesh):
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def native_indices(mesh):
    return [p.material_index for p in mesh.polygons]

def resolved_rgb(payload):
    assert payload["block"] is None, payload
    return [None if i==-1 else tuple(payload["palette"][i]) for i in payload["faceColor"]]

def rgb(m):
    return tuple(m.diffuse_color)[:3]

def snapshot(o):
    mesh=o.data
    return (o.mode, o.active_material_index, o.select_get(),
            tuple((s.slot_index,s.link,s.material.name if s.material else None) for s in o.material_slots),
            tuple((a.name,a.domain,a.data_type) for a in mesh.attributes),
            native_indices(mesh), tuple(p.hide for p in mesh.polygons),
            tuple((l.name,l.active,l.active_render,l.active_clone) for l in mesh.uv_layers))

def material_cases():
    reset()
    m = mesh_faces("Original shared faces")
    red, green, blue, cyan, yellow = [
        mat(n,c) for n,c in [
            ("Color with a different shader",(.625,.03,.02,1)),
            ("Green",(.025,.60,.06,1)),
            ("Blue",(.015,.06,.50,1)),
            ("Cyan HDR",(.02,1.7,.6,1)),
            ("Yellow semi",(.67,.57,.035,.4)),
        ]
    ]
    red.use_nodes = True
    red.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0,1,0,1)
    for material in (red,green,None,blue,cyan):
        m.materials.append(material)
    raw = [0,1,2,3,4,-3,40000]
    m.attributes.new("material_index","INT","FACE").data.foreach_set("value",raw)
    uv = m.uv_layers.new(name="Active UV untouched")
    uv.pin[0].value = True
    m.polygons[2].hide = True
    a = obj("A explicit yellow and blank OBJECT", m)
    b = obj("B exact same Mesh", m)
    a.material_slots[1].link = "OBJECT"
    a.material_slots[1].material = yellow
    a.material_slots[3].link = "OBJECT"
    a.material_slots[3].material = None
    a.active_material_index=3
    b.active_material_index=4
    a.select_set(True)
    bpy.context.view_layer.objects.active = a
    assert a.material_slots[3].material is None
    assert b.material_slots[3].material is blue
    before = snapshot(a),snapshot(b),list(uv.pin),bpy.context.view_layer.objects.active
    pa,pb = original_material_colors(a),original_material_colors(b)
    assert resolved_rgb(pa)==[rgb(red),rgb(yellow),DEFAULT_EMPTY_RGB,rgb(blue),rgb(cyan),rgb(red),rgb(cyan)]
    assert resolved_rgb(pb)==[rgb(red),rgb(green),DEFAULT_EMPTY_RGB,rgb(blue),rgb(cyan),rgb(red),rgb(cyan)]
    assert before[:2] == (snapshot(a),snapshot(b))
    assert uv.pin[0].value and bpy.context.view_layer.objects.active is before[3]
    assert m.polygons[2].hide and native_indices(m)==raw and a.material_slots[3].material is None
    assert pa["palette"] != pb["palette"] and len(pa["palette"])==5
    assert pa["faceColor"][2] == pb["faceColor"][2] # preserve hidden FID alignment
    json.dumps(pa,allow_nan=False)
    json.dumps(pb,allow_nan=False)

def missing_and_limits():
    reset()
    m = mesh_faces("Original faces lack material index")
    ob = obj("Original cage",m)
    assert m.attributes.get("material_index") is None
    assert resolved_rgb(original_material_colors(ob)) == [DEFAULT_EMPTY_RGB]*7
    red=mat("Red",(.625,.035,.024,1))
    m.materials.append(red)
    assert resolved_rgb(original_material_colors(ob)) == [rgb(red)]*7
    m.materials.append(None)
    m.materials.append(red)
    p=original_material_colors(ob)
    assert resolved_rgb(p) == [rgb(red)]*7 and len(p["palette"])==2
    assert m.attributes.get("material_index") is None
    assert original_material_colors(ob,face_limit=6)["block"]
    assert not original_material_colors(ob,face_limit=7)["block"]
    nan=mat("Non finite direct RGB",(float("nan"),.1,.3,1))
    m.materials[0]=nan
    p=original_material_colors(ob)
    assert p["faceColor"]==[-1]*7
    json.dumps(p,allow_nan=False)
    for _ in range(128-len(m.materials)):
        m.materials.append(None)
    assert not original_material_colors(ob)["block"]
    m.materials.append(None)
    assert original_material_colors(ob)=={"palette":[],"faceColor":[],"block":"原始材质槽超过 128 个显示色读取上限"}

    class Trap:
        def __init__(self,n):
            self.n=n
        def __len__(self):
            return self.n
        def __getitem__(self, i):
            raise AssertionError("slot getter called before same-count guard")
    fake=NS(type="MESH",mode="OBJECT",is_evaluated=False,material_slots=Trap(3),
            data=NS(is_evaluated=False,is_editmode=False,materials=Trap(2),polygons=[1]))
    assert "数量不一致" in original_material_colors(fake)["block"]

    m2=mesh_faces("Maximum faces",30000)
    ob2=obj("30000 face original cage",m2)
    m2.materials.append(red)
    m2.materials.append(None)
    attr=m2.attributes.new("material_index","INT","FACE")
    attr.data.foreach_set("value",[0,1]*15000)
    ticks=[]
    for _ in range(8):
        stamp=time.perf_counter()
        q=original_material_colors(ob2)
        ticks.append((time.perf_counter()-stamp)*1000)
    assert q["faceColor"] == [0,1]*15000
    print("MAT05 30000 face CPU header/palette/index ms", ticks)

def original_vs_eval():
    reset()
    m=mesh_faces("Original cube-like sample",1)
    o=obj("Solidify Original",m)
    m.materials.append(mat("Skin",(.2,.5,.6,1)))
    m.materials.append(mat("Shell",(.65,.25,.15,1)))
    mod=o.modifiers.new("Creates new material-indexed faces","SOLIDIFY")
    mod.thickness=.25
    mod.material_offset=1
    bpy.context.view_layer.update()
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert len(m.polygons)==1 < len(ev.data.polygons)
    assert set(native_indices(ev.data))=={0,1}
    assert original_material_colors(ev)["block"]
    assert original_material_colors(o,preview=True)["block"]
    assert len(original_material_colors(o)["faceColor"])==1
    alias=obj("Alias to edited original",m)
    for other in bpy.context.selected_objects:
        other.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        assert alias.mode=="OBJECT" and alias.data.is_editmode
        assert original_material_colors(o)["block"]
        assert original_material_colors(alias)["block"]
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")

def linked_cases():
    reset()
    with tempfile.TemporaryDirectory(prefix="mat05-linked-") as d:
        source=Path(d)/"library.blend"
        mesh=mesh_faces("Linked Data",2)
        provider=obj("True Linked Object",mesh)
        material=mat("Linked RGB",(.12,.44,.65,1))
        mesh.materials.append(material)
        mesh.materials.append(None)
        mesh.attributes.new("material_index","INT","FACE").data.foreach_set("value",[0,1])
        bpy.data.libraries.write(str(source),{provider})
        before=source.read_bytes()
        bpy.data.objects.remove(provider,do_unlink=True)
        bpy.data.meshes.remove(mesh)
        with bpy.data.libraries.load(str(source),link=True) as (f,t):
            t.objects=["True Linked Object"]
        linked=t.objects[0]
        bpy.context.scene.collection.objects.link(linked)
        assert linked.library and linked.data.library and linked.data.materials[0].library
        local=obj("Local with linked data",linked.data)
        override=mat("Original local override",(.71,.15,.22,1))
        local.material_slots[0].link="OBJECT"
        local.material_slots[0].material=override
        assert resolved_rgb(original_material_colors(linked))==[rgb(linked.data.materials[0]),DEFAULT_EMPTY_RGB]
        assert resolved_rgb(original_material_colors(local))==[rgb(override),DEFAULT_EMPTY_RGB]
        assert before==source.read_bytes()
        assert native_indices(linked.data)==[0,1]
        assert linked.material_slots[0].link=="DATA"

if __name__=="__main__":
    name=os.environ["MAT05_CASE"]
    {"colors":material_cases,"limits":missing_and_limits,"eval":original_vs_eval,"linked":linked_cases}[name]()
    print("MAT05_NATIVE_PASS",name)
