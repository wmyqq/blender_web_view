import bpy
import json
import sys

workpieces = {
    'Order Array First': ('ARRAY',),
    'Order Subsurf First': ('SUBSURF',),
    'Budget Mixed': ('ARRAY', 'SUBSURF'),
    'Merge Mixed': ('ARRAY', 'SUBSURF'),
    'Other Visible': ('ARRAY', 'BEVEL', 'SUBSURF'),
}

def piece(name, modes, index):
    bpy.ops.mesh.primitive_cube_add(location=(0,index*10,0))
    ob=bpy.context.object
    ob.name=name
    if name=='Budget Mixed':
        # Double cage topology without generating a large mesh at document startup.
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.duplicate()
        bpy.ops.transform.translate(value=(0,4,0))
        bpy.ops.object.mode_set(mode='OBJECT')
    for kind in modes:
        m=ob.modifiers.new({'ARRAY':'Copies','SUBSURF':'Smooth','BEVEL':'Third'}[kind],kind)
        if kind=='ARRAY':
            m.count=3
            m.use_relative_offset=True
            m.relative_offset_displace=(1,0,0)
            m.use_constant_offset=True
            m.constant_offset_displace=(.25,0,0)
            m.use_merge_vertices=name=='Merge Mixed'
        if kind=='SUBSURF':
            m.subdivision_type='CATMULL_CLARK'
            m.levels=3 if name=='Budget Mixed' else 2
            m.render_levels=1
    return ob

def measure(ob):
    cage=[len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons)]
    mesh=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    edges=[[] for _ in mesh.vertices]
    for edge in mesh.edges:
        a,b=edge.vertices
        edges[a].append(b)
        edges[b].append(a)
    pending=set(range(len(edges)))
    groups=[]
    while pending:
        first=pending.pop()
        todo=[first]
        points=[]
        while todo:
            i=todo.pop()
            points.append(mesh.vertices[i].co.x)
            for n in edges[i]:
                if n in pending:
                    pending.remove(n)
                    todo.append(n)
        groups.append(((min(points)+max(points))/2,len(points)))
    groups.sort()
    return {
        'cage':cage,
        'counts':[len(mesh.vertices),len(mesh.edges),len(mesh.polygons)],
        'order':[m.type for m in ob.modifiers],
        'centers':[x for x,_ in groups],
        'groupSizes':[n for _,n in groups],
        'render':[m.show_render for m in ob.modifiers],
        'levels':[m.render_levels for m in ob.modifiers if m.type=='SUBSURF'],
    }

argv=sys.argv[sys.argv.index('--')+1:]
if argv[0]=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for index,(name,modes) in enumerate(workpieces.items()):
        piece(name,modes,index)
    bpy.context.view_layer.objects.active=bpy.data.objects['Order Array First']
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=argv[1],compress=True)
    # Derive both references from native evaluation in one Blender call, but
    # don't save the evaluated reference changes back over the source fixture.
    first=bpy.data.objects['Order Array First']
    first.modifiers.new('Smooth','SUBSURF').levels=2
    second=bpy.data.objects['Order Subsurf First']
    a=second.modifiers.new('Copies','ARRAY')
    a.count=3
    a.use_constant_offset=True
    a.constant_offset_displace=(.25,0,0)
    bpy.context.view_layer.update()
    cases={n:measure(bpy.data.objects[n]) for n in ('Order Array First','Order Subsurf First')}
    for d in cases.values():
        assert d['cage']==[8,12,6] and d['counts']==[294,576,288] and d['groupSizes']==[98]*3,d
    s=[d['centers'][1]-d['centers'][0] for d in cases.values()]
    assert abs(s[0]-2.25)<.000002 and s[1]<s[0]-.10,s
    print('MOD09_NATIVE '+json.dumps(cases))
elif argv[0]=='inspect':
    print('MOD09_NATIVE '+json.dumps({n:measure(bpy.data.objects[n]) for n in argv[1:]}))
