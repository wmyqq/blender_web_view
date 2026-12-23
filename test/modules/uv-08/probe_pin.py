"""Independent Blender 4.3.2 FACE/UV_SYNC pin scope and CustomData probe."""
import os

import bmesh
import bpy

NAME = "钉" * 21
OTHER = "Other UV"


def fixture():
    mesh = bpy.data.meshes.new("Pin Mesh")
    vs = [(x, y, 0) for y in range(2) for x in range(4)]
    mesh.from_pydata(vs, [], [(x, x+1, x+5, x+4) for x in range(3)])
    mesh.update()
    obj = bpy.data.objects.new("Pin Object", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.uv_layers.new(name=NAME, do_init=False)
    mesh.uv_layers.new(name=OTHER, do_init=False)
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[OTHER].active_render = True
    for index, corner in enumerate(mesh.loops):
        vertex = mesh.vertices[corner.vertex_index].co
        mesh.attributes[NAME].data[index].vector = (vertex.x, vertex.y)
        mesh.attributes[OTHER].data[index].vector = (-7 + index, 7)
    return obj


def flag(mesh, prefix, name, mask, *, lazy=False):
    key = prefix + name
    if lazy:
        layer = mesh.uv_layers[name]
        # Only fixture setup. Never read absent flags via these lazy getters.
        for index, value in enumerate(getattr(layer, {".pn.": "pin", ".vs.": "vertex_selection", ".es.": "edge_selection"}[prefix])):
            value.value = index in mask
    else:
        attr = mesh.attributes.new(name=key, type="BOOLEAN", domain="CORNER")
        print("GENERIC NEW", len(key.encode()), len(attr.name.encode()), key == attr.name)
        assert attr.name == key
        for index, value in enumerate(attr.data):
            value.value = index in mask


def pins(mesh, name=NAME, prefix=".pn."):
    a = mesh.attributes.get(prefix + name)
    return None if a is None else {idx for idx, item in enumerate(a.data) if item.value}


def apply_direct(obj, faces, *, clear):
    ctx = bpy.context
    scene = ctx.scene
    scene.tool_settings.mesh_select_mode = (False, False, True)
    scene.tool_settings.use_uv_select_sync = True
    ctx.view_layer.objects.active = obj
    for item in ctx.selected_objects:
        item.select_set(False)
    obj.select_set(True)
    assert bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}
    try:
        bm = bmesh.from_edit_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        assert bm.select_mode == {"FACE"}
        for pool in (bm.verts, bm.edges, bm.faces):
            for elem in pool:
                elem.select = False
        for i in faces:
            bm.faces[i].select_set(True)
        bm.select_flush_mode()
        assert {e.index for e in bm.faces if e.select} == set(faces)
        bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
        assert bpy.ops.uv.pin.poll()
        result = bpy.ops.uv.pin(clear=clear, invert=False)
        assert result == {"FINISHED"}
    finally:
        assert bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}


def present():
    obj = fixture()
    mesh = obj.data
    flag(mesh, ".pn.", NAME, {1, 8}, lazy=True)
    flag(mesh, ".vs.", NAME, {6, 8}, lazy=True)  # intentionally different from selected face
    flag(mesh, ".es.", NAME, {9}, lazy=True)
    flag(mesh, ".pn.", OTHER, {11}, lazy=True)
    alias = mesh.copy()
    before = tuple((a.name, a.domain, a.data_type) for a in mesh.attributes)
    apply_direct(obj, [1], clear=False)
    assert pins(mesh) == {1,4,5,6,7,8}, pins(mesh)
    assert pins(alias) == {1,8}, pins(alias)
    apply_direct(obj, [0, 1], clear=True)
    assert pins(mesh) == {8}
    assert pins(mesh, OTHER) == {11}
    assert pins(mesh, prefix=".vs.") == {6,8}
    assert pins(mesh, prefix=".es.") == {9}
    apply_direct(obj, [2], clear=True)
    print("FINAL EMPTY PIN", pins(mesh))
    assert pins(mesh) is None  # Blender discards the empty pin layer on edit-mode exit.
    assert tuple((a.name, a.domain, a.data_type) for a in mesh.attributes) == tuple(x for x in before if x[0] != ".pn."+NAME)
    print("PRESENT per-face loop only, shared seamless edge & alias unaffected, other flags persist")


def absent():
    obj = fixture()
    mesh = obj.data
    alias = mesh.copy()
    assert pins(mesh) is None
    apply_direct(obj, [1], clear=True)
    print("NATIVE CLEAR ABSENT POST-EDIT", pins(mesh), [a.name for a in mesh.attributes if a.name.startswith((".pn.",".vs.",".es."))])
    assert pins(alias) is None
    apply_direct(obj, [1], clear=False)
    assert pins(mesh) == {4,5,6,7}
    assert pins(mesh, OTHER) is None
    assert pins(mesh, prefix=".vs.") is None and pins(mesh, prefix=".es.") is None
    print("ABSENT other flags stay absent, long native attribute name bytes", len((".pn."+NAME).encode()))


def generic():
    obj = fixture()
    mesh = obj.data
    focus = mesh.attributes.new(name="Focus", type="BOOLEAN", domain="CORNER")
    mesh.attributes.active = focus
    before = mesh.attributes.active.name, mesh.attributes.active_index
    flag(mesh, ".pn.", NAME, {4})
    after = mesh.attributes.active.name, mesh.attributes.active_index
    assert pins(mesh) == {4}
    alias = mesh.copy()
    mesh.attributes[".pn."+NAME].data[5].value = True
    assert pins(mesh) == {4,5} and pins(alias) == {4}
    assert before == after
    print("GENERIC typed attribute COW and focus", before, after, "safe")


if __name__ == "__main__":
    {"present": present, "absent": absent, "generic": generic}[os.environ["UV_PIN_PROBE"]]()
    print("UVPIN_PROBE PASS")
