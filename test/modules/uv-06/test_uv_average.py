"""Blender 4.3.2 native whole-layer Average Islands Scale witness."""
import hashlib
import math
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.dont_write_bytecode = True
sys.path[:0] = [str(HERE), str(ROOT / "server" / "modules" / "uv-06"), str(ROOT / "server" / "modules" / "uv-01")]
try:
    from uv_read import uv_metadata
    from uv_average import average_uv_islands, uv_average_block, _native_average
    from probe_average import UV, OTHER, area, extents, model, points, run as oracle, values
finally:
    del sys.path[:3]

LIMIT = 30_000
ctx = bpy.context
UNEQUAL = points(.04,.06,.1,.15)+points(.4,.25,.3,.45)


def rich(obj):
    mesh = obj.data
    mesh.attributes.new("Retained generic focus", "BOOLEAN", "CORNER").data[3].value = True
    mesh.color_attributes.new("Point color", "FLOAT_COLOR", "POINT")
    mesh.color_attributes.new("Corner color", "BYTE_COLOR", "CORNER")
    mesh.color_attributes.active_color = mesh.color_attributes["Corner color"]
    mesh.color_attributes.default_color_name = "Point color"
    mesh.attributes.active = mesh.attributes["Retained generic focus"]
    mesh.uv_layers[OTHER].active_clone = True
    mesh.edges[0].use_seam = True
    mesh.vertices[0].select = True
    mesh.polygons[1].use_smooth = True
    return obj


def attrs(ob):
    mesh = ob.data
    active = mesh.attributes.active
    c = mesh.color_attributes
    color = c.active_color
    return (tuple((a.name,a.domain,a.data_type,
                   tuple(v.value for v in a.data) if a.data_type=="BOOLEAN" else ()) for a in mesh.attributes),
            tuple((u.name,u.active,u.active_render,u.active_clone) for u in mesh.uv_layers),
            values(mesh,OTHER) if OTHER in mesh.uv_layers else (),
            tuple((tuple(v.co),v.select,v.hide) for v in mesh.vertices),
            tuple((tuple(e.vertices),e.use_seam,e.select,e.hide) for e in mesh.edges),
            tuple((tuple(f.vertices),tuple(f.loop_indices),f.use_smooth,f.material_index,f.select,f.hide)
                  for f in mesh.polygons),
            (active.name if active else None,mesh.attributes.active_index,
             color.name if color else None,c.default_color_name,c.active_color_index,c.render_color_index),
            tuple((s.link,s.material.name if s.material else None) for s in ob.material_slots), ob.active_material_index,
            ctx.mode,ob.mode,ctx.active_object.name if ctx.active_object else None,
            tuple(o.name for o in ctx.selected_objects),
            tuple(ctx.scene.tool_settings.mesh_select_mode),ctx.scene.tool_settings.use_uv_select_sync)


def footprints():
    return tuple(tuple(a.name for a in getattr(bpy.data,k)) for k in ("objects","meshes","scenes"))


def run(ob, *, name=UV, solve=None):
    return average_uv_islands(ob, {"uvMap": name}, LIMIT, uv_metadata=uv_metadata, solve=solve)


def rejects(ob, needle, func, alias=None):
    before=(values(ob.data) if UV in ob.data.uv_layers else (),attrs(ob),footprints())
    peer=(values(alias.data),attrs(alias)) if alias is not None else None
    try:
        func()
    except ValueError as exc:
        assert needle in str(exc),(needle,exc)
    else:
        raise AssertionError("should reject: "+needle)
    assert before==(values(ob.data) if UV in ob.data.uv_layers else (),attrs(ob),footprints())
    if alias is not None:
        assert peer==(values(alias.data),attrs(alias))


def equal_density():
    obj=rich(model("Original unequal UV density",UNEQUAL))
    alias=bpy.data.objects.new("Different Mesh ID sharing UV data",obj.data.copy())
    ctx.scene.collection.objects.link(alias)
    assert alias.data!=obj.data and alias.data.users==obj.data.users==1
    before=values(obj.data),attrs(obj),footprints()
    peer=values(alias.data),attrs(alias)
    status,expected,_=oracle(obj)
    assert status=={"FINISHED"}
    result=run(obj)
    after=values(obj.data)
    assert after==expected and after!=before[0] and attrs(obj)==before[1] and footprints()==before[2]
    assert (values(alias.data),attrs(alias))==peer
    assert result=={"uvMap":UV,"changedLoops":8,"faces":2,"loops":8}
    assert math.isclose(area(after[:4]),.075,abs_tol=1e-6) and math.isclose(area(after[4:]),.075,abs_tol=1e-6)
    assert math.isclose(extents(after[:4])[2]-extents(after[:4])[0],.2236068,abs_tol=1e-6)
    assert math.isclose(extents(after[4:])[2]-extents(after[4:])[0],.2236068,abs_tol=1e-6)
    assert extents(after)[0]<0 and extents(after)[1]<0
    rejects(obj,"实质",lambda:run(obj),alias)
    print("UV06_AVERAGE_EQUAL_AREAS_NATIVE_ORACLE_AND_ALIAS_PASS",result,flush=True)

    # Equal UV footprint but local source geometry area ratio 1:4.
    large=rich(model("Different geometric island areas",
                     points(2.13,2.14,.2,.2)+points(2.55,2.58,.2,.2),size2=2.,perpendicular=True))
    large.scale=(2.,.35,3.9)
    before_source=attrs(large)
    rc,want,_=oracle(large)
    assert rc=={"FINISHED"}
    assert run(large)["changedLoops"]==8
    actual=values(large.data)
    assert actual==want and attrs(large)==before_source
    assert math.isclose(area(actual[4:])/area(actual[:4]),4,rel_tol=1e-6)
    assert extents(actual)[0]>1 and extents(actual)[1]>1
    print("UV06_AVERAGE_UNEQUAL_GEOMETRY_AREA_EXCEEDS_UNIT_TILE_PASS",flush=True)


def no_solver(*_):
    raise AssertionError("failed to reject before entering native solver")


def invalid_cases():
    base=rich(model("UV average atomic rejection",UNEQUAL))
    alias=bpy.data.objects.new("UV average distinct Mesh ID alias",base.data.copy())
    ctx.scene.collection.objects.link(alias)
    pinned=rich(model("Pinned",UNEQUAL,pin=True))
    flat=rich(model("All UV degenerate",((0.,0.),)*8))
    partial=rich(model("Some UV degenerate",((0.,0.),)*4+UNEQUAL[4:]))
    geometry=rich(model("3D source has one collinear quad",UNEQUAL,geo_degenerate=True))
    hidden=rich(model("Hidden mesh",UNEQUAL))
    hidden.data.polygons[1].hide=True
    huge=rich(model("Excessively large active UV",UNEQUAL))
    huge.data.attributes[UV].data[0].vector=(1.5e6,0)
    locked=rich(model("Collection-locked",UNEQUAL))
    col=bpy.data.collections.new("No select on average target")
    ctx.scene.collection.children.link(col)
    col.objects.link(locked)
    ctx.scene.collection.objects.unlink(locked)
    col.hide_select=True
    ctx.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in ctx.selectable_objects
    for obj,text in ((pinned,"固定点"),(flat,"退化"),(partial,"退化"),(geometry,"退化三维"),
                     (hidden,"隐藏"),(huge,"100 万"),(locked,"不可选")):
        rejects(obj,text,lambda:run(obj,solve=no_solver))
    rejects(base,"活动",lambda:run(base,name=OTHER,solve=no_solver),alias)

    def drift(_,__,probe):
        old=probe.data.uv_layers.active.uv[0].vector
        probe.data.attributes[UV].data[0].vector=(old.x+2e-7,old.y)

    def invalid_bound(_,__,probe):
        probe.data.uv_layers.active.uv[0].vector=(1.1e6,0)
        probe.data.attributes[".pn."+OTHER].data[1].value=False

    def nonfinite(_,__,probe):
        probe.data.uv_layers.active.uv[0].vector=(float("nan"),0)

    def collapsed(_,__,probe):
        for j in range(4):
            probe.data.uv_layers.active.uv[j].vector=(.1,.2)

    for solver,text in ((lambda *_:None,"实质"),(drift,"实质"),(invalid_bound,"100 万"),
                        (nonfinite,"非有限"),(collapsed,"退化")):
        rejects(base,text,lambda:run(base,solve=solver),alias)

    override=rich(model("Object material override",UNEQUAL))
    mat1=bpy.data.materials.new("Data Material")
    mat2=bpy.data.materials.new("Object Material")
    override.data.materials.append(mat1)
    override.material_slots[0].link="OBJECT"
    override.material_slots[0].material=mat2
    before=attrs(override)

    def verify_override(context,scene,probe):
        assert probe.material_slots[0].link=="OBJECT" and probe.material_slots[0].material==mat2
        _native_average(context,scene,probe)

    assert run(override,solve=verify_override)["changedLoops"]>0 and attrs(override)==before
    print("UV06_AVERAGE_INVALID_ATOMIC_AND_EFFECTIVE_MATERIAL_PASS",flush=True)


def limits_case():
    mesh=bpy.data.meshes.new("2001 faces")
    verts=[]
    faces=[]
    for i in range(2001):
        verts.extend(((i*2,0,0),(i*2+1,0,0),(i*2,1,0)))
        faces.append(tuple(range(i*3,i*3+3)))
    mesh.from_pydata(verts,[],faces)
    over=bpy.data.objects.new("2001 faces",mesh)
    ctx.scene.collection.objects.link(over)
    mesh.uv_layers.new(name=UV,do_init=False)
    mesh.uv_layers.new(name=OTHER,do_init=False)
    mesh.uv_layers.active_index=0
    assert "2000" in uv_average_block(over,LIMIT,uv_metadata=uv_metadata)
    rejects(over,"2000",lambda:run(over,solve=no_solver))
    print("UV06_AVERAGE_BUDGET_PASS",flush=True)


def archive_case():
    obj=rich(model("Native average archive",UNEQUAL))
    before=values(obj.data),attrs(obj)
    name=obj.name
    with tempfile.TemporaryDirectory(prefix="uv06-average-native-") as folder:
        prior,done=Path(folder)/"pre.blend",Path(folder)/"post.blend"
        assert bpy.ops.wm.save_as_mainfile(filepath=str(prior),copy=True)=={"FINISHED"}
        digest=hashlib.sha256(prior.read_bytes()).digest()
        run(obj)
        after=values(obj.data),attrs(obj)
        assert before[0]!=after[0] and before[1]==after[1]
        assert bpy.ops.wm.save_as_mainfile(filepath=str(done),copy=True)=={"FINISHED"}
        for archive,expected in ((done,after),(prior,before)):
            assert bpy.ops.wm.open_mainfile(filepath=str(archive),load_ui=False,use_scripts=False)=={"FINISHED"}
            restored=bpy.data.objects[name]
            assert (values(restored.data),attrs(restored))==expected
        assert hashlib.sha256(prior.read_bytes()).digest()==digest
    print("UV06_AVERAGE_NATIVE_ARCHIVE_PASS",flush=True)


case=os.environ.get("UV_AVERAGE_TEST","native")
{"native":equal_density,"invalid":invalid_cases,"limits":limits_case,"archive":archive_case}[case]()
print("UV06_AVERAGE_DRAFT_PASS",bpy.app.version_string,case,flush=True)
