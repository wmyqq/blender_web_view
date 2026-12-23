"""Native vertex-group fixtures and an independent Blender archive inspector."""
import json
import sys

import bpy


def cube(name, x=0):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(x, 0, 0))
    ob = bpy.context.object
    ob.name = name
    return ob


def group(ob, name, members=(), locked=False):
    vg = ob.vertex_groups.new(name=name)
    for index, weight in members:
        vg.add([index], weight, 'REPLACE')
    vg.lock_weight = locked
    return vg


def point_cloud(name, count):
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata([(i % 41, i // 41, 0) for i in range(count)], [], [])
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.hide_set(True)
    return ob


def create(destination, guards=False, huge=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = cube('Weight cube')
    group(ob, 'Deform', [(7, .625)])
    group(ob, 'Keep', [(0, .125), (4, 0), (6, .5)])
    locked = group(ob, 'Locked', [(1, .75)], locked=True)
    ob.vertex_groups.active_index = locked.index
    mod = ob.modifiers.new('Native grouped bevel', 'BEVEL')
    mod.affect = 'EDGES'
    mod.limit_method = 'VGROUP'
    mod.vertex_group = 'Deform'
    mod.width = .18
    mod.segments = 2
    mod.show_in_editmode = True
    mesh = ob.data
    mesh.materials.append(bpy.data.materials.new('Base'))
    mesh.materials.append(bpy.data.materials.new('Insert'))
    mesh.polygons[3].material_index = 1
    mesh.edges[0].use_seam = True
    mesh.edges[1].use_edge_sharp = True
    # Intentionally do not use the same domain or IDs as the browser edit.
    native_edge = next(edge for edge in mesh.edges if set(edge.vertices) == {6, 7})
    for vertex in mesh.vertices:
        vertex.select = vertex.index in native_edge.vertices
    for edge in mesh.edges:
        edge.select = edge.index == native_edge.index
    for polygon in mesh.polygons:
        polygon.select = False
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    if guards:
        hidden = cube('Hidden vertex', 4)
        hidden.data.vertices[0].hide = True
        group(hidden, 'Deform')
        concealed = cube('Hidden object', 8)
        concealed.hide_set(True)
        group(concealed, 'Deform')
        frozen = cube('Unselectable object', 12)
        frozen.hide_select = True
        group(frozen, 'Deform')
        shared = cube('Linked object data', 16)
        group(shared, 'Deform')
        peer = shared.copy()
        peer.name = 'Linked object peer'
        bpy.context.scene.collection.objects.link(peer)
        peer.hide_set(True)
        keyed = cube('Shape-key mesh', 20)
        group(keyed, 'Deform')
        keyed.shape_key_add(name='Basis')
        keyed.shape_key_add(name='Bend')
        capped = cube('Full group list', 24)
        for i in range(64):
            group(capped, f'Group {i:02d}')
        overflow = cube('Too many groups', 28)
        for i in range(65):
            group(overflow, f'Group {i:02d}')
    if huge:
        members = point_cloud('Too many memberships', 2001)
        ids = list(range(2000))
        for i in range(50):
            vg = group(members, f'Group {i:02d}')
            vg.add(ids, .5, 'REPLACE')
        members.vertex_groups[0].add([2000], .25, 'REPLACE')
        members.hide_set(False)
        members.location.x = 37
        limit = point_cloud('Large selection', 2001)
        # Shown in its own state; no faces on this deliberately loose mesh.
        limit.hide_set(False)
        limit.location.x = 32
        group(limit, 'Deform')
    if guards:
        other = cube('Native active object', 36)
        ob.select_set(False)
        other.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


def inspect(ob):
    mesh = ob.data
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    mods = [[m.name, m.type, m.vertex_group, m.affect, m.limit_method,
             m.width, m.segments, m.show_viewport, m.show_in_editmode, m.show_render]
            for m in ob.modifiers if m.type == 'BEVEL']
    memberships = [[] for _ in ob.vertex_groups]
    for vertex in mesh.vertices:
        for member in vertex.groups:
            memberships[member.group].append([vertex.index, member.weight])
    return dict(
        topology=[list(x.co) for x in mesh.vertices], edges=[list(e.vertices) for e in mesh.edges],
        faces=[list(p.vertices) for p in mesh.polygons], material=[p.material_index for p in mesh.polygons],
        slots=[material.name for material in mesh.materials],
        uv={layer.name: [list(x.uv) for x in layer.data] for layer in mesh.uv_layers},
        seam=[e.use_seam for e in mesh.edges], sharp=[e.use_edge_sharp for e in mesh.edges],
        nativeSelection=dict(
            selectedObjects=[x.name for x in bpy.context.selected_objects],
            activeObject=bpy.context.view_layer.objects.active.name,
            mode=list(bpy.context.scene.tool_settings.mesh_select_mode),
            ids=[[x.index for x in seq if x.select] for seq in (mesh.vertices, mesh.edges, mesh.polygons)],
            activeGroup=ob.vertex_groups.active.name if ob.vertex_groups.active else None,
        ),
        groups=[dict(name=g.name, locked=g.lock_weight, members=memberships[g.index]) for g in ob.vertex_groups],
        modifiers=mods,
        evaluated=[len(x) for x in (ev.data.vertices, ev.data.edges, ev.data.polygons)],
    )


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    if args[0] == 'create':
        create(args[1], 'guards' in args[2:], 'huge' in args[2:])
    elif args[0] == 'inspect':
        print('MESH20 ' + json.dumps(inspect(bpy.data.objects[args[1] if len(args) > 1 else 'Weight cube'])))
    else:
        raise ValueError(args[0])
