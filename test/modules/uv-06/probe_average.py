"""Blender 4.3.2 standalone headless native Average Islands Scale oracle."""
import math
import os
import time

import bmesh
import bpy

UV = " Active UV "
OTHER = "Render UV"


def points(x, y, w, h):
    return ((x,y), (x+w,y), (x+w,y+h), (x,y+h))


def model(name, vals, *, size2=1., perpendicular=False, geo_degenerate=False, pin=False):
    pre = [(0,0,0), (1,0,0), (1,1,0), (0,1,0)]
    if perpendicular:
        next_ = [(2,0,0), (2+size2,0,0), (2+size2,0,size2), (2,0,size2)]
    else:
        next_ = [(2,0,0), (2+size2,0,0), (2+size2,size2,0), (2,size2,0)]
    if geo_degenerate:
        pre = [(0,0,0), (1,0,0), (2,0,0), (3,0,0)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(pre+next_, [], [(0,1,2,3),(4,5,6,7)])
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    mesh.uv_layers.new(name=UV, do_init=False)
    mesh.uv_layers.new(name=OTHER, do_init=False)
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[OTHER].active_render = True
    mesh.uv_layers[OTHER].active_clone = True
    for i, val in enumerate(vals):
        mesh.attributes[UV].data[i].vector = val
        mesh.attributes[OTHER].data[i].vector = (i*.125+4, -i*.25-3)
    mesh.attributes.new(".pn."+OTHER,"BOOLEAN","CORNER").data[1].value=True
    if pin:
        mesh.attributes.new(".pn."+UV,"BOOLEAN","CORNER").data[0].value=True
    mesh.polygons[0].select = True
    return ob


def values(mesh, name=UV):
    return tuple(tuple(p.vector) for p in mesh.uv_layers[name].uv)


def state(mesh):
    return (values(mesh), values(mesh,OTHER),
            tuple((u.name,u.active,u.active_render,u.active_clone) for u in mesh.uv_layers),
            tuple((a.name,a.domain,a.data_type,tuple(p.value for p in a.data) if a.data_type=="BOOLEAN" else ())
                  for a in mesh.attributes),
            tuple(tuple(v.co) for v in mesh.vertices),
            tuple((tuple(f.loop_indices), f.select, f.hide, f.material_index) for f in mesh.polygons))


def run(ob, *, selected=None, scale_uv=False, shear=False, preserve_object_transform=True):
    source = ob.data
    before = state(source)
    ctx = bpy.context
    original = (ctx.scene.name,ctx.mode,ctx.active_object.name if ctx.active_object else None,
                tuple(x.name for x in ctx.selected_objects))
    scene = bpy.data.scenes.new("Native average UV disposable scene")
    mesh = source.copy()
    mesh.attributes[UV].data[0].vector = before[0][0]
    probe = ob.copy()
    probe.data = mesh
    if not preserve_object_transform:
        probe.scale = (1.,1.,1.)
    scene.collection.objects.link(probe)
    view = scene.view_layers[0]
    view.objects.active = probe
    probe.select_set(True,view_layer=view)
    scene.tool_settings.mesh_select_mode = (False,False,True)
    scene.tool_settings.use_uv_select_sync = True
    try:
        with ctx.temp_override(scene=scene,view_layer=view,object=probe,active_object=probe):
            assert bpy.ops.object.mode_set(mode="EDIT")=={"FINISHED"}
            try:
                bm = bmesh.from_edit_mesh(mesh)
                for seq in (bm.faces,bm.edges,bm.verts):
                    for e in seq:
                        e.select=False
                bm.faces.ensure_lookup_table()
                for i in range(len(bm.faces)) if selected is None else selected:
                    bm.faces[i].select_set(True)
                bm.select_flush_mode()
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                with ctx.temp_override(edit_object=probe):
                    assert bpy.ops.uv.average_islands_scale.poll()
                    start = time.perf_counter()
                    result = bpy.ops.uv.average_islands_scale(scale_uv=scale_uv,shear=shear)
                    elapsed = time.perf_counter()-start
            finally:
                assert bpy.ops.object.mode_set(mode="OBJECT")=={"FINISHED"}
        assert values(mesh,OTHER) == before[1]
        return result,values(mesh),elapsed
    finally:
        bpy.data.objects.remove(probe,do_unlink=True)
        bpy.data.meshes.remove(mesh)
        bpy.data.scenes.remove(scene)
        assert before == state(source)
        assert original == (ctx.scene.name,ctx.mode,ctx.active_object.name if ctx.active_object else None,
                            tuple(x.name for x in ctx.selected_objects))


def extents(uv):
    us,vs=zip(*uv)
    return min(us),min(vs),max(us),max(vs)


def area(uv):
    return abs(sum(x*ny-y*nx for (x,y),(nx,ny) in zip(uv,uv[1:]+uv[:1])))/2


def bbox_pair(uv):
    return tuple(tuple(round(x,7) for x in extents(uv[i:i+4])) for i in (0,4))


def area_pair(uv):
    return tuple(round(area(uv[i:i+4]),7) for i in (0,4))


def semantics():
    vals = points(.04,.06,.1,.15)+points(.4,.25,.3,.45)
    base = model("Equal geometry unequal scales",vals)
    status, after, dt = run(base)
    assert status == {"FINISHED"} and math.isclose(area(after[:4]),area(after[4:]),abs_tol=1e-6)
    assert min(u for u,v in after)<0
    print("EQUALIZE",area_pair(values(base.data)),area_pair(after),bbox_pair(after),dt,flush=True)
    equal = model("Already equal", after)
    rc, repeat, dt = run(equal)
    print("REPEAT",rc,"max_axis_difference",max(abs(a-b) for p,q in zip(values(equal.data),repeat) for a,b in zip(p,q)),
          "counts",sum(a!=b for a,b in zip(values(equal.data),repeat)),dt,flush=True)
    big = model("Unequal geometry equal UV",points(.13,.14,.2,.2)+points(.55,.58,.2,.2),size2=2.)
    status, out, dt = run(big)
    assert status=={"FINISHED"} and math.isclose(area(out[4:])/area(out[:4]),4.,rel_tol=1e-6)
    print("AREA_RATIO",area_pair(values(big.data)),area_pair(out),dt,flush=True)
    pin = model("Active island pin",vals,pin=True)
    status, out, dt = run(pin)
    print("PIN_NATIVE",status,values(pin.data)[0],out[0],"exact",values(pin.data)[0]==out[0],dt,flush=True)
    status, out, dt = run(base,selected=[0])
    print("ONE_SELECTED_ISLAND",status,"selected_changed",out[:4]!=values(base.data)[:4],
          "unselected_changed",out[4:]!=values(base.data)[4:],dt,flush=True)
    for name, data, geo in (("all uv degenerate",((0.,0.),)*8, False),
                            ("some uv degenerate",((0.,0.),)*4+vals[4:], False),
                            ("one geometric degenerate",vals, True)):
        ob = model(name,data,geo_degenerate=geo)
        status, out, dt=run(ob)
        print("DEGENERATE",name,status,area_pair(out),all(math.isfinite(v) for p in out for v in p),dt,flush=True)


def transform_and_material():
    vals = points(.1,.15,.12,.18)+points(.55,.35,.27,.42)
    model_ = model("Orthogonal unequal orientation",vals,perpendicular=True)
    model_.scale = (2.,.35,3.9)
    plain = run(model_,preserve_object_transform=False)[1]
    world = run(model_,preserve_object_transform=True)[1]
    print("OBJECT_NONUNIFORM_ASPECT",area_pair(plain),area_pair(world),"same",plain==world,flush=True)
    outputs=[]
    for x,y in ((64,64),(64,256)):
        mat=bpy.data.materials.new(f"Average test {x}x{y}")
        mat.use_nodes=True
        texture=mat.node_tree.nodes.new("ShaderNodeTexImage")
        texture.image=bpy.data.images.new(f"Average generated {x}x{y}",width=x,height=y)
        mat.node_tree.nodes.active=texture
        mat.node_tree.links.new(texture.outputs["Color"],mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
        ob=model(f"Aspect {x}x{y}",vals)
        ob.data.materials.append(mat)
        outputs.append(run(ob)[1])
    print("IMAGE_ASPECT",area_pair(outputs[0]),area_pair(outputs[1]),"same",outputs[0]==outputs[1],flush=True)


def benchmark():
    count=2_000
    points3,faces,uvs=[],[],[]
    for j in range(count):
        x=j*3.
        r=1.+(j%11)*.04
        a=.055 +(j%17)*.006
        u=(j%41)*.19-2.
        v=(j%53)*.13-2.
        faces.append(tuple(range(j*6,j*6+6)))
        for k in range(6):
            angle=k*math.tau/6
            points3.append((x+r*math.cos(angle),r*math.sin(angle),0))
            uvs.append((u+a*math.cos(angle),v+a*math.sin(angle)))
    mesh=bpy.data.meshes.new("2000 Average Islands Scale faces")
    mesh.from_pydata(points3,[],faces)
    obj=bpy.data.objects.new("2000 Average Islands Scale faces",mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.uv_layers.new(name=UV,do_init=False)
    mesh.uv_layers.new(name=OTHER,do_init=False)
    mesh.uv_layers.active_index=0
    for i,xy in enumerate(uvs):
        mesh.attributes[UV].data[i].vector=xy
    for i in range(3):
        status, out, dt=run(obj)
        assert status=={"FINISHED"} and len(out)==12000 and all(math.isfinite(c) for xy in out for c in xy)
        print("AVG_2000_ISLANDS_12000_LOOPS_NATIVE_SECONDS",dt,"bounds",extents(out),flush=True)


if __name__ == "__main__":
    case = os.environ.get("UV_AVERAGE_PROBE","semantics")
    {"semantics":semantics,"aspect":transform_and_material,"budget":benchmark}[case]()
    print("UV06_AVERAGE_NATIVE_PROBE_PASS",bpy.app.version_string,case,flush=True)
