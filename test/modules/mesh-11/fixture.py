import json
import sys
import bpy

mode,*args=sys.argv[sys.argv.index('--')+1:]
if mode=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def obj(label,extra):
        m=bpy.data.meshes.new(label)
        m.from_pydata([(-2,-1,0),(-1,1,0),(4,1,0),(3,-1,0),(8,-1,0),(10,-1,0),(9,1,0)],[],
                       [(3,2,1,0),extra])
        m.update()
        for name in ('Selected','Unchanged'):
            m.materials.append(bpy.data.materials.new(name))
        layer=m.uv_layers.new()
        for f in m.polygons:
            f.material_index=f.index
            for li in f.loop_indices:
                x,y,_=m.vertices[m.loops[li].vertex_index].co
                layer.data[li].uv=(x,y)
        o=bpy.data.objects.new(label,m)
        bpy.context.collection.objects.link(o)
        return o
    a=obj('Asymmetric Panel',(4,5,6))
    b=obj('Adjacent Panel',(1,4,5))
    a.location.x=20
    b.location.y=20
    for o in (a,b): o.select_set(False)
    a.select_set(True)
    bpy.context.view_layer.objects.active=a
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=args[0],compress=True)
else:
    o=bpy.data.objects['Asymmetric Panel']
    m=o.data
    layer=m.uv_layers.active
    print('MESH11 '+json.dumps(dict(location=o.location.x, counts=[len(m.vertices),len(m.edges),len(m.polygons)],
      faces=[dict(material=f.material_index,normal=f.normal.z,
        coords=[list(m.vertices[m.loops[li].vertex_index].co) for li in f.loop_indices],
        uv=[list(layer.data[li].uv) for li in f.loop_indices]) for f in m.polygons])))
