import sys,bpy
from mathutils import Vector

def data(path):
    bpy.ops.wm.open_mainfile(filepath=path,use_scripts=False)
    m=bpy.data.objects['Normals pair'].data
    uv=m.uv_layers['Original UV']
    counts=len(m.vertices),len(m.edges),len(m.polygons)
    faces={}
    for p in m.polygons:
        center=Vector((-2 if p.center.x<0 else 2,0,0))
        faces[frozenset(p.vertices)]=((p.center-center).dot(p.normal),
           {m.loops[i].vertex_index:tuple(uv.data[i].uv) for i in p.loop_indices}, p.material_index, p.center.x<0)
    return counts,faces

before,after=map(data,sys.argv[-2:])
assert before[0]==after[0]==(16,24,12)
for i,o in before[1].items():
    n=after[1][i]
    assert o[0]<-.5 and (n[0]>.5 if o[3] else n[0]<-.5)
    assert o[1:]==n[1:]
print('SCOPED_NORMALS_OK')
