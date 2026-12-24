"""Native folded mesh fixture for UV seam flags and unrelated attributes."""
import json
import sys

import bpy
import bmesh


SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def clear_shared(mesh):
    for name in SHARED:
        if attr:=mesh.attributes.get(name):mesh.attributes.remove(attr)
def add_shared(mesh,*,partial=False):
    clear_shared(mesh)
    for name,domain in SHARED.items():
        if partial and name=='.uv_select_edge':continue
        attr=mesh.attributes.new(name,'BOOLEAN',domain)
        for i in (mesh.polygons[2].loop_indices if domain=='CORNER' else [2]):
            attr.data[i].value=True
def native_flags(mesh):
    return {name:[attr.domain,attr.data_type,[row.value for row in attr.data]]
            for name in SHARED if (attr:=mesh.attributes.get(name)) is not None}
def pin_flags(mesh):
    return {l.name:[attr.domain,attr.data_type,[row.value for row in attr.data]]
            for l in mesh.uv_layers if (attr:=mesh.attributes.get('.pn.'+l.name)) is not None}

def edge_key(edge):
    return tuple(sorted(edge.vertices))


def wedge(name, x):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0), (2, 0, 0), (0, 2, 0), (0, 0, 2), (0, 3, 2)], [],
                     [(0, 1, 2), (1, 0, 3), (0, 2, 4)])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.x = x
    for label in ('Neutral', 'Contrast'):
        mesh.materials.append(bpy.data.materials.get(label) or bpy.data.materials.new(label))
    mesh.polygons[2].material_index = 1
    for p in mesh.polygons:
        p.use_smooth = p.index != 2
    for edge in mesh.edges:
        key = edge_key(edge)
        edge.use_edge_sharp = key == (0, 2) or name == 'Custom wedge' and key == (0, 1)
        edge.use_seam = key == (1, 2) or name == 'Custom wedge' and key == (0, 1)
        edge.hide = name == 'Hidden edge' and key == (0, 1)
    for name, factor in [('crease_edge', 0.125), ('bevel_weight_edge', 0.0625)]:
        for i, v in enumerate(mesh.attributes.new(name, 'FLOAT', 'EDGE').data):
            v.value = (i + 1) * factor
    # Map A is continuous across the common edge (0,1); map B is
    # discontinuous across that exact edge. Mark/Clear must not cut or sew either.
    map_a = mesh.uv_layers.new(name='Continuous UV')
    for loop in mesh.loops:
        v = mesh.vertices[loop.vertex_index].co
        mesh.attributes[map_a.name].data[loop.index].vector = (v.x / 4, (v.y + v.z) / 4)
    map_b = mesh.uv_layers.new(name='Split UV')
    for face in mesh.polygons:
        for li in face.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            mesh.attributes[map_b.name].data[li].vector = (v.x / 4 + (1 if face.index == 1 else 0), (v.y + v.z) / 4)
    mesh.uv_layers.active_index = 0
    if bpy.app.version==(5,3,1):clear_shared(mesh)
    for elements in (mesh.vertices, mesh.edges, mesh.polygons):
        for element in elements:
            element.select = False
    return obj


def normals(mesh):
    mesh.calc_loop_triangles()
    return [[list(mesh.corner_normals[i].vector) for i in tri.loops] for tri in mesh.loop_triangles]


def inspect(obj):
    m = obj.data
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    edge_keys = [edge_key(edge) for edge in m.edges]
    print('MESH18 ' + json.dumps(dict(
        coords=[list(v.co) for v in m.vertices],
        edges=sorted(edge_keys),
        edgeKeys=edge_keys,
        target=edge_keys.index((0, 1)),
        faces=[list(p.vertices) for p in m.polygons],
        material=[p.material_index for p in m.polygons],
        slots=[mat.name for mat in m.materials],
        uv=[list(row.vector)for row in m.attributes[m.uv_layers.active.name].data],
        uvMaps=[[layer.name,[list(row.vector)for row in m.attributes[layer.name].data]] for layer in m.uv_layers],
        shared=native_flags(m),pins=pin_flags(m),
        legacy={a.name:[a.domain,a.data_type,[row.value for row in a.data]] for a in m.attributes if a.name.startswith(('.vs.','.es.'))},
        seamSchema=[[a.name,a.domain,a.data_type,len(a.data)]for a in m.attributes if a.name in ('uv_seam','.uv_seam')],
        uvActive=m.uv_layers.active_index,
        sharp=sorted(edge_key(e) for e in m.edges if e.use_edge_sharp),
        sharpIds=[e.index for e in m.edges if e.use_edge_sharp],
        seams=sorted(edge_key(e) for e in m.edges if e.use_seam),
        seamIds=[e.index for e in m.edges if e.use_seam],
        smooth=[p.use_smooth for p in m.polygons],
        selected=[e.index for e in m.edges if e.select],
        crease=[item.value for item in m.attributes['crease_edge'].data],
        bevel=[item.value for item in m.attributes['bevel_weight_edge'].data],
        normals=normals(m), evaluatedNormals=normals(evaluated),
        modifiers=[[mod.name, mod.type, mod.count] for mod in obj.modifiers],
        custom=m.has_custom_normals,
    )))


def create(destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = wedge('Seam wedge', 0)
    obj.modifiers.new('Inspection Array', 'ARRAY').count = 2
    wedge('Hidden edge', 6)
    custom = wedge('Custom wedge', 12)
    custom.data.normals_split_custom_set([(0, 0.6, 0.8)] * len(custom.data.loops))
    if bpy.app.version==(5,3,1):
        authored=wedge('Authored UV flags',18)
        add_shared(authored.data)
        authored.data.attributes.new('.pn.Continuous UV','BOOLEAN','CORNER').data[0].value=True
        authored.data.attributes.new('.vs.Split UV','BOOLEAN','CORNER').data[1].value=True
        partial=wedge('Partial UV flags',24);add_shared(partial.data,partial=True)
        for label,typ,domain in [('Wrong seam domain','BOOLEAN','POINT'),('Wrong seam type','INT','EDGE')]:
            m=wedge(label,30).data
            m.attributes.remove(m.attributes['uv_seam'])
            m.attributes.new('uv_seam',typ,domain)
        absent=wedge('Absent seam',36)
        absent.data.attributes.remove(absent.data.attributes['uv_seam'])
    print('MESH18_VERSION '+'.'.join(map(str,bpy.app.version)))
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=destination, compress=True)


if __name__ == '__main__':
    command, value, *args = sys.argv[sys.argv.index('--') + 1:]
    if command == 'create':
        create(value)
    elif command == 'inspect':
        inspect(bpy.data.objects[value])
    elif command == 'oracle':
        obj=bpy.data.objects[value];m=obj.data
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(m);bm.edges.ensure_lookup_table()
            edge=bm.edges[int(args[0])]
            assert edge.seam is not (args[1]=='true')
            edge.seam=args[1]=='true'
            bm.select_history.clear()
            for seq in (bm.faces,bm.edges,bm.verts):
                for el in seq:
                    if el.select:el.select_set(False)
            edge.select_set(True);bm.select_history.add(edge)
            bm.normal_update()
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            bm.to_mesh(m);m.update()
        finally:bm.free()
        inspect(obj)
    else:
        raise ValueError(command)
