import json, sys, bmesh, bpy

CASES = {
    "convex5": [(0,0,0),(2,0,0),(3,1,0),(1.5,2,0),(0,1,0)],
    "concave6": [(0,0,0),(2,0,0),(2,1,0),(1,0.5,0),(0,2,0),(-1,1,0)],
    "nonplanar5": [(0,0,0),(2,0,0),(3,1,0),(1.5,2,0),(0,1,0.4)],
}

def make_scene(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, coords in CASES.items():
        me=bpy.data.meshes.new(name+'Mesh')
        me.from_pydata(coords, [], [tuple(range(len(coords)))])
        me.update()
        ob=bpy.data.objects.new(name,me)
        bpy.context.collection.objects.link(ob)
        ob.select_set(True)
        bpy.context.view_layer.objects.active=ob
        uv=me.uv_layers.new(name='UVMap')
        mat=bpy.data.materials.new(name+'Material')
        me.materials.append(mat)
        me.polygons[0].material_index=0
        me.polygons[0].select=True
        for lp in me.loops:
            uv.data[lp.index].uv=(float(lp.vertex_index),float(lp.vertex_index)*.25)
    bpy.ops.wm.save_as_mainfile(filepath=path)

def inspect(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    out={}
    for name in CASES:
        ob=bpy.data.objects[name]
        bm=bmesh.new(); bm.from_mesh(ob.data)
        bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
        face=bm.faces[0]
        before=len(face.verts)
        result=bmesh.ops.poke(bm, faces=[face], offset=0, center_mode='MEAN_WEIGHTED', use_relative_offset=False)
        areas=[round(float(f.calc_area()),8) for f in result['faces']]
        out[name]={
            'before_vertices':before,
            'counts':[len(bm.verts),len(bm.edges),len(bm.faces)],
            'created_vertices':len(result['verts']),
            'created_faces':len(result['faces']),
            'areas':areas,
            'all_positive':all(a>0 for a in areas),
            'center':list(result['verts'][0].co),
        }
        bm.free()
    print('MESH50 '+json.dumps(out))


def report(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    out={}
    for name in CASES:
        ob=bpy.data.objects[name]
        bm=bmesh.new(); bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        out[name]={"counts":[len(bm.verts),len(bm.edges),len(bm.faces)],
                   "selected":sum(1 for f in bm.faces if f.select),
                   "finite":all(all(float(v) == float(v) for v in vert.co) for vert in bm.verts),
                   "triangles":all(len(f.verts)==3 and f.calc_area()>1e-12 for f in bm.faces)}
        bm.free()
    print('MESH50REPORT '+json.dumps(out))

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create': make_scene(args[1])
    elif args[0]=='inspect': inspect(args[1])
    elif args[0]=='report': report(args[1])
    else: raise ValueError(args)
