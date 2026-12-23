"""Independent Blender 4.3.2 diagnostic of native slot removal and user counts."""
from pathlib import Path
import tempfile
import bpy

def mat(n, fake=True):
    m=bpy.data.materials.new(n)
    m.use_fake_user=fake
    m.diffuse_color=(.32,.55,.68,.8)
    return m

def mesh_obj(n,count=3):
    m=bpy.data.meshes.new(n+" Mesh")
    v,f=[],[]
    for i in range(count):
        j=len(v)
        v.extend(((2*i,0,0),(2*i+1,0,0),(2*i+1,1,0),(2*i,1,0)))
        f.append(tuple(range(j,j+4)))
    m.from_pydata(v,[],f)
    m.update()
    o=bpy.data.objects.new(n,m)
    bpy.context.scene.collection.objects.link(o)
    return o

def raw(o,values):
    a=o.data.attributes.get("material_index") or o.data.attributes.new("material_index","INT","FACE")
    a.data.foreach_set("value",values)

def bind(o):
    return tuple((s.slot_index,s.link,o.data.materials[s.slot_index].name if o.data.materials[s.slot_index] else None,
                  s.material.name if s.material else None) for s in o.material_slots)

def topo(o):
    m=o.data
    af=m.attributes.active
    return (
        len(m.vertices),len(m.edges),len(m.polygons),len(m.loops),
        tuple(tuple(v.co) for v in m.vertices),tuple((v.select,v.hide) for v in m.vertices),
        tuple((tuple(e.vertices),e.select,e.hide,e.use_edge_sharp,e.use_seam) for e in m.edges),
        tuple((tuple(p.vertices),p.select,p.hide,p.use_smooth) for p in m.polygons),
        tuple((l.name,l.active,l.active_render,l.active_clone,tuple(tuple(d.vector) for d in l.uv),
               tuple(d.value for d in m.attributes[".pn."+l.name].data) if m.attributes.get(".pn."+l.name) else None) for l in m.uv_layers),
        tuple((a.name,a.domain,a.data_type) for a in m.attributes),
        (af.name if af else None,m.attributes.active_index),
    )

def add_metadata(o):
    m=o.data
    uv=m.uv_layers.new(name="A preserved UV")
    if len(uv.uv):
        uv.uv[0].vector=(.15,.25)
        uv.pin[0].value=True
        m.edges[0].use_seam=True
        m.edges[1].use_edge_sharp=True
        m.polygons[0].select=True
    a=m.attributes.new("Generic Focus Must Hold","FLOAT_COLOR","CORNER")
    m.attributes.active=a

def remove(o,i):
    o.active_material_index=i
    with bpy.context.temp_override(object=o, active_object=o):
        assert bpy.ops.object.material_slot_remove.poll()
        assert bpy.ops.object.material_slot_remove()=={"FINISHED"}

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a=mat("First A")
    b=mat("Second B")
    c=mat("Third C")
    z=mat("Fourth Z")
    over=mat("OBJECT Override")
    ob=mesh_obj("Middle unused same ID, upper remains")
    for m in (a,b,b,c,z): ob.data.materials.append(m)
    ob.material_slots[3].link="OBJECT"
    ob.material_slots[3].material=over
    ob.material_slots[4].link="OBJECT"
    ob.material_slots[4].material=None
    raw(ob,[0,2,4])
    add_metadata(ob)
    baseline=topo(ob)
    scene_active=bpy.context.view_layer.objects.active
    stable_users={m.name:m.users for m in (a,b,c,z,over)}
    remove(ob,1)
    assert topo(ob)==baseline
    assert [p.material_index for p in ob.data.polygons]==[0,1,3]
    assert bind(ob)==((0,"DATA",a.name,a.name),(1,"DATA",b.name,b.name),(2,"OBJECT",c.name,over.name),(3,"OBJECT",z.name,None))
    assert ob.active_material_index==1 and bpy.context.view_layer.objects.active==scene_active
    assert stable_users=={m.name:m.users+(m==b) for m in (a,b,c,z,over)}
    print("MAT10_NATIVE_PROBE mid raw->[0,1,3], activity=next i1, UV/generic active/corner attrs/selection stable")
    for name,link,remove_index,face_indices,expected,expected_active in (
        ("Remove first empty DATA","DATA",0,[1,2,1],[0,1,0],0),
        ("Remove last empty DATA","DATA",2,[0,1,0],[0,1,0],1),
        ("Remove first empty OBJECT","OBJECT",0,[1,2,1],[0,1,0],0),
    ):
        o=mesh_obj(name)
        mats=[a,b,c]
        mats[remove_index]=None if link=="DATA" else a
        for m in mats:o.data.materials.append(m)
        if link=="OBJECT":
            o.material_slots[remove_index].link="OBJECT"
            o.material_slots[remove_index].material=None
        raw(o,face_indices)
        add_metadata(o)
        baseline=topo(o)
        remove(o,remove_index)
        assert topo(o)==baseline and [p.material_index for p in o.data.polygons]==expected
        assert o.active_material_index==expected_active
        print("MAT10_NATIVE_PROBE",name,face_indices,"=>",expected,"active",o.active_material_index)
    o=mesh_obj("Implicit index 0")
    o.data.materials.append(a)
    o.data.materials.append(b)
    add_metadata(o)
    before=topo(o)
    assert not o.data.attributes.get("material_index")
    remove(o,1)
    assert topo(o)==before and not o.data.attributes.get("material_index")
    print("MAT10_NATIVE_PROBE implicit raw layer stays absent")
    o=mesh_obj("No faces sole slot",0)
    o.data.materials.append(a)
    raw(o,[])
    add_metadata(o)
    before=topo(o)
    remove(o,0)
    print("MAT10_NATIVE_PROBE zero faces",len(o.material_slots),o.active_material_index,"attrs before",before[-2:],"after",topo(o)[-2:])
    assert len(o.material_slots)==0 and o.active_material_index==0 and topo(o)==before
    assert o.data.attributes.get("material_index") is not None
    o=mesh_obj("Native generic data rebind hazard")
    o.data.materials.append(a)
    o.data.materials.append(b)
    raw(o,[0,1,0])
    remove(o,0)
    assert [p.material_index for p in o.data.polygons]==[0,0,0]
    print("MAT10_NATIVE_PROBE unsafe used first slot silently rebound to former next slot, product must refuse")
    data=mesh_obj("DATA row hidden override")
    opaque=mat("Potential orphan hidden override",False)
    lost=mat("Potential orphan visible data",False)
    data.data.materials.append(a)
    data.data.materials.append(lost)
    data.material_slots[1].link="OBJECT"
    data.material_slots[1].material=opaque
    data.material_slots[1].link="DATA"
    assert data.material_slots[1].material==lost
    print("MAT10_NATIVE_PROBE latent object (prior to DATA slot removal)",opaque.users, data.user_of_id(opaque))
    assert opaque.users==1 and data.user_of_id(opaque)==1
    remove(data,1)
    assert opaque.users==0 and lost.users==0
    print("MAT10_NATIVE_PROBE DATA linked row removal also drops hidden former OBJECT reference; native does not delete these two IDs yet")
    assert bpy.data.materials.get(opaque.name)==opaque and bpy.data.materials.get(lost.name)==lost
    orphan_names={opaque.name,lost.name}
    with tempfile.TemporaryDirectory(prefix="mat10-native-") as tmp:
        path=Path(tmp)/"native.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(path),copy=True)
        bpy.ops.wm.open_mainfile(filepath=str(path))
        assert not orphan_names & set(m.name for m in bpy.data.materials)
        print("MAT10_NATIVE_PROBE Blender reopen purged two zero-user non-fake Material IDs")

if __name__=="__main__": main()
