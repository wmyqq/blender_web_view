"""Native subdivision witness for an edge-domain crease."""
import json
import sys
import bpy

TARGET={(0,1),(0,2),(0,4)}


def cube(name, x=0):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(x,0,0))
    ob=bpy.context.object
    ob.name=name
    mod=ob.modifiers.new('Inspection Subdivision','SUBSURF')
    mod.levels=2
    mod.render_levels=3
    mod.show_in_editmode=True
    return ob


args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob=cube('Crease cube')
    if len(args)>2:
        hidden=cube('Hidden edge',4)
        hidden.data.edges[0].hide=True
        conflict=cube('Conflicting attribute',8)
        conflict.data.attributes.new('crease_edge','FLOAT','POINT')
        conflict.select_set(False)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    if args[0]=='create' and len(args)>3:
        crease=ob.data.attributes.new('crease_edge','FLOAT','EDGE')
        for i,v in enumerate((.2,.8,.625)):
            crease.data[i].value=v
        weight=ob.data.attributes.new('bevel_weight_edge','FLOAT','EDGE')
        for i,v in enumerate((.125,.375,.75)):
            weight.data[i].value=v
        ob.data.edges[0].use_edge_sharp=True
        ob.data.edges[1].use_seam=True
    for elem in (*ob.data.vertices,*ob.data.edges,*ob.data.polygons):
        elem.select=False
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    ob=bpy.data.objects['Crease cube']
    m=ob.data
    dep=bpy.context.evaluated_depsgraph_get()
    o=ob.evaluated_get(dep)
    ev=o.to_mesh()
    a=m.attributes.get('crease_edge')
    w=m.attributes.get('bevel_weight_edge')
    try:
        print('MESH15 '+json.dumps(dict(base=[len(x) for x in (m.vertices,m.edges,m.polygons)],
             evaluated=[len(x) for x in (ev.vertices,ev.edges,ev.polygons)],
             minsum=min(sum(v.co) for v in ev.vertices),
             target=[e.index for e in m.edges if tuple(sorted(e.vertices)) in TARGET],
             selected=[e.index for e in m.edges if e.select],
             crease=[x.value for x in a.data] if a else None,
             attribute=[a.domain,a.data_type] if a else None,
             bevel=[v.value for v in w.data] if w else None,
             seam=[x.use_seam for x in m.edges],
             sharp=[x.use_edge_sharp for x in m.edges],
             coords=[list(v.co) for v in m.vertices],
             edges=[list(e.vertices) for e in m.edges],
             faces=[list(p.vertices) for p in m.polygons],
             uv=[list(x.uv) for x in m.uv_layers.active.data],
             mods=[[x.name,x.levels,x.render_levels,x.show_in_editmode] for x in ob.modifiers])))
    finally:o.to_mesh_clear()
