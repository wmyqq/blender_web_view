import bpy, sys, json

mode,*args=sys.argv[sys.argv.index('--')+1:]
if mode=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def target(name, x):
        v=[(-2,-1,0),(0,-1,0),(0,1,0),(-2,1,0),(.10,-1,0),(2,-1,0),(2,1,0),(.10,1,0)]
        m=bpy.data.meshes.new(name)
        m.from_pydata(v,[],[(0,1,2,3),(4,5,6,7)])
        m.update()
        a=bpy.data.objects.new(name,m)
        bpy.context.collection.objects.link(a)
        a.location.x=x
        return a
    a=target('Split Plate',0); b=target('Mixed Plate',12)
    m=b.modifiers.new('Keep Array','ARRAY')
    m.show_render=False
    bpy.context.view_layer.objects.active=a
    a.select_set(True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=args[0],compress=True)
else:
    obj=bpy.data.objects['Split Plate']
    mod=obj.modifiers[0]
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    count=lambda m:list(map(len,(m.vertices,m.edges,m.polygons)))
    print('MOD10 '+json.dumps(dict(original=count(obj.data),evaluated=count(evaluated),mode=mod.mode,
                                   distance=mod.merge_threshold,render=mod.show_render,viewport=mod.show_viewport)))
