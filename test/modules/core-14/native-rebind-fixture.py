"""Unrun independent CORE14 -> MAT17 acceptance fixture/native oracle.
No production imports or source archive writes. Reuses the existing independent
MAT17 test fixture's exact raw mesh/material signature, not its product code.
"""
import bpy
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

TARGET="ExclusiveDonation"
TARGET_MESH="DonationCage"
DEST="IndependentDestination"
DEST_MESH="DestinationCage"
CONTROL="UnrelatedControl"
MATERIAL="CORE14 Reusable Material"
UNRELATED="CORE14 Existing Destination Material"
CONTROL_MATERIAL="CORE14 Unrelated Control Material"
SPEC=importlib.util.spec_from_file_location("mat17_independent_fixture",Path(__file__).resolve().parents[1]/"mat-17"/"fixture.py")
mat17=importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mat17)


def outpath(raw):
    p=Path(raw).resolve()
    assert not p.exists() and p.parent.is_dir()
    assert not bpy.data.filepath or Path(bpy.data.filepath).resolve()!=p
    return p


def sha_source():
    if not bpy.data.filepath:
        return None,None
    p=Path(bpy.data.filepath).resolve()
    return p,hashlib.sha256(p.read_bytes()).hexdigest()


def unchanged(stamp):
    p,sha=stamp
    if p:assert hashlib.sha256(p.read_bytes()).hexdigest()==sha


def save(path):
    p=outpath(path)
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True,relative_remap=True)=={"FINISHED"}
    assert p.is_file() and p.stat().st_size>0


def mesh_obj(name,mesh_name,col,points,faces):
    mesh=bpy.data.meshes.new(mesh_name)
    mesh.from_pydata(points,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);col.objects.link(obj)
    return obj


def create(path):
    # Synthetic positive case, independent of factory material names or startup
    # Camera compatibility. Only plain local meshes in one direct collection.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    col=bpy.data.collections.new("Collection")
    scene.collection.children.link(col)
    donation=mesh_obj(TARGET,TARGET_MESH,col,[(0,0,0),(1.3,0,0),(1.3,1,0),(0,1,0)],[(0,1,2,3)])
    mat=mat17.make_material(MATERIAL,(.18,.28,.64,1),nodes=True,fake=False)
    bsdf=mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value=(.21,.35,.72,1)
    bsdf.inputs["Roughness"].default_value=.371
    bsdf.inputs["Metallic"].default_value=.125
    donation.data.materials.append(mat)
    dest=mesh_obj(DEST,DEST_MESH,col,[(0,0,0),(0,1,0),(1,0,0),(1,1,0),(2,0,0),(2,1,0)],
                  [(0,2,3,1),(2,4,5,3)])
    dest.location.x=4
    existing=mat17.make_material(UNRELATED,(.75,.25,.125,1),nodes=True,fake=True)
    # Destination active slot existed before deletion; no new slot creation.
    mat17.configure(dest,[existing,None],raw=[0,1],slot=1)
    uv=dest.data.uv_layers.new(name="Destination UV")
    for i,d in enumerate(uv.data):d.uv=(i*.125-.25,i*.25+.125)
    dest.data.edges[0].use_seam=True
    dest.data.edges[1].use_edge_sharp=True
    attr=dest.data.attributes.new("Destination point scalar","FLOAT","POINT")
    for i,d in enumerate(attr.data):d.value=i*.25+.125
    dest.data.attributes.active=attr
    control=mesh_obj(CONTROL,"ControlCage",col,[(0,0,0),(1,0,0),(0,1,0)],[(0,1,2)])
    control.location.x=8
    control_mat=mat17.make_material(CONTROL_MATERIAL,(.24,.63,.29,1),nodes=True,fake=False)
    control.data.materials.append(control_mat)
    # Archived active/selected differs from explicit target to prove no implicit
    # native selection-based deletion or reassignment.
    for obj in scene.objects:obj.select_set(obj==dest or obj==control)
    bpy.context.view_layer.objects.active=dest
    bpy.context.view_layer.update()
    assert dest.active_material_index==1 and dest.material_slots[1].link=="DATA"
    assert dest.material_slots[1].material is None and dest.data.materials[1] is None
    assert mat.users==1 and not mat.use_fake_user and bpy.data.user_map(subset={mat}).get(mat)=={donation.data}
    assert donation.data.user_of_id(mat)==1
    assert existing.use_fake_user and not control_mat.use_fake_user
    save(path)


def lifetime():
    match=[m for m in bpy.data.materials if m.name==MATERIAL]
    assert len(match)==1
    m=match[0]
    users=bpy.data.user_map(subset={m}).get(m,set())
    return {"name":m.name_full,"type":m.bl_rna.identifier,"fakeUser":m.use_fake_user,
            "users":m.users,"extraUser":getattr(m,'use_extra_user',False),
            "owners":sorted([[o.bl_rna.identifier,o.name_full,o.user_of_id(m)] for o in users]),
            "materialNames":sorted(x.name_full for x in bpy.data.materials),
            "destinationUses":bpy.data.objects[DEST].data.user_of_id(m),
            "destinationObjectDirectUses":bpy.data.objects[DEST].user_of_id(m),
            "sourceObjectExists":TARGET in bpy.data.objects,"sourceMeshExists":TARGET_MESH in bpy.data.meshes}



def weakref_stamp(owner):
    # Exact source-defined native property witness. No resolution, file IO or
    # treating a non-null wrapper with unknown origin as an empty pointer.
    p=owner.bl_rna.properties.get("library_weak_reference")
    if p is None:return {"present":False}
    value=owner.library_weak_reference
    if value is None:return {"present":True,"null":True,"readonly":p.is_readonly}
    fields={q.identifier:q for q in value.bl_rna.properties if q.identifier!="rna_type"}
    assert value.bl_rna.identifier=="LibraryWeakReference" and set(fields)=={"filepath","id_name"}
    assert all(q.type=="STRING" for q in fields.values())
    return {"present":True,"null":False,"readonly":p.is_readonly,"type":value.bl_rna.identifier,
            "fields":{n:{"value":getattr(value,n),"readonly":q.is_readonly} for n,q in fields.items()}}


def weakrefs():
    return {m.name_full:{"material":weakref_stamp(m),
                         "ownedTree":weakref_stamp(m.node_tree) if m.node_tree else None}
            for m in bpy.data.materials}

def inspect(path):
    stamp=sha_source()
    names=[n for n in (TARGET,DEST,CONTROL) if n in bpy.data.objects]
    result={"version":list(bpy.app.version),"lifetime":lifetime(),
            "signature":mat17.project(names),"weakReferences":weakrefs(),"source_sha256":stamp[1]}
    unchanged(stamp)
    outpath(path).write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,allow_nan=False),encoding="utf-8")


def bind_oracle(path):
    stamp=sha_source()
    assert stamp[0] and TARGET not in bpy.data.objects and TARGET_MESH not in bpy.data.meshes
    d=bpy.data.objects[DEST];m=bpy.data.materials[MATERIAL]
    before=lifetime()
    assert before["fakeUser"] and before["users"]==1 and before["owners"]==[] and not before["extraUser"]
    ptr=m.as_pointer();tree_ptr=m.node_tree.as_pointer()
    old_materials={x.as_pointer() for x in bpy.data.materials}
    old_weakrefs=weakrefs()
    # Independent existing MAT17 native RNA oracle, not either production op.
    result=mat17.oracle(d,MATERIAL)
    assert result=={"index":1,"name":MATERIAL,"users":2,"faceIds":[1]}
    after=lifetime()
    assert d.material_slots[1].material.as_pointer()==ptr and d.data.materials[1].as_pointer()==ptr
    assert m.as_pointer()==ptr and m.node_tree.as_pointer()==tree_ptr
    assert {x.as_pointer() for x in bpy.data.materials}==old_materials
    assert weakrefs()==old_weakrefs
    assert after["fakeUser"] and after["users"]==2 and after["owners"]==[["Mesh",DEST_MESH,1]]
    assert after["destinationUses"]==1 and after["destinationObjectDirectUses"]==0
    save(path)
    unchanged(stamp)


if __name__=="__main__":
    mode,path,*rest=sys.argv[sys.argv.index("--")+1:]
    assert not rest
    if mode=="create":create(path)
    elif mode=="inspect":inspect(path)
    elif mode=="bind-oracle":bind_oracle(path)
    else:raise ValueError(mode)
