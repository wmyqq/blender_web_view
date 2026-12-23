"""Native 4.3.2 FACE pick oracle and read-only MAT-08 boundary tests."""
from pathlib import Path
from types import SimpleNamespace as NS
import os
import sys
import tempfile
import time

import bmesh
import bpy

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parents[2]/"server"/"modules"/"mat-08")]
from material_slot_faces import material_slot_face_ids as query, material_slot_faces_block as block, _hidden_block

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mesh_object(name,n):
    mesh=bpy.data.meshes.new(name+" Data")
    verts,polys=[],[]
    for i in range(n):
        x=i*2
        j=len(verts)
        verts.extend(((x,0,0),(x+1,0,0),(x+1,1,0),(x,1,0)))
        polys.append(tuple(range(j,j+4)))
    mesh.from_pydata(verts,[],polys)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def write_raw(mesh, raw):
    attr=mesh.attributes.get("material_index") or mesh.attributes.new("material_index","INT","FACE")
    attr.data.foreach_set("value",raw)

def fixture(name="Material slot face fixture", raw=None):
    raw=[0,1,2,3,1,2,3,0,1,3] if raw is None else raw
    o=mesh_object(name,len(raw))
    tint=bpy.data.materials.new(name+" Shared Color")
    underlying=bpy.data.materials.new(name+" Underlying DATA")
    for m in (tint,tint,None,underlying):
        o.data.materials.append(m)
    o.material_slots[3].link="OBJECT"
    o.material_slots[3].material=None
    assert o.material_slots[0].material==o.material_slots[1].material
    assert o.material_slots[2].material is None and o.material_slots[3].material is None
    assert o.data.materials[3] == underlying
    write_raw(o.data, raw)
    return o

def reject(o,i,reason=None,**kw):
    try:
        query(o,i,**kw)
    except ValueError as e:
        if reason:
            assert reason in str(e), (reason,str(e))
        return
    raise AssertionError(("Unexpected valid read", i, reason))

def native_edit(o, index, hidden=(), preselected=()):
    for other in bpy.context.selected_objects:
        other.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    o.active_material_index=index
    bpy.context.tool_settings.mesh_select_mode=(False,False,True)
    assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
    bm=bmesh.from_edit_mesh(o.data)
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        f.select_set(False)
    for i in hidden:
        bm.faces[i].hide_set(True)
    for i in preselected:
        bm.faces[i].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(o.data,loop_triangles=False,destructive=False)
    return bm

def signature(o):
    m=o.data
    return (o.active_material_index,o.mode,o.select_get(),
            tuple((p.material_index,p.hide,p.select,tuple(p.vertices)) for p in m.polygons),
            tuple((l.name,l.active,l.active_render,l.active_clone) for l in m.uv_layers),
            tuple((a.name,a.data_type,a.domain) for a in m.attributes),
            tuple((s.link,s.material.name if s.material is not None else None) for s in o.material_slots))

def oracle():
    reset()
    start=(0,5,7)
    expected_by_i={0:[0,7],1:[1,8],2:[2,5],3:[3,6,9]}
    for i,expected in expected_by_i.items():
        o=fixture("Case "+str(i))
        o.active_material_index=i
        o.data.polygons[4].hide=True
        for j in start:
            o.data.polygons[j].select=True
        pre=signature(o)
        assert query(o,i)=={"index":i,"faceCount":10,"ids":expected}
        assert signature(o)==pre
        bm=native_edit(o,i,(4,),start)
        try:
            assert bpy.ops.object.material_slot_select()=={"FINISHED"}
            selected=[f.index for f in bm.faces if f.select]
            assert selected==sorted(set(start)|set(expected)),(i,selected,start,expected)
            assert not bm.faces[4].select
            assert bpy.ops.object.material_slot_deselect()=={"FINISHED"}
            selected=[f.index for f in bm.faces if f.select]
            assert selected==sorted(set(start)-set(expected)),(i,selected,start,expected)
        finally:
            bpy.ops.object.mode_set(mode="OBJECT")
    print("MAT08_ORACLE exact indices, duplicate Material, both empty slots, union and difference")

def raw_visibility():
    reset()
    raw=[0,1,2,3,65536,65537,-65535,2147483647,-7,40000,1,1,1]
    o=fixture(raw=raw)
    m=o.data
    uv=m.uv_layers.new(name="Original read-only UV")
    uv.pin[0].value=True
    o.active_material_index=1
    m.polygons[10].hide=True
    m.vertices[m.polygons[11].vertices[0]].hide=True
    m.edges[m.loops[m.polygons[12].loop_start].edge_index].hide=True
    m.polygons[0].hide=True  # Non-matching hidden face cannot suppress valid #1.
    for j in (2,3,7):
        m.polygons[j].select=True
    pre=signature(o)
    assert list(p.material_index for p in m.polygons)==raw
    assert not m.polygons[11].hide and not m.polygons[12].hide
    assert query(o,1)=={"index":1,"faceCount":13,"ids":[1]}
    assert signature(o)==pre and uv.pin[0].value
    assert m.vertices[m.polygons[11].vertices[0]].hide
    assert m.edges[m.loops[m.polygons[12].loop_start].edge_index].hide
    for value in (True,False,"1",1.0,-1,None):
        reject(o,value,"非负整数")
    for value in (0,2,3,128,2147483647):
        reject(o,value,"已变化")
    reject(o,1,"预览",preview=True)
    # Workbench conversion BMesh short-width does not justify a false match.
    native_probe=fixture("Unrelated short-width oracle",raw)
    bm=native_edit(native_probe,1)
    try:
        assert bm.faces[5].material_index==1 and bm.faces[6].material_index==1
        assert bpy.ops.object.material_slot_select()=={"FINISHED"}
        assert 5 in [f.index for f in bm.faces if f.select]
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    # Existing files could carry corrupted/wrong-domain hidden layers. The
    # native RNA mesh access would not safely interpret them. Test schema
    # directly with a tripwire requiring no data iteration or element reads.
    class Shape:
        def __init__(self,n): self.n=n
        def __len__(self): return self.n
        def __iter__(self): raise AssertionError("snapshot block scanned values")
    fake=NS(vertices=Shape(9),edges=Shape(6),polygons=Shape(3),attributes={})
    for name,dom,n in ((".hide_vert","POINT",9),(".hide_edge","EDGE",6),(".hide_poly","FACE",3)):
        for atr in (NS(domain=dom,data_type="INT",data=Shape(n)),NS(domain="CORNER",data_type="BOOLEAN",data=Shape(n)),
                    NS(domain=dom,data_type="BOOLEAN",data=Shape(n+1))):
            assert "隐藏属性" in _hidden_block(NS(**{**vars(fake),"attributes":{name:atr}}))
        assert _hidden_block(NS(**{**vars(fake),"attributes":{name:NS(domain=dom,data_type="BOOLEAN",data=Shape(n))}})) is None
    print("MAT08_ORACLE product excludes malformed raw-index native aliases and related-hidden data")

def bounds():
    reset()
    o=mesh_object("No material_index",4)
    no_mod_original=tuple(a.name for a in o.data.attributes)
    reject(o,0,"没有已有")
    o.data.materials.append(None)
    o.data.materials.append(None)
    assert query(o,0)=={"index":0,"faceCount":4,"ids":[0,1,2,3]}
    o.active_material_index=1
    assert query(o,1)=={"index":1,"faceCount":4,"ids":[]}
    assert not o.data.attributes.get("material_index")
    assert set(no_mod_original).issubset({a.name for a in o.data.attributes})
    assert bpy.context.view_layer.objects.active is None
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    bm=native_edit(o,1)
    try:
        assert bpy.ops.object.material_slot_select()=={"CANCELLED"}
        assert not any(f.select for f in bm.faces)
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    o.data.materials.clear()
    bpy.context.window.scene.tool_settings.mesh_select_mode=(False,False,True)
    bm=native_edit(o,0)
    try:
        assert bpy.ops.object.material_slot_select()=={"CANCELLED"}
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    empty=mesh_object("No faces but valid slot",0)
    empty.data.materials.append(None)
    assert query(empty,0)=={"index":0,"faceCount":0,"ids":[]}
    for _ in range(127):
        empty.data.materials.append(None)
    empty.active_material_index=127
    assert query(empty,127)=={"index":127,"faceCount":0,"ids":[]}
    empty.data.materials.append(None)
    reject(empty,127,"超过 128")
    reject(o,0,"超过",limit=1)
    # Use shared vertices but still a genuine 30k-face native Mesh. No browser/
    # RPC or JSON serialization times in this micro-benchmark.
    big=mesh_object("Bounded 30000 polygon",0)
    big.data.from_pydata([(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)]*30000)
    big.data.materials.append(None)
    big.data.materials.append(None)
    write_raw(big.data,[0,1]*15000)
    big.active_material_index=1
    times=[]
    for _ in range(7):
        stamp=time.perf_counter()
        result=query(big,1)
        times.append((time.perf_counter()-stamp)*1000)
    assert result["ids"]==list(range(1,30000,2))
    print("MAT08 30000 original FACE ids native scalar CPU ms",times)

def scope():
    reset()
    a=fixture("Original local object")
    m=a.data
    a.active_material_index=1
    assert block(a) is None
    a.hide_select=True
    reject(a,1,"隐藏或不可选")
    a.hide_select=False
    a.hide_set(True)
    reject(a,1,"隐藏或不可选")
    a.hide_set(False)
    collection=bpy.data.collections.new("Collection hide selection")
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(a)
    bpy.context.scene.collection.objects.unlink(a)
    collection.hide_select=True
    bpy.context.view_layer.update()
    reject(a,1,"隐藏或不可选")
    collection.hide_select=False
    bpy.context.view_layer.update()
    assert block(a) is None
    a.modifiers.new("Not applied, no evaluated face IDs","SOLIDIFY")
    bpy.context.view_layer.update()
    ev=a.evaluated_get(bpy.context.evaluated_depsgraph_get())
    reject(ev,1,"原始网格对象")
    assert query(a,1)["ids"]==[1,4,8]
    peer=bpy.data.objects.new("Alias original Object using same Mesh",m)
    bpy.context.scene.collection.objects.link(peer)
    reject(a,1,"本地独立")
    reject(peer,0,"本地独立")
    bm=native_edit(a,1)
    try:
        assert peer.mode=="OBJECT" and peer.data.is_editmode
        reject(a,1,"Blender 原生编辑")
        reject(peer,0,"Blender 原生编辑")
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.data.objects.remove(peer,do_unlink=True)
    a.shape_key_add(name="Basis")
    reject(a,1,"形态键")
    a.shape_key_clear()
    with tempfile.TemporaryDirectory(prefix="mat08-linked-") as tmp:
        source=Path(tmp)/"source.blend"
        provider=fixture("Asset library orig")
        bpy.data.libraries.write(str(source),{provider})
        data=provider.data
        bpy.data.objects.remove(provider,do_unlink=True)
        bpy.data.meshes.remove(data)
        with bpy.data.libraries.load(str(source),link=True) as (f,t):
            t.objects=["Asset library orig"]
        linked=t.objects[0]
        bpy.context.scene.collection.objects.link(linked)
        reject(linked,0,"本地独立")
        before=source.read_bytes()
        assert before==source.read_bytes()

def archive():
    reset()
    o=fixture()
    o.active_material_index=2
    o.data.polygons[5].hide=True
    o.data.polygons[7].select=True
    with tempfile.TemporaryDirectory(prefix="mat08-") as tmp:
        src=Path(tmp)/"source.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(src),copy=True)
        before=src.read_bytes()
        bpy.ops.wm.open_mainfile(filepath=str(src))
        o=bpy.data.objects["Material slot face fixture"]
        pre=signature(o)
        for _ in range(10):
            assert query(o,2)=={"index":2,"faceCount":10,"ids":[2]}
        assert signature(o)==pre and src.read_bytes()==before

if __name__=="__main__":
    name=os.environ["MAT08_CASE"]
    {"oracle":oracle,"raw":raw_visibility,"bounds":bounds,"scope":scope,"archive":archive}[name]()
    print("MAT08_NATIVE_PASS",name)
