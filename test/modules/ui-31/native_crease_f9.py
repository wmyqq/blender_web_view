"""Independent fixture/reopen from actual Blender 4.3.2 for native crease F9."""
import bpy,json,sys
action,*args=sys.argv[sys.argv.index('--')+1:]
o=bpy.data.objects['Cube'];m=o.data
if action=='create':
    a=m.attributes.new('crease_edge','FLOAT','EDGE')
    a.data[1].value=.4
    uv=m.uv_layers.new(name='Protected UV')
    for i,d in enumerate(uv.data):d.uv=(i*.03,i*.017)
    bpy.ops.wm.save_as_mainfile(filepath=args[0])
else:
    assert action=='inspect'
    a=m.attributes.get('crease_edge')
    assert a is not None and a.domain=='EDGE' and a.data_type=='FLOAT'
    print('CREASE_F9 '+json.dumps(dict(vertices=[list(v.co) for v in m.vertices],edges=[list(e.vertices) for e in m.edges],
        faces=[list(f.vertices) for f in m.polygons],uv={u.name:[list(x.uv) for x in u.data] for u in m.uv_layers},
        modifier=[x.type for x in o.modifiers],matrix=[list(x) for x in o.matrix_world],
        values=[x.value for x in a.data],selected=[e.index for e in m.edges if e.select])))
