"""Disposable Blender 4.3.2 probe for UV map rename metadata and references."""
import bpy

P = (".pn.", ".vs.", ".es.")
OLD = " 首图 · UV "
LONG = "图" * 21
OTHER = "B · Render"
CLONE = "C · Clone"


def object_mesh(label="Rename"):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(
        [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 2, 0), (1, 2, 0)],
        [], [(0, 1, 2, 3), (3, 2, 5, 4)],
    )
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def layer(mesh, name):
    mesh.uv_layers.new(name=name, do_init=False)
    for i, x in enumerate(mesh.attributes[name].data):
        x.vector = (i / 7, -(i + 1) / 11)
    return mesh.uv_layers[name]


def flag(mesh, n, typ="BOOLEAN", domain="CORNER"):
    attr = mesh.attributes.new(name=n, type=typ, domain=domain)
    assert attr.name == n
    for i, x in enumerate(attr.data):
        x.value = i % 3 == 0
    return attr


def fingerprint(mesh):
    return (
        tuple((u.name, u.active, u.active_render, u.active_clone,
               tuple(tuple(x.vector) for x in u.uv)) for u in mesh.uv_layers),
        tuple((a.name, a.domain, a.data_type, tuple(x.value for x in a.data) if a.data_type == "BOOLEAN" else ()) for a in mesh.attributes),
        (mesh.attributes.active.name if mesh.attributes.active else None, mesh.attributes.active_index),
        (mesh.color_attributes.active_color.name if mesh.color_attributes.active_color else None,
         mesh.color_attributes.active_color_index, mesh.color_attributes.render_color_index,
         mesh.color_attributes.default_color_name),
    )


def semantics():
    obj = object_mesh()
    m = obj.data
    for n in (OLD, OTHER, CLONE):
        layer(m, n)
    m.uv_layers.active_index = 0
    m.uv_layers[OTHER].active_render = True
    m.uv_layers[CLONE].active_clone = True
    for p in P:
        flag(m, p + OLD)
    flag(m, P[0] + CLONE)
    user_attr = flag(m, "General focus")
    assert user_attr.name in m.attributes
    for n in ("Color1", "Color2"):
        m.color_attributes.new(name=n, type="FLOAT_COLOR", domain="CORNER")
    m.color_attributes.active_color = m.color_attributes["Color2"]
    m.color_attributes.render_color_index = 0
    m.attributes.active = m.attributes[OLD]
    f = fingerprint(m)
    assert f[2][0] == OLD, f[2]
    alias = m.copy()
    obj2 = bpy.data.objects.new("Alias of renamed data", alias)
    bpy.context.scene.collection.objects.link(obj2)
    af = fingerprint(alias)
    m.uv_layers[OLD].name = LONG  # 63 UTF-8 bytes; companions are 67 bytes.
    out = fingerprint(m)
    rename = {OLD: LONG, **{p+OLD: p+LONG for p in P}}
    assert out == (
        tuple((rename.get(n, n), a, r, c, coords) for n, a, r, c, coords in f[0]),
        tuple((rename.get(n, n), *rest) for n, *rest in f[1]),
        (LONG, f[2][1]), f[3],
    ), (f, out)
    assert fingerprint(alias) == af
    m.uv_layers[LONG].name = OLD
    assert fingerprint(m) == f
    m.attributes.active = m.attributes["General focus"]
    active_free = fingerprint(m)[2:]
    m.uv_layers[CLONE].name = "Clone new"
    assert fingerprint(m)[2:] == active_free
    assert m.uv_layers["Clone new"].active_clone and not m.uv_layers["Clone new"].active and not m.uv_layers["Clone new"].active_render
    before = fingerprint(m)
    m.uv_layers[OTHER].name = "No flags here"
    assert not any(p+"No flags here" in m.attributes for p in P)
    assert m.uv_layers["No flags here"].active_render and not m.uv_layers["No flags here"].active
    assert len(fingerprint(m)[1]) == len(before[1])
    print("SEMANTICS role rename all modes + flags values/absent stay absent + alias unchanged, 63byte; 3x67 byte companions, active/general/color stable")


def collisions():
    cases = (
        ("duplicate UV", lambda m: layer(m, "B"), "B"),
        ("duplicate POINT attr", lambda m: flag(m, "B", "FLOAT", "POINT"), "B"),
        ("dormant pin dest", lambda m: flag(m, ".pn.B"), "B"),
        ("dormant pin dest wrong domain", lambda m: flag(m, ".pn.B", "FLOAT", "POINT"), "B"),
        ("wrong source pin domain", lambda m: flag(m, ".pn.A", "FLOAT", "POINT"), "B"),
        ("reserved name", lambda m: None, ".vs.Conforming"),
        ("too long", lambda m: None, LONG + "加"),
        ("new name collides with old pin attr", lambda m: None, ".pn.A"),
    )
    for label, decorate, target in cases:
        m = object_mesh(label).data
        layer(m, "A")
        if label != "wrong source pin domain":
            flag(m, ".pn.A")
        decorate(m)
        before = fingerprint(m)
        m.uv_layers["A"].name = target
        after = fingerprint(m)
        print("COLLISION", label, "target=", target,
              "resolved=", after[0][0][0], "before=", [x[:3] for x in before[1]],
              "after=", [x[:3] for x in after[1]])


def dependencies():
    obj = object_mesh("Mesh owner")
    m = obj.data
    layer(m, "A")
    layer(m, "B")
    receiver = object_mesh("DataTransfer target")
    source_ref = receiver.modifiers.new(name="Data source", type="DATA_TRANSFER")
    source_ref.object = obj
    source_ref.use_loop_data = True
    source_ref.data_types_loops = {"UV"}
    source_ref.layers_uv_select_src = "A"
    source_ref.layers_uv_select_dst = "NAME"
    mat = bpy.data.materials.new("UVMap")
    mat.use_nodes = True
    m.materials.append(mat)
    nt = mat.node_tree
    named = {
        "ShaderNodeUVMap": "uv_map",
        "ShaderNodeNormalMap": "uv_map",
        "ShaderNodeTangent": "uv_map",
        "ShaderNodeAttribute": "attribute_name",
    }
    nodes = []
    for node_type, prop in named.items():
        node = nt.nodes.new(node_type)
        setattr(node, prop, "A")
        nodes.append((node, prop))
    before = bpy.data.user_map(subset={obj, m})
    print("DEPS target users:", [(key.name, sorted((x.name, x.bl_rna.identifier) for x in users)) for key, users in before.items()])
    m.uv_layers["A"].name = "B New"
    assert all(getattr(node, prop) == "A" for node, prop in nodes)
    print("DEPS named shader references stay A (broken), external DataTransfer is an Object user")


if __name__ == "__main__":
    import os
    {"semantics": semantics, "collisions": collisions, "dependencies": dependencies}[os.environ["UV_RENAME_PROBE"]]()
    print("UVRENAME_PROBE PASS")
