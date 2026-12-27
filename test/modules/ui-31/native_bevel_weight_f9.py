"""Independent fixture/reopen from actual Blender 4.3.2 for native bevel weight F9."""
import bpy,json,sys
action,*args=sys.argv[sys.argv.index('--')+1:]
o=bpy.data.objects['Cube'];m=o.data
if action=='create':
    a=m.attributes.new('bevel_weight_edge','FLOAT','EDGE')
    a.data[1].value=.4
    crease=m.attributes.new('crease_edge','FLOAT','EDGE')
    crease.data[0].value=.625
    mod=o.modifiers.new('Protected weight bevel','BEVEL')
    mod.limit_method='WEIGHT';mod.width=.3;mod.segments=1
    uv=m.uv_layers.new(name='Protected UV')
    for i,d in enumerate(uv.data):d.uv=(i*.03,i*.017)
    bpy.ops.wm.save_as_mainfile(filepath=args[0])
else:
    assert action=='inspect'
    a=m.attributes.get('bevel_weight_edge')
    assert a is not None and a.domain=='EDGE' and a.data_type=='FLOAT'
    dg=bpy.context.evaluated_depsgraph_get();ev=o.evaluated_get(dg);em=ev.to_mesh()
    evaluated=dict(vertices=[list(v.co) for v in em.vertices],faces=[list(f.vertices) for f in em.polygons]);ev.to_mesh_clear()
    print('WEIGHT_F9 '+json.dumps(dict(vertices=[list(v.co) for v in m.vertices],edges=[list(e.vertices) for e in m.edges],
        faces=[list(f.vertices) for f in m.polygons],uv={u.name:[list(x.uv) for x in u.data] for u in m.uv_layers},
        modifier=[(x.type,x.limit_method,x.width,x.segments) for x in o.modifiers],crease=[x.value for x in m.attributes['crease_edge'].data],evaluated=evaluated,matrix=[list(x) for x in o.matrix_world],
        values=[x.value for x in a.data],selected=[e.index for e in m.edges if e.select])))
