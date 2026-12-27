"""Regenerate bridge-ui-fixtures.json (Blender 4.3.2):
blender -b -t 1 --factory-startup --python-exit-code 1 --python test/modules/mesh-49/make-bridge-ui-fixtures.py
"""
import bpy
import bmesh
import json
from pathlib import Path

BASE = dict(type="SINGLE", use_merge=False, merge_factor=0.5, twist_offset=0,
            number_cuts=0, interpolation="PATH", smoothness=1.0,
            profile_shape_factor=0.0, profile_shape="SMOOTH")
V = [(x,y,z) for z in (0,2) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
E = [(4*i+j,4*i+(j+1)%4) for i in range(2) for j in range(4)]

def data(mesh):
    return dict(vertices=[list(v.co) for v in mesh.vertices],
                edges=[list(e.vertices) for e in mesh.edges],
                faces=[list(f.vertices) for f in mesh.polygons],
                hidden={mode:[e.index for e in col if e.hide] for mode,col in
                        zip("vef",(mesh.vertices,mesh.edges,mesh.polygons))})

def bridge(mode, **overrides):
    bpy.ops.object.select_all(action="DESELECT")
    mesh = bpy.data.meshes.new("SamplesMesh")
    mesh.from_pydata(V, E if mode!="f" else [], [[3,2,1,0],[4,5,6,7]] if mode=="f" else [])
    mesh.update()
    obj = bpy.data.objects.new("Samples",mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    before=data(mesh)
    bpy.context.tool_settings.mesh_select_mode=tuple(d==mode for d in "vef")
    bpy.ops.object.mode_set(mode="EDIT")
    bm=bmesh.from_edit_mesh(mesh)
    for col in (bm.faces,bm.edges,bm.verts):
        for elem in col: elem.select_set(False)
    col=dict(v=bm.verts,e=bm.edges,f=bm.faces)[mode]
    ids=[]
    for elem in col:
        elem.select_set(True)
        ids.append(elem.index)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(mesh)
    options={**BASE,**overrides}
    status=bpy.ops.mesh.bridge_edge_loops("EXEC_DEFAULT",**options)
    assert status=={"FINISHED"}, (mode,options,status)
    bpy.ops.object.mode_set(mode="OBJECT")
    after=data(mesh)
    assert after!=before, (mode,options)
    selection={mode:[elem.index for elem in col if elem.select] for mode,col in
               zip("vef",(mesh.vertices,mesh.edges,mesh.polygons))}
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return dict(mode=mode,ids=sorted(ids),options=options,before=before,after=after,selectedDomains=selection)

fixtures=dict(
    edge3=bridge("e", number_cuts=3,twist_offset=-1),
    edge2=bridge("e", number_cuts=2,twist_offset=-1),
    edge_default=bridge("e"),
    vertex_merge=bridge("v",use_merge=True,merge_factor=0.25),
    face_default=bridge("f"),
)
path=Path(__file__).with_name("bridge-ui-fixtures.json")
path.write_text(json.dumps(fixtures,separators=(",",":"),sort_keys=True)+"\n",encoding="utf-8")
print({k:tuple(len(v["after"][attr]) for attr in ("vertices","edges","faces")) for k,v in fixtures.items()})
