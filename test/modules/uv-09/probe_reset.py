"""Disposable Blender 4.3.2 UV Reset test, independent of the candidate leaf."""
import math
import os

import bmesh
import bpy

NAME = "重" * 21
OTHER = "Unrelated UV"
TRI = ((0, 0), (1, 0), (1, 1))
QUAD = TRI + ((0, 1),)


def fixture(*, uv=True, flat_uv=False):
    mesh = bpy.data.meshes.new("Reset Probe Mesh")
    mesh.from_pydata(
        [(0,0,0), (1,0,0), (1,1,1), (0,1,0), (2,0,1), (2,1,1),
         (-1,1,0), (4,0,0), (5,0,0), (5,2,0), (4.5,0.5,0), (4,2,0)],
        [], [(0,3,6), (0,1,2,3), (1,4,5,2), (7,8,9,10,11)],
    )
    mesh.update()
    obj = bpy.data.objects.new("Reset Probe Object", mesh)
    bpy.context.scene.collection.objects.link(obj)
    if uv:
        mesh.uv_layers.new(name=NAME, do_init=False)
        mesh.uv_layers.new(name=OTHER, do_init=False)
        mesh.uv_layers.active_index = 0
        mesh.uv_layers[OTHER].active_render = True
        mesh.uv_layers[OTHER].active_clone = True
        for i, loop in enumerate(mesh.loops):
            co = mesh.vertices[loop.vertex_index].co
            mesh.attributes[NAME].data[i].vector = (0,0) if flat_uv else (.25+co.x*.25, 3.125+co.y*.25)
            mesh.attributes[OTHER].data[i].vector = (-7 + i, 7)
    first = bpy.data.materials.new("First material")
    first.use_nodes = True
    uv_node = first.node_tree.nodes.new("ShaderNodeUVMap")
    uv_node.uv_map = NAME
    mesh.materials.append(first)
    second = bpy.data.materials.new("Second material")
    mesh.materials.append(second)
    mesh.polygons[2].material_index = 1
    return obj


def flag(mesh, prefix, name, mask):
    a = mesh.attributes.new(name=prefix+name, type="BOOLEAN", domain="CORNER")
    assert a.name == prefix+name
    for i in mask:
        a.data[i].value = True


def state(mesh):
    return (tuple((u.name, u.active, u.active_render, u.active_clone,
                   tuple(tuple(item.vector) for item in u.uv)) for u in mesh.uv_layers),
            tuple((a.name, tuple(i for i, value in enumerate(a.data) if value.value))
                  for a in mesh.attributes if a.name.startswith((".pn.", ".es.", ".vs."))),
            tuple(p.material_index for p in mesh.polygons))


def coords(obj, face, name=NAME):
    return tuple(tuple(obj.data.uv_layers[name].uv[i].vector) for i in obj.data.polygons[face].loop_indices)


def direct(obj, ids):
    ctx = bpy.context
    ctx.scene.tool_settings.mesh_select_mode = (False, False, True)
    ctx.scene.tool_settings.use_uv_select_sync = True
    ctx.view_layer.objects.active = obj
    for item in ctx.selected_objects:
        item.select_set(False)
    obj.select_set(True)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        bm = bmesh.from_edit_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        assert bm.select_mode == {"FACE"}
        for pool in (bm.faces, bm.edges, bm.verts):
            for elem in pool:
                elem.select = False
        for i in ids:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert {i for i, f in enumerate(bm.faces) if f.select} == set(ids)
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.reset.poll()
        assert bpy.ops.uv.reset() == {"FINISHED"}
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}


def scope():
    o = fixture()
    m = o.data
    flag(m,".pn.",NAME,{10})
    flag(m,".vs.",NAME,{7})
    flag(m,".es.",NAME,{8})
    flag(m,".pn.",OTHER,{1})
    old = state(m)
    neighbor = coords(o,2)
    alias = m.copy()
    old_alias = state(alias)
    assert coords(o,1)[1] == neighbor[0]  # Seam-free adjacent corners originally share UV.
    direct(o,[0,1,3])
    after = state(m)
    assert state(alias) == old_alias
    assert after[0][0][:-1] == old[0][0][:-1] and after[0][1:] == old[0][1:]
    assert after[1:] == old[1:]
    assert coords(o,0) == TRI and coords(o,1) == QUAD and coords(o,2) == neighbor
    assert coords(o,1)[1] != neighbor[0]
    pent = coords(o,3)
    assert pent[0] == (.5,1.0)
    assert all(abs(math.hypot(u-.5,v-.5)-.5) < 1e-6 for u,v in pent)
    assert pent[1][0] > .5
    assert m.materials[0].node_tree.nodes.get("UV Map").uv_map == NAME
    direct(o,[0,1,3])
    assert state(m) == after
    print("SCOPE exact tri/quad/pentague, shared out-of-selection corners+old flags+material indices+roles+alias stay; repeat exact")
    print("TRI", coords(o,0), "QUAD", coords(o,1), "PENT", pent)


def pin():
    o = fixture()
    m = o.data
    flag(m,".pn.",NAME,{0,9})
    before = state(m)
    old = coords(o,0)[0]
    direct(o,[0])
    new = coords(o,0)[0]
    assert before[1] == state(m)[1] and new != old and new == (0,0)
    print("PIN MOVED despite flag preserved", old, "=>", new)


def absent_empty():
    o = fixture(uv=False)
    m = o.data
    assert not m.uv_layers
    direct(o,[1])
    print("NO MAP NATIVE ALLOCATES", [item.name for item in m.uv_layers])
    assert m.uv_layers and len(m.uv_layers) == 1
    o = fixture(flat_uv=True)
    assert coords(o,0) == ((0,0),)*3
    direct(o,[0,1])
    assert coords(o,0) == TRI and coords(o,1) == QUAD
    print("ZERO MAP safe useful reset")


if __name__ == "__main__":
    {"scope":scope,"pin":pin,"absent_empty":absent_empty}[os.environ["UV_RESET_PROBE"]]()
    print("UVRESET_PROBE PASS")
