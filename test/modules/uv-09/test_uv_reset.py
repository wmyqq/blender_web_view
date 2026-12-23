"""Native Blender 4.3.2 contract for the UV09 leaf; independent direct operator oracle."""
from array import array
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
MODULES = ROOT / "server" / "modules"
sys.path[:0] = [str(HERE), str(MODULES / "uv-01"), str(MODULES / "uv-09")]
from uv_read import uv_metadata
import uv_reset as native

LIMIT = 30_000
NAME = "重" * 21
OTHER = "Other UV"
TRI = ((0, 0), (1, 0), (1, 1))
QUAD = TRI + ((0, 1),)


def obj_mesh(label, vs, fs, *, uv=True, zero=False):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if uv:
        mesh.uv_layers.new(name=NAME, do_init=False)
        mesh.uv_layers.new(name=OTHER, do_init=False)
        mesh.uv_layers.active_index = 0
        mesh.uv_layers[OTHER].active_render = True
        mesh.uv_layers[OTHER].active_clone = True
        for i, loop in enumerate(mesh.loops):
            co = mesh.vertices[loop.vertex_index].co
            mesh.attributes[NAME].data[i].vector = (0,0) if zero else (.25+co.x*.25, 3.125+co.y*.25)
            mesh.attributes[OTHER].data[i].vector = (1.25+i*.03125, -3.125)
    return obj


def flag(mesh, key, true=(), *, attr_type="BOOLEAN", domain="CORNER"):
    attr = mesh.attributes.new(name=key, type=attr_type, domain=domain)
    assert attr.name == key
    for i in true:
        attr.data[i].value = True


def fixture(label, *, uv=True, zero=False, nonempty_flags=True):
    vs = [(0,0,0),(1,0,0),(1,1,1),(0,1,0),(2,0,1),(2,1,1),
          (-1,1,0),(4,0,0),(5,0,0),(5,2,0),(4.5,0.5,0),(4,2,0)]
    o = obj_mesh(label, vs, [(0,3,6),(0,1,2,3),(1,4,5,2),(7,8,9,10,11)], uv=uv, zero=zero)
    m = o.data
    if uv and nonempty_flags:
        flag(m, ".pn."+NAME, (10,))
        flag(m, ".vs."+NAME, (4,6,10))
        flag(m, ".es."+NAME)  # False array intentionally kept only on source.
        flag(m, ".pn."+OTHER, (0,12))
    if uv and nonempty_flags:
        flag(m,"General Focus", (0,5))
        m.color_attributes.new(name="Color1", type="FLOAT_COLOR", domain="CORNER")
        m.color_attributes.new(name="Color2", type="FLOAT_COLOR", domain="CORNER")
        m.color_attributes.active_color = m.color_attributes["Color2"]
        m.color_attributes.render_color_index = 0
        m.attributes.active = m.attributes["General Focus"]
    mat = bpy.data.materials.new(label + " base material")
    mat.use_nodes = True
    mat.node_tree.nodes.new("ShaderNodeUVMap").uv_map = NAME
    m.materials.append(mat)
    m.materials.append(bpy.data.materials.new(label + " other material"))
    o.material_slots[0].link = "OBJECT"
    o.material_slots[0].material = bpy.data.materials.new(label + " override")
    m.polygons[1].use_smooth = True
    m.polygons[2].material_index = 1
    m.polygons[2].select = True
    m.vertices[2].select = True
    m.edges[1].select = True
    m.edges[2].use_seam = True
    return o


def coords(mesh, name=NAME):
    uv = mesh.uv_layers.get(name)
    return None if uv is None else tuple(tuple(x.vector) for x in uv.uv)


def coords_bytes(mesh):
    raw = coords(mesh)
    return None if raw is None else tuple(array("f", x).tobytes() for x in raw)


def fingerprint(obj):
    m = obj.data
    colors = m.color_attributes
    return (
        tuple((array("f", v.co).tobytes(), v.select, v.hide) for v in m.vertices),
        tuple((tuple(e.vertices), e.select, e.hide, e.use_seam) for e in m.edges),
        tuple((tuple(f.vertices), f.select, f.hide, f.material_index, f.use_smooth) for f in m.polygons),
        tuple((c.vertex_index,c.edge_index) for c in m.loops),
        tuple((u.name,u.active,u.active_render,u.active_clone,
               coords(m,u.name) if u.name != NAME else ()) for u in m.uv_layers),
        tuple((a.name,a.domain,a.data_type,bytes(x.value for x in a.data) if a.data_type=="BOOLEAN" else None)
              for a in m.attributes),
        m.attributes.active.name if m.attributes.active else None,
        colors.active_color.name if colors.active_color else None,
        colors.render_color_index, colors.default_color_name,
        tuple((s.link, s.material.name if s.material else None) for s in obj.material_slots),
    )


def direct(obj, ids):
    """Separate native operator oracle; does not use the production leaf."""
    c = bpy.context
    c.scene.tool_settings.mesh_select_mode = (False, False, True)
    c.scene.tool_settings.use_uv_select_sync = True
    c.view_layer.objects.active = obj
    for former in c.selected_objects:
        former.select_set(False)
    obj.select_set(True)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        bm = bmesh.from_edit_mesh(obj.data)
        for seq in (bm.faces,bm.edges,bm.verts):
            for x in seq:
                x.select = False
        bm.faces.ensure_lookup_table()
        for i in ids:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert {i for i, f in enumerate(bm.faces) if f.select} == set(ids)
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.reset.poll()
        assert bpy.ops.uv.reset() == {"FINISHED"}
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}


def run(obj, ids, *, name=NAME, solve=None, limit=LIMIT):
    return native.reset_uv_faces(obj, {"uvMap": name, "ids": ids}, limit,
                                 uv_metadata=uv_metadata, solve=solve)


def expect(obj, ids, oracle, **kw):
    prior = fingerprint(obj)
    before = coords(obj.data)
    counts = sum(a != b for a,b in zip(before,oracle))
    assert counts
    ctx = bpy.context
    active, selected, mode = ctx.view_layer.objects.active, set(ctx.selected_objects), ctx.mode
    ids_before = (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))
    assert run(obj, ids, **kw) == {"uvMap": NAME, "selectedFaces": len(ids), "changedLoops": counts}
    assert coords(obj.data) == oracle and fingerprint(obj) == prior
    assert (ctx.view_layer.objects.active, set(ctx.selected_objects), ctx.mode) == (active, selected, mode)
    assert ids_before == (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))


def reject(obj, ids, text, **kw):
    prior, original = fingerprint(obj), coords_bytes(obj.data)
    ids_before = (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))
    try:
        run(obj, ids, **kw)
    except ValueError as exc:
        assert text in str(exc), str(exc)
    else:
        raise AssertionError(f"request was accepted: {str(ids)[:100]}")
    assert fingerprint(obj) == prior and coords_bytes(obj.data) == original
    assert ids_before == (set(bpy.data.meshes), set(bpy.data.objects), set(bpy.data.scenes))


def native_case():
    obj = fixture("Resettable")
    oracle = fixture("Native Oracle")
    ids = [0,1,3]
    direct(oracle, ids)
    actual = coords(oracle.data)
    original = coords(obj.data)
    assert actual[:3] == TRI and actual[3:7] == QUAD and actual[7:11] == original[7:11]
    assert actual[11] == (.5,1)
    assert original[4] == original[7] and actual[4] != original[7]  # UV-seam-free shared edge.
    alias_m = obj.data.copy()
    alias = bpy.data.objects.new("Separate Mesh ID Alias", alias_m)
    bpy.context.scene.collection.objects.link(alias)
    alias_before = fingerprint(alias), coords(alias.data)
    bpy.context.view_layer.objects.active = alias
    alias.select_set(True)
    obj.select_set(False)
    expect(obj, ids, actual)
    assert fingerprint(alias) == alias_before[0] and coords(alias.data) == alias_before[1]
    assert obj.data.attributes.get(".es."+NAME) is not None  # Native oracle can prune this in BMesh.
    assert obj.data.materials[0].node_tree.nodes.get("UV Map").uv_map == NAME
    reject(obj, ids, "没有变化")
    # Some selected faces already match their standard; another face may still change.
    for j in obj.data.polygons[0].loop_indices:
        obj.data.attributes[NAME].data[j].vector=(0,0)
    expect(obj, ids, actual)


def scopes_case():
    obj = fixture("Malformed Selected Pin")
    reject(obj,[1,2],"固定")
    reject(obj,[0],"活动 UV",name=OTHER)
    empty = fixture("Zero UVs and no flags",zero=True,nonempty_flags=False)
    empty_expect = list(coords(empty.data))
    empty_expect[:7] = TRI + QUAD
    expect(empty,[0,1],tuple(empty_expect))
    assert not any(a.name.startswith((".pn.",".vs.",".es.")) for a in empty.data.attributes)
    reject(fixture("No native map",uv=False),[1],"没有 UV")
    obj.data.polygons[2].hide = True
    reject(obj,[1],"隐藏")
    obj.data.polygons[2].hide = False
    mirror = obj.modifiers.new("Mirror","MIRROR")
    reject(obj,[1],"无修改器")
    obj.modifiers.remove(mirror)
    shared = bpy.data.objects.new("True Shared Mesh Data",obj.data)
    bpy.context.scene.collection.objects.link(shared)
    reject(obj,[1],"单用户")
    bpy.data.objects.remove(shared,do_unlink=True)
    col = bpy.data.collections.new("Not Selectable")
    bpy.context.scene.collection.children.link(col)
    col.objects.link(obj)
    bpy.context.scene.collection.objects.unlink(obj)
    col.hide_select=True
    bpy.context.view_layer.update()
    assert obj.visible_get() and obj not in bpy.context.selectable_objects
    reject(obj,[1],"不可选")
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    o = obj_mesh("Collinear geometry",[(0,0,0),(1,0,0),(2,0,0),(3,0,0)],[(0,1,2,3)],zero=True)
    assert o.data.polygons[0].area == 0
    expect(o,[0],QUAD)
    same = obj_mesh("Coincident positions",[(0,0,0)]*3,[(0,1,2)],zero=True)
    expect(same,[0],TRI)


def invalid_case():
    obj = fixture("Invalid requests")
    for ids in ([],[0,0],[0,True],[1.0],["1"],[1,999],[-1],tuple([1])):
        reject(obj,ids,"不同的有效")
    reject(obj,[0],"参数无效",name="")
    reject(obj,[0],"上限",limit=1)
    bad_uv = fixture("Nonfinite UV")
    bad_uv.data.attributes[NAME].data[0].vector=(float("nan"),0)
    reject(bad_uv,[1],"非有限")
    oversized_uv = fixture("Oversized UV")
    oversized_uv.data.attributes[NAME].data[0].vector=(1000001.0,0)
    reject(oversized_uv,[1],"超出范围")
    bad_vertex = fixture("Nonfinite Position")
    bad_vertex.data.vertices[0].co.x=float("nan")
    reject(bad_vertex,[1],"原始网格含非有限")
    bad_companion = fixture("Malformed companion")
    flag(bad_companion.data,".es."+OTHER,attr_type="FLOAT",domain="POINT")
    reject(bad_companion,[1],"类型或域")
    malformed = obj_mesh("Repeated corner vertex ID",[(0,0,0),(1,0,0),(1,1,0)],[(0,1,0,2)])
    reject(malformed,[0],"无效面环")
    def wrong_face(context, scene, probe, ids):
        assert ids == {1}
        native._native_reset(context,scene,probe,{0})
    reject(obj,[1],"未选角点",solve=wrong_face)
    def partial(context,scene,probe,ids):
        assert ids == {0,1}
        native._native_reset(context,scene,probe,{0})
    reject(obj,[0,1],"每个所选面",solve=partial)
    def noop(context,scene,probe,ids):
        return
    reject(obj,[1],"默认 UV",solve=noop)
    # Fault immediately after legitimate native copy-back; reject must restore.
    original = native._coordinates
    source = obj.data
    changed = False
    def fail_once(mesh,name):
        nonlocal changed
        result=original(mesh,name)
        if mesh == source and result[:3] == TRI and not changed:
            changed = True
            raise ValueError("injected post-write readback")
        return result
    try:
        native._coordinates=fail_once
        reject(obj,[0],"injected post-write readback")
        assert changed
    finally:
        native._coordinates=original


def limits_case():
    for n in (500,1000,12000,12001):
        vs = [(math.sin(math.tau*i/n),math.cos(math.tau*i/n),0) for i in range(n)]
        o = obj_mesh(f"Circle {n}",vs,[list(range(n))],zero=True)
        if n == 12001:
            reject(o,[0],"12000")
            continue
        t=time.perf_counter()
        assert run(o,[0]) == {"uvMap":NAME,"selectedFaces":1,"changedLoops":n}
        print(f"LIMIT valid n-gon {n}, whole native leaf {time.perf_counter()-t:.4f} s")
        reject(o,[0],"没有变化")
    n=2001
    vs=[(3*i+x,y,0) for i in range(n) for x,y in ((0,0),(1,0),(0,1))]
    o=obj_mesh("2001 individual triangles",vs,[tuple(range(i*3,(i+1)*3)) for i in range(n)],zero=True)
    reject(o,list(range(n)),"2000")
    assert run(o,list(range(n-1))) == {"uvMap":NAME,"selectedFaces":2000,"changedLoops":4000}


def archive_case():
    label="Native UV Reset Archive"
    obj=fixture(label)
    previous=coords(obj.data)
    original=fingerprint(obj)
    expected=TRI+QUAD+previous[7:]
    with tempfile.TemporaryDirectory(prefix="uv-reset-") as temp:
        files=[str(Path(temp)/f"reset-{i}.blend") for i in range(2)]
        bpy.ops.wm.save_as_mainfile(filepath=files[0],copy=True)
        expect(obj,[0,1],expected)
        bpy.ops.wm.save_as_mainfile(filepath=files[1],copy=True)
        for path, values in zip(files,(previous,expected)):
            bpy.ops.wm.open_mainfile(filepath=path)
            reopen=bpy.data.objects[label]
            assert fingerprint(reopen)==original and coords(reopen.data)==values


if __name__ == "__main__":
    case=os.environ["UV_RESET_TEST"]
    {"native":native_case,"scopes":scopes_case,"invalid":invalid_case,"limits":limits_case,"archive":archive_case}[case]()
    print("UVRESET_NATIVE PASS",case)
